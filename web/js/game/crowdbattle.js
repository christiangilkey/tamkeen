// A live battle with up to 8 players against a raid boss (prototype "raid_live"; the owner, 2026-12-03: "the huge
// battles will replace the current raid battles", "battles with up to 8 students at a time (only use larger maps)").
// No screen code and no network: partylive.js carries it between devices, the battle screen draws view(b, id).
//
// How it is built, in plain words: every player gets an ordinary live battle of their own (livebattle.js, exactly as
// gyms, ranked and friends use it), their creature against a stand-in for the boss. All of them share one arena and
// one boss: before each player's battle moves on, its stand-in is put where the boss is with the boss's health, and
// whatever that player's moves took off it comes off the real boss. So movement, moves, the ground, cooldowns, held
// moves and the questions are the tuned ones, unchanged. What is new lives here: the boss itself (it walks after the
// players and attacks with its own moves, raid.js BOSS_MOVES: a danger zone on the ground first, then it lands on
// everyone inside), the hit for a player caught in it, the clock, and the end.
// A player in a question goes on moving (the owner, 2026-12-09): nothing waits for an answer, and the boss's moves are
// dodged by stepping out of the red; one that catches a creature hits it at once (there is no dodge question).
// The puzzles (raid.js): "Find the meaning" (the fog rolls in; only the patch with the right meaning of the player's own
// word is clear) and the word stones (at half health the fog shields the boss; lighting the stones with right answers
// breaks it and stuns the boss).
//
//   const b = newCrowdBattle({ players: [{id, username, team, cards}], map, boss: "forgetting", me, ask, rand })
//   input(b, cmd, id)  answer(b, id, choice)  remoteAnswer(b, id, correct, fast)  step(b, dt) -> events
//   view(b, id)  result(b, id)  removePlayer(b, id, why)  addPlayer(b, player)  movesOf(b, id)
//   snapshot(b)  applySnapshot(b, state, myId)  takeOver(b)  glide(b, dt, myId)
// Events carry `player` (whose battle it came from; "boss" for the boss's own).

import * as LB from "./livebattle.js";
import * as RG from "./advring.js";
import * as battlemap from "./battlemap.js";
import { BOSSES, matchup } from "./data.js";
import { RAID_TIME_S, RAID_BOSSES, WARN_S, PATTERN_WARN_S, PATTERN_STEP_S, TRAIL_STEP_S, HALF_REACH, SPIRAL_R0, SPIRAL_MAX, bossDamage, bossGap, bossMove, dropped, nextBossMove, raidBoss, rejoined,
  raidBossName, ZONE_HIT, MEANING_EVERY_S, MEANING_S, PATCH_AWAY, PATCH_R, SHIELD_AT, STONES, STONE_AWAY, STONE_R, STONE_RETRY_S, STUN_S, STUN_EXTRA, FOG_HIT, patchLabels, LOST_WORDS } from "./raid.js";
import { bossMatchup, elementOfVersion, raidMatchup } from "./raidelements.js";
import { FAIR_REST, fairMove } from "./raidfair.js";
import { MOODS, RAID_EXTRA, TRICK, TRICKS, isMood, isTrick, isVersion, lookFor, moodFor } from "./raidvariants.js";

/** (cardLive) How long the shield covers a player whose own card is open (the owner, 2026-12-28), and how long the raid may take. */
export const CARD_SHIELD_S = 12;
export const CARD_TIME_S = 600;
export const LAG_S = 0.5;           // a player on another device: a little longer to answer (their verdict travels)
export const SHOW_S = 0.5;          // a landed zone stays on screen this long
/** How long this one rolls: Adventure's rings bring their own time (`roll`, advring.js). */
export const waveOf = (z) => z.roll || WAVE_S;
export const WAVE_S = 0.8;          // a ring wave or a sweep runs this long after its warning
export const BOSS_BODY = 30;        // px: players' creatures are kept this far from the boss's middle
export const BOSS_REACH = 120;      // px: the boss walks until the player it is after is this close
export const BOSS_SPEED = 0.55;     // the boss's walking speed, as a share of a creature's
const REPLAN_S = 1;
const MAX_ZONES = 24;

const finite = (v) => typeof v === "number" && Number.isFinite(v);
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, c) => Math.hypot(c.x - a.x, c.y - a.y);
const unit = (dx, dy) => { const d = Math.hypot(dx, dy); return d > 1e-9 ? { x: dx / d, y: dy / d } : { x: 1, y: 0 }; };
/** A question for a player on another device: only "right or wrong" comes back, so there is nothing to show here. */
const farQuestion = () => ({ uid: null, prompt: "", sentence: "", options: ["", "", "", ""], answer: 0, reverse: false, far: true });

// ---------- starting ----------
/**
 *   players  [{id, username, team (battle.fighters), cards, v2, auto}] in joining order (auto: played by the computer,
 *            for tests and trials; its questions still open)
 *   map      the arena (a larger map: battlemap.generateMap with its default size); boss: a raid.js RAID_BOSSES id
 *   look     the version the boss comes in (raid.js raidVersion, the one the preview showed)
 *   cardMode (prototype battle_same, a practice raid only) the player on this device answers with their own flashcards, for
 *            attacks and at the word stones (cardAnswer below): everybody and everything waits while one is open. The fog's
 *            four patches stay as they are; cardPower: the strength of the card's attacks
 *   cardLive (prototype raid_cards, a group raid) every player answers with their own flashcards on their own device, and the
 *            raid goes on round an open card: its player stands still under the shield for CARD_SHIELD_S; a card marked in any
 *            way counts, one put away does nothing. A player the computer plays is asked questions as before, unless `asksCards`
 *   me       the player on this device (their own words: `ask`); the others' questions wait for a verdict
 */
export function newCrowdBattle({ players = [], map = null, seed = 1, boss = "forgetting", me = null, ask = null, rand = Math.random, v2 = false,
  ground = battlemap, timeLimit = null, dodges = false, zoneHit = ZONE_HIT, autoAnswer = null, mode = "raid", lang = null, variants = false,
  look: given = null, focus = false, elements = false, fair = false, cardMode = false, cardPower = 1, cardLive = false, cardHp = 1 } = {}) {
  const arena = map || ground.generateMap(seed >>> 0);
  const shared = { ...arena, tiles: arena.tiles.slice(), under: Array.isArray(arena.under) ? arena.under.slice() : arena.under };
  const master = raidBoss(RAID_BOSSES[boss] ? boss : "forgetting", players.map((p) => ({ cards: p.cards })));
  const width = arena.width || arena.cols * LB.TILE, height = arena.height || arena.rows * LB.TILE;
  const mid = ground.safeSpotNear ? ground.safeSpotNear(shared, width / 2, height / 2, { type: master.type, species: null }) : null;
  Object.assign(master, { x: mid ? mid.x : width / 2, y: mid ? mid.y : height / 2, face: -1, act: null, path: null, replan: 0, target: null });
  // (this raid's mood, from the seed, so every device has the same, and the version its players were shown; a raid
  // given none takes one from the seed, never the normal boss. Adventure's guardians ask for neither)
  const mood = variants ? moodFor(seed) : null, look = isVersion(master.id, given) ? given : variants ? lookFor(master.id, seed) : "base";
  if (mood && MOODS[mood].hp) { master.max = Math.max(1, Math.round(master.max * MOODS[mood].hp)); master.hp = master.max; }
  if (cardHp !== 1) { master.max = Math.max(1, Math.round(master.max * cardHp)); master.hp = master.max; } // (a raid of cards: as long as the owner chose, battleform.js)
  const b = {
    mode, map: shared, width, height, rand, ground, time: 0, timeLimit: timeLimit ?? (cardLive ? CARD_TIME_S : RAID_TIME_S), over: false, won: null, me, dodges, zoneHit, autoAnswer, fired: [],
    focus: (!!focus || !!cardLive) && !dodges, // (prototype pve_focus: the focus shield; never with the old dodge questions)
    boss: master, zones: [], nextBossAt: 3, lastMove: null, sincePattern: 0, seq: 0, quizzes: {}, players: [], byId: new Map(), ask,
    v2: !!v2, rage: false, events: [], nextMeaningAt: MEANING_EVERY_S, shield: null, shieldDone: false, stunUntil: 0,
    lang: typeof lang === "string" ? lang : null, // (the script the host is learning: The Lost Word writes "word" in it)
    mood, look, nextMoodAt: mood && MOODS[mood].every ? MOODS[mood].every : Infinity,
    trick: variants ? TRICKS[master.id] || "stones" : "stones", // its half-health trick (raid_variants: each boss its own)
    extra: variants ? RAID_EXTRA[master.id] || [] : [], // its raid-only attacks (raid_variants)
    cardMode: !!cardMode && !cardLive && !dodges, cardLive: !!cardLive && !dodges, cardPower: Number(cardPower) || 1,
    fair: !!fair, tell: false, // (prototype raid_fair: longer warnings, the host's alone, raidfair.js. tell: send the others a picture now)
  };
  players.slice(0, 8).forEach((p, i) => addFighter(b, p, i));
  setElements(b, elements);
  return b;
}
/** The boss is the element of the version it comes in, and strong and weak hits are a raid's gentler ones (prototype
 * raid_elements, raidelements.js); without it its first element, and the ordinary battles' numbers. */
function setElements(b, on) {
  b.elements = !!on;
  b.boss.type = on ? elementOfVersion(b.boss.id, b.look) : (RAID_BOSSES[b.boss.id] || b.boss).element || b.boss.type;
  for (const p of b.players) { p.inst.matchup = on ? raidMatchup : null; for (const f of p.inst.theirs) f.type = b.boss.type; }
}
const versus = (b, attack, defend) => (b.elements ? bossMatchup : matchup)(attack, defend);

function addFighter(b, p, i) {
  const own = p.id === b.me, cards = b.cardLive ? !p.auto || !!p.asksCards : own && b.cardMode;
  const inst = LB.newLiveBattle({
    mine: Array.isArray(p.team) && p.team.length ? p.team : [], theirs: [standIn(b.boss)], map: b.map, mode: "raid", wordMode: "alltime",
    cards: { me: p.cards || 0 }, ask: own ? b.ask : farQuestion, rand: b.rand, ground: b.ground, remote: true, race: false, walkQuiz: !b.dodges,
    // aiming as in any battle (the owner, 2026-12-09: "you can't aim in raid battles like you can in normal battles"): the
    // player's aim points the moves, and a right answer opens the aim moment (the creature walks on through it); the
    // computer's helpers fire at once
    aim: true, aimMoment: !b.dodges && !p.auto,
    v2: b.v2 && p.v2 !== false, quizSeconds: own ? LB.QUIZ_S : LB.QUIZ_S + LAG_S, auto: !!p.auto, focus: !!b.focus && !(own && b.cardMode), // (no shield is needed while everything waits)
    ...(cards ? { cardMode: true, cardPower: b.cardPower, ...(b.cardLive ? { cardLive: true, focusS: CARD_SHIELD_S } : {}) } : {}),
  });
  inst.map = b.map; // (one arena for everyone: a move that repaints the ground repaints it for all)
  const proxy = inst.theirs[0];
  proxy.noGround = true;
  proxy.boss = true;
  const f = LB.current(inst, "me");
  const at = startFor(b, inst, i);
  Object.assign(f, { x: at.x, y: at.y });
  const player = { id: p.id, username: String(p.username || "").slice(0, 40), cards: p.cards || 0, inst, out: false, down: false, auto: !!p.auto, late: p.late || 0, asksCards: cards,
                   dodge: null, qid: 0, taken: null, dodged: { right: 0, wrong: 0 }, stoneCards: 0, meaning: null, stone: null, stoneWait: 0 };
  b.players.push(player);
  b.byId.set(p.id, player);
  return player;
}
/** The stand-in for the boss in a player's own battle (never moves by itself, never attacks there). */
function standIn(boss) {
  return { name: raidBossName(boss.id) || boss.id, type: boss.type, max: boss.max, hp: boss.hp, atk: boss.atk, def: boss.def, spd: boss.spd, moves: ["tackle"], look: { species: null } };
}
/** Where player i starts: round the two sides' starts, alternately, a little apart. */
function startFor(b, inst, i) {
  const s = i % 2 === 0 ? inst.starts.me : inst.starts.foe;
  const k = Math.floor(i / 2);
  const x = s.x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 24, y = s.y + ((k % 3) - 1) * 20;
  const p = b.ground.safeSpotNear ? b.ground.safeSpotNear(b.map, x, y, { type: LB.current(inst, "me").type, species: LB.current(inst, "me").species }) : null;
  return p || s;
}

const live = (b) => b.players.filter((p) => !p.out && !p.down);
/** In a question of any kind (an attack, a dodge, a stone): that player's world waits. */
const busy = (p) => !!(p.dodge || p.stone || p.inst.quiz);
const stunned = (b) => b.time < (b.stunUntil || 0);
// The focus shield (prototype pve_focus; the owner, 2026-12-16): a player's own attack card open, its first LB.FOCUS_S.
// The boss turns to the others while they have it; when every player has it, it holds its next attack and strikes as one
// drops (or its 3 s run out: no stalling). A zone the boss starts after a player's card opened doesn't hurt them while
// the shield is up; what was already on its way does. The host decides (a guest's card is opened on the host, as now).
// No random numbers are drawn for it: a seed's raid plays as before until a card is open.
const focused = (p) => shieldLeft(p) > 0;
/** How long an open window shields a player in a group raid (s), over the whole raid: filled up again by a card or question
 *  answered, by nothing else, so that a window left open is no way to sit it out (safewindow.js). */
export const COVER_S = 12;
const coverLeft = (p) => (p.cover && !p.down ? p.coverLeft ?? COVER_S : 0);
/** The seconds left of a player's shield: their attack's card, or (cardLive) a word stone's. */
const shieldLeft = (p) => Math.max(coverLeft(p), p.stone && p.stone.card && p.stone.open !== undefined ? Math.max(0, CARD_SHIELD_S - p.stone.open) : LB.focusLeft(p.inst));
/** (cardLive) The seconds left of my own shield, for my screen: on a guest from its own card (`q`, partylive.js), at once. */
export const cardShield = (b, id, q) => (q && q.card && !(b.byId.get(id) || {}).cover ? Math.max(0, CARD_SHIELD_S - q.open) : b.byId.get(id) ? shieldLeft(b.byId.get(id)) : 0);
/** Anybody in this raid has a shield to reckon with: the rule of the raid, or a window open. */
const shields = (b) => b.focus || b.players.some((p) => p.cover);
const focusFrom = (b, p) => Math.min(coverLeft(p) > 0 ? p.coverAt : Infinity, cardFrom(b, p));
const cardFrom = (b, p) => (!(p.stone || p.inst.quiz) || !b.focus ? Infinity : p.stone && p.stone.card ? b.time - p.stone.open : p.inst.quiz.card ? b.time - p.inst.quiz.open : p.focusQ === p.inst.quiz ? p.focusAt : b.time - (p.inst.quiz.total - p.inst.quiz.timeLeft)); // (when its card opened, on b's clock: noted in step)
const tag = (events, player) => events.map((e) => ({ ...e, player }));
/** This raid's mood's numbers (raidvariants.js MOODS), or none. */
const moodOf = (b) => (b.mood && MOODS[b.mood]) || {};

// ---------- the players' controls and answers ----------
export function input(b, cmd = {}, id = b.me) {
  const p = b.byId.get(id);
  if (!p || p.out || p.down || b.over) return;
  if (typeof cmd.cover === "boolean" && cmd.cover !== !!p.cover) { // (a window opened or closed over this player's fight)
    p.cover = cmd.cover;
    if (cmd.cover) { p.coverAt = b.time; LB.input(p.inst, { move: null, goTo: null, hold: null }, "me"); }
  }
  if (p.cover) return; // (it stands still under it)
  if (p.stone && cmd.attack) cmd = { ...cmd, attack: null }; // (one question at a time: the stone's first)
  LB.input(p.inst, cmd, "me");
  if (cmd.fire === true && p.inst.aiming) b.fired.push(...tag(LB.fire(p.inst), p.id)); // (fire now, at the aim just given; told in the next step)
}
export const movesOf = (b, id) => { const p = b.byId.get(id); return p ? LB.current(p.inst, "me").moves.slice() : []; };

/** This device's player answers (an attack question, a stone's; a dodge question only with the `dodges` option). */
export function answer(b, id, choice) {
  const p = b.byId.get(id);
  if (!p || b.over) return [];
  if (p.dodge) return settleDodge(b, p, p.dodge.q && Number.isInteger(choice) && choice === p.dodge.q.answer, choice);
  if (p.stone) return settleStone(b, p, p.stone.q && Number.isInteger(choice) && choice === p.stone.q.answer, choice);
  return syncQuiz(b, p, tag(LB.answer(p.inst, choice), p.id));
}
/** Whether a player has a card open (cardMode: this device's, and nothing in the raid moves on; cardLive: anyone's). */
export const cardOpen = (b, id = b.me) => { const p = b.cardMode || b.cardLive ? b.byId.get(id) : null; return !!(p && ((p.stone && p.stone.card) || (p.inst.quiz && p.inst.quiz.card))); };
/** The open card marked: an attack goes, a stone lights, however it was marked (`ans`: livebattle.js cardAnswer). */
export function cardAnswer(b, ans = {}, id = b.me) {
  const p = b.byId.get(id);
  if (!cardOpen(b, id) || b.over) return [];
  if (Number(ans.ms ?? Infinity) >= LB.CARD_FAST_MS) p.coverLeft = COVER_S;
  if (!p.stone) return syncQuiz(b, p, tag(LB.cardAnswer(p.inst, ans), p.id));
  const f = LB.current(p.inst, "me"), said = { side: "me", move: "word_stone", player: p.id, x: f.x, y: f.y };
  if (!(Number(ans.ms) >= LB.CARD_FAST_MS)) return [{ kind: "card-fast", ...said }];
  p.stoneCards++;
  return [{ kind: "card-answer", remembered: !!ans.remembered, ...said }, ...settleStone(b, p, true, null).filter((e) => e.kind !== "answer")];
}
/** The open card put away unmarked: no attack; at a stone, a moment before it asks again. */
export function cardCancel(b, id = b.me) {
  const p = b.byId.get(id);
  if (!cardOpen(b, id)) return [];
  if (!p.stone) return syncQuiz(b, p, tag(LB.cardCancel(p.inst), p.id));
  const f = LB.current(p.inst, "me");
  p.stone = null;
  delete b.quizzes[p.id];
  p.stoneWait = b.time + STONE_RETRY_S;
  return [{ kind: "card-cancel", side: "me", player: p.id, move: "word_stone", x: f.x, y: f.y }];
}
/** Another device's verdict for its player's open question. */
export function remoteAnswer(b, id, correct, fast = false, idk = false) {
  const p = b.byId.get(id);
  if (!p || b.over) return [];
  if (p.dodge) return settleDodge(b, p, !!correct, null);
  if (b.cardLive && cardOpen(b, id)) { // (a card on their device: "right" says marked, whichever way; "wrong", put away. Never told which way)
    const open = p.stone ? p.stone.open : p.inst.quiz.open;
    if (correct && open * 1000 >= LB.CARD_FAST_MS / 2) return cardAnswer(b, { ms: LB.CARD_FAST_MS }, id); // (their screen has turned down one marked too quickly; half of it here, for the network's delays)
    const ev = cardCancel(b, id);
    LB.cancelWait(p.inst);
    return ev;
  }
  if (p.stone) return settleStone(b, p, !!correct, null);
  const q = p.inst.quiz;
  if (!q) return [];
  if (idk && !correct && p.inst.focus) return syncQuiz(b, p, tag(LB.answer(p.inst, LB.IDK), p.id)); // (their honest "I don't know")
  return syncQuiz(b, p, tag(LB.answer(p.inst, correct ? q.q.answer : (q.q.answer + 1) % Math.max(2, q.q.options.length)), p.id));
}

// ---------- the boss ----------
function bossThink(b, h, events) {
  const boss = b.boss;
  if (boss.act && (boss.act.t += h) >= boss.act.dur) boss.act = null;
  if (stunned(b)) { boss.path = null; b.nextBossAt = Math.max(b.nextBossAt, b.stunUntil + 0.8); return; } // (the shield broke)
  const alive = live(b).map((p) => ({ p, f: LB.current(p.inst, "me") })).filter((x) => x.f && !x.f.fainted);
  if (!alive.length) return;
  // Walk after the nearest player, slowly; stop when close enough to reach them.
  boss.replan -= h;
  const heed = shields(b), open = heed ? alive.filter((x) => !focused(x.p)) : alive; // (focus: the players without the shield up)
  const pick = open.length ? open : alive;
  const held = heed && !open.length; // (every player in a card: it waits to strike)
  const turnAway = heed && open.length && boss.target && b.byId.get(boss.target) && focused(b.byId.get(boss.target));
  if (boss.replan <= 0 || turnAway || !boss.target || !b.byId.get(boss.target) || b.byId.get(boss.target).out) {
    boss.replan = REPLAN_S;
    pick.sort((a, c) => dist(boss, a.f) - dist(boss, c.f));
    boss.target = pick[0].p.id;
    const f = pick[0].f;
    boss.path = dist(boss, f) > BOSS_REACH ? (b.ground.findPath(b.map, { x: boss.x, y: boss.y }, { x: f.x, y: f.y }, { type: boss.type, species: null }) || null) : null;
  }
  if (boss.path && boss.path.length && !boss.act) {
    const to = boss.path[0];
    const top = LB.speedOf(boss.spd) * BOSS_SPEED * h * (moodOf(b).walk || 1);
    const d = dist(boss, to);
    if (d <= top) { boss.x = to.x; boss.y = to.y; boss.path.shift(); } else { const u = unit(to.x - boss.x, to.y - boss.y); boss.x += u.x * top; boss.y += u.y * top; }
    if (Math.abs(to.x - boss.x) > 1) boss.face = to.x < boss.x ? -1 : 1;
    const target = b.byId.get(boss.target);
    if (target && dist(boss, LB.current(target.inst, "me")) <= BOSS_REACH) boss.path = null;
  }
  // A mood's own doings (raid_variants): a Swarming boss's chasers, a Restless one's jump
  const md = moodOf(b);
  if (md.every && b.time >= b.nextMoodAt && !held && !boss.act && !b.zones.some((z) => !z.landed) && !b.players.some((p) => p.meaning)) {
    b.nextMoodAt = b.time + md.every;
    if (b.mood === "swarming") events.push(...openZones(b, "swarm_chaser"));
    else if (b.mood === "restless") events.push(...hop(b, alive));
  }
  // Its next attack
  if (b.time >= b.nextBossAt && !held && !b.zones.some((z) => !z.landed) && !b.players.some((p) => p.meaning)) { // (it holds its fire while the fog rolls in)
    const move = nextBossMove(boss, b.rand, b.lastMove, b.sincePattern, b.extra || []);
    const mv = rowOf(b, move) || {};
    b.sincePattern = mv.pattern ? 0 : b.sincePattern + 1;
    b.lastMove = move;
    const gap = bossGap(boss, b.rand, live(b).length) * (md.gap || 1), more = moveSpan(mv) - moveSpan(bossMove(move));
    b.nextBossAt = b.time + moveSpan(mv) + (more > 0 ? Math.max(Math.min(gap, FAIR_REST), gap - more) : gap); // (raid_fair: a longer warning comes off the rest after it, so the boss attacks as often as before)
    events.push(...openZones(b, move));
  }
}

/** A Restless boss jumps to a new spot near the players (raid_variants), not on anyone. */
function hop(b, alive) {
  const boss = b.boss, from = { x: boss.x, y: boss.y };
  const mid = { x: alive.reduce((t, x) => t + x.f.x, 0) / alive.length, y: alive.reduce((t, x) => t + x.f.y, 0) / alive.length };
  const a = b.rand() * Math.PI * 2, r = 90 + b.rand() * 60;
  const x = clamp(mid.x + Math.cos(a) * r, 24, b.width - 24), y = clamp(mid.y + Math.sin(a) * r, 24, b.height - 24);
  const at = b.ground.safeSpotNear ? b.ground.safeSpotNear(b.map, x, y, { type: boss.type, species: null }) : null;
  boss.x = at ? at.x : x; boss.y = at ? at.y : y; boss.path = null; boss.replan = 0;
  return [{ kind: "boss-hop", player: "boss", x0: from.x, y0: from.y, x: boss.x, y: boss.y }];
}

/** How long a move takes from its first warning to its last landing (a pattern's second step lands later). */
export const moveSpan = (m) => !m || !m.zone ? WARN_S : !m.pattern ? m.warn || WARN_S
  : m.zone.kind === "trail" ? (m.warn || PATTERN_WARN_S) + (m.zone.n - 1) * TRAIL_STEP_S : (m.warn || PATTERN_WARN_S) + (m.step || PATTERN_STEP_S);
/** An attack's row as this raid makes it (prototype raid_fair: raidfair.js). */
const rowOf = (b, id) => (b.fair ? fairMove(bossMove(id)) : bossMove(id));
const PATTERN_KINDS = new Set(["half", "stripes", "grid", "checker", "petals", "spiral", "cross", "bands", "word"]);
export const ZONE_KINDS = ["circle", "ring", "line", "cone", "sweep", "safe", "chain", ...PATTERN_KINDS];

/** The danger zones of a boss move, shown WARN_S before they land (exported for the tests). */
export function openZones(b, moveId) {
  const m = rowOf(b, moveId);
  if (!m) return [];
  const boss = b.boss;
  const first = m.warn || PATTERN_WARN_S; // (a pattern's first part)
  const z = m.zone;
  const targets = live(b).map((p) => ({ id: p.id, f: LB.current(p.inst, "me") })).filter((x) => x.f && !x.f.fainted);
  if (!targets.length) return [];
  const main = targets.find((t) => t.id === boss.target) || targets[0];
  const base = { move: m.id, born: b.time, element: m.mood ? boss.type : m.element, kind: z.kind, t: 0, warn: (m.warn || WARN_S) + (moodOf(b).warn || 0), landed: false, hit: [],
    // (stay: it keeps hurting whoever steps in for that long, raid_variants; half as long for 1 or 2 players, who have
    // no one else to keep hitting the boss while they wait it out: re-simulated 2026-12-13)
    ...(z.stay ? { stay: z.stay * (live(b).length <= 2 ? 0.5 : 1) } : {}) };
  const zones = [];
  const put = (o) => zones.push({ ...base, id: ++b.seq, ...o });
  const dirTo = (f) => unit(f.x - boss.x, f.y - boss.y);
  // a pattern: step 1 warns PATTERN_WARN_S; step 2 (`o2` changed) starts as step 1 lands (t below 0 until then).
  // Every pattern is centred on the players' middle (`mid`), never on the boss: the whole shape shows on a phone.
  const mid = { x: targets.reduce((t, x) => t + x.f.x, 0) / targets.length, y: targets.reduce((t, x) => t + x.f.y, 0) / targets.length };
  const turn = () => b.rand() * Math.PI * 2;
  const two = (o, o2) => { put({ ...o, warn: first }); put({ ...o, ...o2, t: -first, warn: m.step || PATTERN_STEP_S, step: 2 }); };
  switch (z.kind) {
    case "half": { const a = turn(); two({ kind: "half", x: mid.x, y: mid.y, angle: a, len: z.len || HALF_REACH }, { angle: a + Math.PI }); break; }
    case "stripes": case "grid": {
      const a = z.angle === "diag" ? (b.rand() < 0.5 ? Math.PI / 4 : (3 * Math.PI) / 4) : typeof z.angle === "number" ? (z.angle * Math.PI) / 180 : z.kind === "grid" ? 0 : turn();
      const off = b.rand() * z.period;
      two({ kind: z.kind, x: mid.x, y: mid.y, angle: a, w: z.w, period: z.period, off }, { off: off + z.period / 2 }); break;
    }
    case "checker": two({ kind: "checker", x: mid.x, y: mid.y, angle: 0, cell: z.cell, par: 0 }, { par: 1 }); break;
    case "petals": { const rot = turn(); two({ kind: "petals", x: mid.x, y: mid.y, n: z.n, r: z.r, pr: z.pr, heart: z.heart || 0, rot }, { rot: rot + Math.PI / z.n }); break; }
    case "spiral": { const rot = turn(); two({ kind: "spiral", x: mid.x, y: mid.y, arms: z.arms, w: z.w, pitch: z.pitch, rot }, { rot: rot + Math.PI / z.arms }); break; }
    case "cross": { const rot = turn(); two({ kind: "cross", x: mid.x, y: mid.y, n: z.arms, w: z.w, len: 200, rot }, { rot: rot + Math.PI / z.arms }); break; }
    case "word": { // The Lost Word: the word, then everything round it but the word (its track)
      const at = LOST_WORDS.findIndex((w) => w.id === b.lang), glyph = at >= 0 ? at : Math.floor(b.rand() * LOST_WORDS.length);
      two({ kind: "word", x: mid.x, y: mid.y, glyph, cell: z.cell, r: WORD_MARGIN, neg: 0 }, { neg: 1 }); break;
    }
    case "bands": two({ kind: "bands", x: mid.x, y: mid.y, n: z.n, w: z.w, r0: z.r0, apart: z.apart }, { r0: z.r0 + z.apart / 2 }); break;
    case "trail": // its hops toward one player, numbered, landing one after another
      for (let i = 0; i < z.n; i++) { const k = (i + 1) / z.n; put({ kind: "circle", x: boss.x + (main.f.x - boss.x) * k, y: boss.y + (main.f.y - boss.y) * k, r: z.r, warn: first + i * TRAIL_STEP_S, n: i + 1 }); }
      break;
    case "circle":
      if (z.at === "each") for (const t of targets) put({ kind: "circle", x: t.f.x, y: t.f.y, r: z.r, follow: m.homing ? t.id : null, who: t.id });
      else if (z.at === "swap") { // (Half Swap: its far side through the players' middle first, where it lands; then where it stood)
        const fx = clamp(2 * mid.x - boss.x, 24, b.width - 24), fy = clamp(2 * mid.y - boss.y, 24, b.height - 24);
        put({ kind: "circle", x: fx, y: fy, r: z.r });
        put({ kind: "circle", x: boss.x, y: boss.y, r: z.r });
      } else put({ kind: "circle", x: z.at === "boss" ? boss.x : main.f.x, y: z.at === "boss" ? boss.y : main.f.y, r: z.r });
      break;
    case "circles": {
      const spots = [];
      for (const t of targets) if (spots.length < z.n) spots.push({ x: t.f.x, y: t.f.y });
      while (spots.length < z.n) {
        const c = z.spread ? boss : targets[Math.floor(b.rand() * targets.length)].f;
        const a = b.rand() * Math.PI * 2, r = (z.spread ? 60 : 30) + b.rand() * (z.spread ? 160 : 60);
        spots.push({ x: clamp(c.x + Math.cos(a) * r, 8, b.width - 8), y: clamp(c.y + Math.sin(a) * r, 8, b.height - 8) });
      }
      for (const s of spots) put({ kind: "circle", x: s.x, y: s.y, r: z.r });
      break;
    }
    case "ring": { // (its way through: a bite of a quarter and more, a few steps from whom it is aimed at: advring.js)
      const from = (f) => ({ ang: Math.atan2(f.y - boss.y, f.x - boss.x), d: Math.hypot(f.x - boss.x, f.y - boss.y) }), gap = z.gap > 0 ? RG.biteOf(z) : 0;
      put({ kind: "ring", x: boss.x, y: boss.y, r0: z.r0, r1: z.r1, gap, gapAt: RG.biteAt(z, gap, from(main.f), b.rand, { others: targets.filter((t) => t !== main).map((t) => from(t.f)),
        ok: (x, y) => boss.x + x > 8 && boss.x + x < b.width - 8 && boss.y + y > 8 && boss.y + y < b.height - 8 }) });
      break;
    }
    case "line": {
      if (z.across) { // a wall across the players' middle, square to the boss (Lantern Wall)
        const d = unit(mid.x - boss.x, mid.y - boss.y), u = { x: -d.y, y: d.x };
        put({ kind: "line", x: mid.x - u.x * z.len / 2, y: mid.y - u.y * z.len / 2, dx: u.x, dy: u.y, w: z.w, len: z.len }); break;
      }
      const d = dirTo(main.f); put({ kind: "line", x: boss.x, y: boss.y, dx: d.x, dy: d.y, w: z.w, len: z.len }); break; }
    case "cone": { const d = dirTo(main.f); put({ kind: "cone", x: boss.x, y: boss.y, dx: d.x, dy: d.y, half: (z.deg * Math.PI) / 180, r: z.r }); break; }
    case "sweep": { const d = dirTo(main.f); put({ kind: "sweep", x: boss.x, y: boss.y, a0: Math.atan2(d.y, d.x), turn: ((z.turn * Math.PI) / 180) * (b.rand() < 0.5 ? 1 : -1), w: z.w, len: z.len }); break; }
    case "safe": { // the one clear spot: near the middle of the players, so everyone can reach it in the warning's time (or round the boss: Whisper Lure)
      const c = z.at === "boss" ? { x: boss.x, y: boss.y } : { x: targets.reduce((t, x) => t + x.f.x, 0) / targets.length, y: targets.reduce((t, x) => t + x.f.y, 0) / targets.length };
      const at = b.ground.safeSpotNear ? b.ground.safeSpotNear(b.map, c.x, c.y, { type: main.f.type, species: main.f.species }) : null;
      put({ kind: "safe", x: at ? at.x : c.x, y: at ? at.y - 4 : c.y, r: z.r }); break; }
    case "chain": put({ kind: "chain", x: mid.x, y: mid.y, r: z.r }); break; // (whoever stands within r of another player: Chain Lightning)
    default: break;
  }
  if (z.steps > 1) { // it lands again where each player has moved (Echo Fog, Shadow Step): the later ones follow them until near landing
    const once = zones.slice();
    for (let k = 1; k < z.steps; k++) for (const x of once) zones.push({ ...x, id: ++b.seq, t: x.t - k * z.every, hit: [], follow: x.who || null, step: k + 1 });
  }
  if (m.lock > 0) for (const x of zones) x.lock = m.lock;
  // an Echoing boss: now and then the same attack lands again on the same spot (raid_variants; half as often for 1 or 2
  // players, as bossGap gives them more time: a solo raid stays about as winnable as before, re-simulated 2026-12-13)
  const echo = moodOf(b).after;
  if (echo && !m.pattern && !m.mood && b.rand() < moodOf(b).share * (targets.length <= 2 ? 0.5 : 1)) zones.push(...zones.map((x) => ({ ...x, id: ++b.seq, t: x.t - echo, hit: [], follow: null, echo: true })));
  b.zones.push(...zones);
  if (b.zones.length > MAX_ZONES) b.zones.splice(0, b.zones.length - MAX_ZONES);
  boss.act = { kind: "attack", t: 0, dur: (m.pattern ? first : m.warn || WARN_S) + 0.3, move: m.id };
  if (m.dark) b.dark = b.time + (m.warn || WARN_S) + WAVE_S + 1;
  if (b.fair) b.tell = true; // (the others see it at once, not with their next picture up to a quarter of a second later)
  return [{ kind: "boss-move", player: "boss", move: m.id, x: boss.x, y: boss.y, zones: zones.length }];
}

// A creature's hitbox (the owner, 2026-12-07: "small enough to actually dodge those attacks"): a small circle at its
// feet, as in bullet-hell games, well inside the drawn creature (about 27-50 px wide, its shadow 16-24 px). Only real
// overlap with a zone's drawn shape counts, so a creature standing visibly in a gap is never hit. Judged on the host
// only (zonesTick); the other devices are told who was hit.
export const HIT_R = 5;  // px: its radius (10 px across)
export const HIT_UP = 4; // px: its middle, this far above the feet (the bottom of the body, on its shadow)
const BODY = HIT_R;
const WORD_MARGIN = 24; // px: The Lost Word's step 2 fogs this far round the word's box
// points on the hitbox's edge, for shapes whose grown outline isn't simple (petals, checker squares)
const RIM = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * HIT_R, Math.sin((i * Math.PI) / 4) * HIT_R]);
const wrap = (v, p) => ((v % p) + p) % p;
const across = (dx, dy, a) => -dx * Math.sin(a) + dy * Math.cos(a); // how far from a line through the middle at angle a
const onStripe = (u, w, period, off, pad) => { const c = wrap(u - off, period); return Math.min(c, period - c) <= w / 2 + pad; };
/** Does a creature's hitbox at (x, y) (its middle: HIT_UP above the feet) touch a pattern's drawn shape? (tests, and
 * the screen's own check) `pad` 0: is the point itself on the drawn shape. */
export function inPattern(z, x, y, pad = HIT_R) {
  const dx = x - z.x, dy = y - z.y;
  const BODY = pad;
  switch (z.kind) {
    case "half": { const d = dx * Math.cos(z.angle) + dy * Math.sin(z.angle); return d > -BODY && d < (z.len || HALF_REACH) + BODY; }
    case "stripes": return onStripe(across(dx, dy, z.angle), z.w, z.period, z.off, pad);
    case "grid": return onStripe(across(dx, dy, z.angle), z.w, z.period, z.off, pad) || onStripe(across(dx, dy, z.angle + Math.PI / 2), z.w, z.period, z.off, pad);
    case "checker": {
      const u = dx * Math.cos(z.angle) + dy * Math.sin(z.angle), v = across(dx, dy, z.angle);
      for (const [a, c] of [[0, 0], ...(pad ? RIM : [])]) if (wrap(Math.floor((u + a) / z.cell) + Math.floor((v + c) / z.cell) + (z.par || 0), 2) === 0) return true;
      return false;
    }
    case "petals":
      if (z.heart && Math.hypot(dx, dy) <= z.heart + BODY) return true; // its heart: no calm eye in the players' middle
      for (let i = 0; i < z.n; i++) { // each petal as drawn (an ellipse), against the hitbox's middle and edge
        const a = z.rot + (i * 2 * Math.PI) / z.n, ca = Math.cos(a), sa = Math.sin(a);
        const px = dx - ca * z.r, py = dy - sa * z.r;
        if (Math.hypot(px, py) > z.pr * 1.5 + pad) continue;
        for (const [ox, oy] of [[0, 0], ...(pad ? RIM : [])]) {
          const p = (px + ox) * ca + (py + oy) * sa, q = across(px + ox, py + oy, a);
          if ((p / (z.pr * 1.5)) ** 2 + (q / (z.pr * 0.75)) ** 2 <= 1) return true;
        }
      }
      return false;
    case "spiral": {
      const d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      if (d <= SPIRAL_R0 + z.w / 2 + BODY) return true; // where the arms meet, in the middle
      for (let k = 0; k < z.arms; k++) {
        for (let th = wrap(ang - z.rot - (k * 2 * Math.PI) / z.arms, 2 * Math.PI); ; th += 2 * Math.PI) {
          const r = SPIRAL_R0 + z.pitch * th;
          if (r > SPIRAL_MAX + z.w) break;
          if (Math.abs(d - r) <= z.w / 2 + BODY) return true;
        }
      }
      return false;
    }
    case "cross":
      for (let i = 0; i < z.n; i++) {
        const a = z.rot + (i * 2 * Math.PI) / z.n, along = dx * Math.cos(a) + dy * Math.sin(a);
        if (along >= -BODY && along <= z.len && Math.abs(across(dx, dy, a)) <= z.w / 2 + BODY) return true;
      }
      return false;
    case "bands": { const d = Math.hypot(dx, dy); for (let i = 0; i < z.n; i++) if (Math.abs(d - (z.r0 + i * z.apart)) <= z.w / 2 + BODY) return true; return false; }
    case "word": {
      const g = LOST_WORDS[z.glyph]; if (!g) return false;
      const cell = z.cell, cols = g.rows[0].length, rows = g.rows.length, ox = -cols * cell / 2, oy = -rows * cell / 2;
      const on = (i, j) => j >= 0 && j < rows && i >= 0 && i < cols && g.rows[j][i] === "#";
      const at = (px, py) => on(Math.floor((px - ox) / cell), Math.floor((py - oy) / cell)); // (a point on a stroke)
      if (!z.neg) { // step 1: the hitbox touches a stroke
        if (!pad) return at(dx, dy);
        for (let i = Math.floor((dx - pad - ox) / cell); i <= Math.floor((dx + pad - ox) / cell); i++) {
          for (let j = Math.floor((dy - pad - oy) / cell); j <= Math.floor((dy + pad - oy) / cell); j++) {
            if (!on(i, j)) continue;
            const qx = clamp(dx, ox + i * cell, ox + (i + 1) * cell), qy = clamp(dy, oy + j * cell, oy + (j + 1) * cell);
            if (Math.hypot(dx - qx, dy - qy) <= pad) return true;
          }
        }
        return false;
      }
      // step 2: fog over the word's box and `r` round it, all but the word: safe on the word's track, or out of the box
      if (Math.abs(dx) > -ox + z.r + pad || Math.abs(dy) > -oy + z.r + pad) return false;
      for (const [a, c] of [[0, 0], ...(pad ? RIM : [])]) if (!at(dx + a, dy + c)) return true;
      return false;
    }
    default: return false;
  }
}

/** Does this creature's hitbox (HIT_R round a point HIT_UP above its feet) touch the zone now? */
export function inside(z, f, b) {
  const x = f.x, y = f.y - HIT_UP;
  const dx = x - z.x, dy = y - z.y;
  if (PATTERN_KINDS.has(z.kind)) return inPattern(z, x, y);
  switch (z.kind) {
    case "circle": return Math.hypot(dx, dy) <= z.r + HIT_R;
    case "safe": return z.spots ? z.spots.every((q) => Math.hypot(x - q.x, y - q.y) > q.r - HIT_R) : Math.hypot(dx, dy) > z.r - HIT_R; // (safe only with the whole hitbox in the clear spot; `spots`: in any one of several, the Geode warden's lights in Adventure)
    case "line": { const along = dx * z.dx + dy * z.dy, across = Math.abs(dx * z.dy - dy * z.dx); return along >= -HIT_R && along <= z.len + HIT_R && across <= z.w / 2 + HIT_R; }
    case "cone": { // the wedge as drawn, grown by the hitbox: inside its angle, or within HIT_R of either edge
      const d = Math.hypot(dx, dy); if (d > z.r + HIT_R) return false; if (d <= HIT_R) return true;
      const a = Math.acos(clamp((dx * z.dx + dy * z.dy) / Math.max(1e-6, d), -1, 1));
      return a <= z.half || (a - z.half < Math.PI / 2 && d * Math.sin(a - z.half) <= HIT_R);
    }
    case "ring": {
      const k = clamp((z.t - z.warn) / waveOf(z), 0, 1), r = z.r0 + (z.r1 - z.r0) * k, d = Math.hypot(dx, dy);
      if (Math.abs(d - r) > 4 + HIT_R) return false; // (the wave is drawn 8 px wide)
      if (!z.gap) return true;
      const off = Math.abs(((Math.atan2(dy, dx) - z.gapAt + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      return off * Math.max(d, 1) > z.gap / 2;
    }
    case "sweep": {
      const k = clamp((z.t - z.warn) / WAVE_S, 0, 1), a = z.a0 + z.turn * k;
      const ux = Math.cos(a), uy = Math.sin(a), along = dx * ux + dy * uy, across = Math.abs(dx * uy - dy * ux);
      return along >= -HIT_R && along <= z.len + HIT_R && across <= z.w / 2 + HIT_R;
    }
    case "chain": return !!b && live(b).some((p) => { const g = LB.current(p.inst, "me"); return g && g !== f && !g.fainted && Math.hypot(g.x - f.x, g.y - f.y) <= z.r; });
    default: return false;
  }
  // (b is for zones that may later depend on the arena)
}

/** The nearest spot out of a pattern's shape (for players played by the computer): rings of tries further and further out. */
function escapeFrom(z, f) {
  for (const r of [20, 32, 44, 56, 72, 90, 110]) for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8, x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r;
    if (!inPattern(z, x, y - HIT_UP)) return { x, y };
  }
  return null;
}
/** Players played by the computer (tests, trials) step out of a danger zone before it lands, as a person would. */
function autoDodge(b) {
  for (const p of live(b)) {
    if (!p.auto) continue; // (`late`: s more before it moves, as a player on another device: tools/raid-sim.mjs)
    const f = LB.current(p.inst, "me");
    if (!f || f.fainted) continue;
    const z = b.zones.find((x) => !x.landed && x.t > (x.follow ? x.lock || x.warn * 0.6 : 0.2) + (p.late || 0) && (x.kind === "ring" || x.kind === "sweep" ? false : inside(x, f, b)));
    if (!z || p.dodgingFrom === z.id) continue;
    p.dodgingFrom = z.id;
    let to;
    if (z.kind === "safe") to = { x: z.x, y: z.y };
    else if (z.kind === "chain") { // away from the nearest friend
      const near = live(b).map((o) => LB.current(o.inst, "me")).filter((g) => g && g !== f && !g.fainted).sort((a, c) => dist(a, f) - dist(c, f))[0];
      const u = near ? unit(f.x - near.x, f.y - near.y) : { x: 1, y: 0 };
      to = { x: f.x + u.x * (z.r + 20), y: f.y + u.y * (z.r + 20) };
    }
    else if (z.kind === "line" || z.kind === "cone") to = { x: f.x - z.dy * 60, y: f.y + z.dx * 60 };
    else if (PATTERN_KINDS.has(z.kind)) to = escapeFrom(z, f) || { x: f.x, y: f.y };
    else { const u = unit(f.x - z.x, f.y - z.y); to = { x: z.x + u.x * (z.r + 30), y: z.y + u.y * (z.r + 30) }; }
    LB.input(p.inst, { goTo: { x: clamp(to.x, 8, b.width - 8), y: clamp(to.y, 8, b.height - 8) } }, "me");
  }
}

function zonesTick(b, h, events) {
  for (const z of b.zones) {
    z.t += h;
    if (z.lock && z.follow && z.t >= z.lock && z.t - h < z.lock) b.tell = true; // (it stops following: the others see where at once)
    if (z.follow && z.t < (z.lock || z.warn * 0.6)) { const p = b.byId.get(z.follow); const f = p && LB.current(p.inst, "me"); if (f && !f.fainted) { z.x = f.x; z.y = f.y - HIT_UP; } }
    const waves = z.kind === "ring" || z.kind === "sweep";
    if (z.t < z.warn) continue;
    if (!z.landed) {
      z.landed = true;
      const m = bossMove(z.move);
      if (m && m.blink && z === b.zones.find((x) => x.move === z.move && x.landed)) { b.boss.x = z.x; b.boss.y = z.y + 4; b.boss.path = null; }
      events.push({ kind: "zone", player: "boss", id: z.id, move: z.move, x: z.x, y: z.y });
    }
    if (z.t > z.warn + (waves ? WAVE_S : 0.05) + (z.stay || 0)) continue; // (an area lands once; a wave keeps catching whoever it meets while it runs; one that stays, while it stays)
    for (const p of live(b)) {
      if (z.hit.includes(p.id)) continue;
      const f = LB.current(p.inst, "me");
      if (!f || f.fainted || f.grace > 0 || f.air || f.under) continue;
      if (!inside(z, f, b)) continue;
      z.hit.push(p.id);
      if (shields(b) && z.born != null && focused(p) && z.born >= focusFrom(b, p) - 1e-9) { events.push({ kind: "shielded", player: p.id, x: f.x, y: f.y }); continue; }
      events.push(...caught(b, p, z));
    }
  }
  b.zones = b.zones.filter((z) => z.t < z.warn + (z.kind === "ring" || z.kind === "sweep" ? WAVE_S : 0) + (z.stay || 0) + SHOW_S);
}

/** A player's creature is caught by a boss move: the hit at once, ZONE_HIT of it (with the old `dodges` option: a dodge
 * question first, a right answer halving it). */
function caught(b, p, z) {
  const m = bossMove(z.move);
  const f = LB.current(p.inst, "me");
  const el = b.elements ? b.boss.type : z.element || m.element; // (a mood's chasers come in the boss's own element; with raid_elements all of it does)
  const dmg = bossDamage(m, b.boss, f, versus(b, el, f.type)) * (b.dodges ? 1 : b.zoneHit) * (live(b).length > 2 ? moodOf(b).hit || 1 : 1); // (in full: ZONE_HIT; a Frostbound boss's harder hits only for 3 or more)
  const own = p.id === b.me;
  const busy = p.dodge || p.inst.quiz;
  const q = !busy && b.dodges ? (own ? (b.ask ? b.ask(m.id, p.inst) : null) : farQuestion()) : null;
  if (q && Array.isArray(q.options) && q.options.length) {
    p.dodge = { id: ++b.seq, move: m.id, dmg, then: m.then || null, element: m.element, q, timeLeft: own ? LB.QUIZ_S : LB.QUIZ_S + LAG_S, total: own ? LB.QUIZ_S : LB.QUIZ_S + LAG_S, dir: unit(f.x - z.x, f.y - z.y) };
    b.quizzes[p.id] = { id: p.dodge.id, move: m.id, role: "dodge" };
    return [{ kind: "quiz", player: p.id, role: "dodge", move: m.id, x: f.x, y: f.y }];
  }
  return tag(LB.hurtFrom(p.inst, "me", dmg, { then: m.then || null, move: m.id, element: el, dir: unit(f.x - z.x, f.y - z.y), ...(b.elements ? { mult: bossMatchup(el, f.type) } : {}) }), p.id);
}
function settleDodge(b, p, correct, choice) {
  const d = p.dodge;
  p.dodge = null;
  delete b.quizzes[p.id];
  if (correct) p.dodged.right++; else p.dodged.wrong++;
  const f = LB.current(p.inst, "me");
  const ev = [{ kind: "answer", player: p.id, role: "dodge", dodge: true, move: d.move, uid: d.q.uid, correct, fast: false, choice, right: d.q.answer, x: f.x, y: f.y }];
  ev.push(...tag(LB.hurtFrom(p.inst, "me", correct ? d.dmg / 2 : d.dmg, { then: correct ? null : d.then, move: d.move, element: d.element, dir: d.dir }), p.id).map((e) => (correct ? { ...e, half: true } : e)));
  return ev;
}
/** Number each player's attack question once, for the other devices (partylive.js reads b.quizzes). */
function syncQuiz(b, p, events) {
  const q = p.inst.quiz;
  if (p.dodge) b.quizzes[p.id] = { id: p.dodge.id, move: p.dodge.move, role: "dodge" };
  else if (q) { if (!q.qid) q.qid = ++b.seq; b.quizzes[p.id] = { id: q.qid, move: q.move, role: "attack" }; }
  else delete b.quizzes[p.id];
  return events;
}

// ---------- the puzzles ----------
/** "Find the meaning": the fog rolls in round every player; four patches round each one carry their own word's four
 * meanings (only this device's player's are known here: the others' devices show theirs), and only the right one is clear. */
function startMeaning(b, events) {
  b.nextMeaningAt = b.time + MEANING_EVERY_S;
  for (const p of live(b)) {
    const f = LB.current(p.inst, "me");
    if (!f || f.fainted) continue;
    const turn = b.rand() * Math.PI * 2;
    // (the square's middle kept far enough in from the map's edges that all four fit: by a corner, two were pushed onto
    // the edge right next to each other and their words lay on top of each other)
    const room = PATCH_AWAY + 12, cx = clamp(f.x, room, b.width - room), cy = clamp(f.y, room, b.height - room);
    const spots = [0, 1, 2, 3].map((k) => {
      const a = turn + k * (Math.PI / 2);
      const x = clamp(cx + Math.cos(a) * PATCH_AWAY, 12, b.width - 12), y = clamp(cy + Math.sin(a) * PATCH_AWAY, 12, b.height - 12);
      const at = b.ground.safeSpotNear ? b.ground.safeSpotNear(b.map, x, y, { type: f.type, species: f.species }) : null;
      return at && Math.hypot(at.x - x, at.y - y) < PATCH_AWAY ? { x: at.x, y: at.y } : { x, y };
    });
    const right = Math.min(3, Math.floor(b.rand() * 4));
    p.meaning = { id: ++b.seq, spots, right, t: 0, warn: MEANING_S, q: p.id === b.me ? meaningQuestion(b, p, right) : null, walking: false };
    events.push({ kind: "meaning", player: p.id, x: f.x, y: f.y });
  }
}
/** This device's player's word for the fog: its meanings laid on the patches (the right one on patch `right`). */
function meaningQuestion(b, p, right) {
  const q = b.ask ? b.ask(FOG_HIT.id, p.inst) : null;
  if (!q || !Array.isArray(q.options) || !q.options.length) return null;
  return { uid: q.uid, prompt: q.prompt, sentence: q.sentence || "", reverse: !!q.reverse, labels: patchLabels(q, right) };
}
/** Which patch a creature stands on (-1: none). */
function onPatch(m, f) {
  let best = -1, near = Infinity;
  m.spots.forEach((s, i) => { const d = Math.hypot(f.x - s.x, f.y - s.y); if (d < near) { near = d; best = i; } });
  return near <= PATCH_R + 6 ? best : -1;
}
function meaningTick(b, h, events) {
  let had = false;
  for (const p of b.players) {
    const m = p.meaning;
    if (!m) continue;
    had = true;
    const f = LB.current(p.inst, "me");
    if (p.out || p.down || !f || f.fainted || b.over) { p.meaning = null; continue; }
    const robot = b.autoAnswer && (p.auto || p.id !== b.me);
    if (robot && !m.walking) { // (computer players: to the right patch as often as they answer right)
      m.walking = true;
      const k = b.rand() < b.autoAnswer.right ? m.right : (m.right + 1 + Math.floor(b.rand() * 3)) % 4;
      LB.input(p.inst, { goTo: m.spots[k] }, "me");
    }
    if ((b.dodges && busy(p)) || (b.cardLive && focused(p))) continue; // (the fog waits for a player in a question; not once nothing waits: walkQuiz)
    m.t += h;
    if (m.t < m.warn) continue;
    p.meaning = null;
    const on = onPatch(m, f), correct = on === m.right;
    if (correct) p.dodged.right++; else p.dodged.wrong++;
    events.push({ kind: "meaning-done", player: p.id, correct, on, right: m.right, uid: m.q ? m.q.uid : null, x: f.x, y: f.y });
    if (!correct) {
      const dmg = bossDamage(FOG_HIT, b.boss, f, versus(b, b.boss.type, f.type));
      events.push(...tag(LB.hurtFrom(p.inst, "me", dmg, { move: FOG_HIT.id, element: b.boss.type }), p.id));
    }
  }
  if (had && !b.players.some((p) => p.meaning)) b.nextBossAt = Math.max(b.nextBossAt, b.time + 1.2);
}

/** At SHIELD_AT of its health the boss is shielded, and the spots that break it stand round it: the word stones, or
 * with raid_variants its own trick's (raidvariants.js TRICK: lanterns, a bottle, shadows, two halves). */
function raiseShield(b, events) {
  const boss = b.boss;
  const kind = isTrick(b.trick) ? b.trick : "stones", tr = TRICK[kind];
  const n = kind === "stones" ? STONES : tr.spots;
  const stones = [];
  const targets = live(b).map((p) => LB.current(p.inst, "me")).filter((f) => f && !f.fainted);
  const toward = targets.length ? Math.atan2(targets.reduce((t, f) => t + f.y, 0) / targets.length - boss.y, targets.reduce((t, f) => t + f.x, 0) / targets.length - boss.x) : 0;
  const a0 = kind === "bottle" ? toward + Math.PI : kind === "halves" ? b.rand() * Math.PI * 2 : -Math.PI / 2; // (the bottle beyond the boss: past it)
  const away = STONE_AWAY * (kind === "bottle" ? 0.8 : tr.away || 1);
  for (let k = 0; k < n; k++) {
    const a = a0 + k * ((Math.PI * 2) / n); // the stones: north, east, south, west
    const x = clamp(boss.x + Math.cos(a) * away, 16, b.width - 16), y = clamp(boss.y + Math.sin(a) * away, 16, b.height - 16);
    const at = b.ground.safeSpotNear ? b.ground.safeSpotNear(b.map, x, y, { type: "stone", species: null }) : null;
    stones.push({ x: at ? at.x : x, y: at ? at.y : y, lit: false, until: 0 });
  }
  b.shield = { kind, stones, n: 0, need: kind === "bottle" ? tr.need(live(b).length) : 0, until: 0 };
  if (kind === "copies") b.shieldReal = Math.floor(b.rand() * n); // (the host's alone: never in its picture)
  events.push({ kind: "shield", player: "boss", trick: kind, x: boss.x, y: boss.y });
}
/** How long a lantern or a half stays lit, or the bottle waits (longer for 1 or 2 players). */
const trickTime = (b, key) => { const tr = TRICK[b.shield.kind] || {}; return (tr[key] || 0) * (live(b).length <= 2 ? tr.few || 1 : 1); };
function breakShield(b, ev) {
  b.shield = null;
  b.shieldDone = true;
  b.stunUntil = b.time + STUN_S;
  b.boss.path = null;
  b.zones = b.zones.filter((z) => z.landed);
  ev.push({ kind: "shield-break", player: "boss", x: b.boss.x, y: b.boss.y });
}
function shieldTick(b, events, h = 0) {
  if (!b.shield && !b.shieldDone && b.boss.hp > 0 && b.boss.hp <= b.boss.max * SHIELD_AT) raiseShield(b, events);
  if (!b.shield) return;
  const sh = b.shield;
  // (cardLive: no hurry with a card. While somebody has one open at the trick, under the shield, its lights and its count wait)
  if (b.cardLive && live(b).some((p) => p.stone && focused(p))) { for (const st of sh.stones) if (st.until) st.until += h; if (sh.until) sh.until += h; }
  for (const st of sh.stones) if (st.lit && st.until && b.time >= st.until) { // a lantern or a half goes out
    st.lit = false; st.until = 0;
    events.push({ kind: "stone-out", player: "boss", trick: sh.kind, x: st.x, y: st.y });
  }
  if (sh.kind === "bottle" && sh.n > 0 && b.time >= sh.until) { // too slow: it bursts, and the count starts over
    sh.n = 0; sh.until = 0;
    events.push({ kind: "bottle-fail", player: "boss", trick: sh.kind, x: sh.stones[0].x, y: sh.stones[0].y });
    if (!b.zones.some((z) => !z.landed)) events.push(...openZones(b, "bottled_storm"));
  }
  for (const p of live(b)) {
    const f = LB.current(p.inst, "me");
    if (!f || f.fainted) continue;
    if (p.auto && !busy(p) && !p.meaning && b.time >= (p.headingAt || 0)) { // (computer players head for the nearest unlit stone)
      p.headingAt = b.time + 1;
      const open = b.shield.stones.filter((s) => !s.lit).sort((a, c) => dist(a, f) - dist(c, f))[0];
      if (open && !b.zones.some((z) => !z.landed && inside(z, f, b))) LB.input(p.inst, { goTo: { x: open.x, y: open.y } }, "me");
    }
    if (busy(p) || p.meaning || b.time < p.stoneWait) continue;
    const k = b.shield.stones.findIndex((s) => !s.lit && Math.hypot(f.x - s.x, f.y - s.y) <= STONE_R + 8);
    if (k < 0) continue;
    const own = p.id === b.me;
    if (p.asksCards) { // (one of their own cards, as for an attack)
      p.stone = { id: ++b.seq, at: k, card: true, q: null, timeLeft: Infinity, total: Infinity, ...(b.cardLive ? { open: 0 } : {}) };
      if (b.cardLive) { LB.input(p.inst, { move: null, goTo: null }, "me"); b.quizzes[p.id] = { id: p.stone.id, move: "word_stone", role: "stone" }; }
      events.push({ kind: "card-open", side: "me", player: p.id, move: "word_stone", x: f.x, y: f.y });
      continue;
    }
    const q = own ? (b.ask ? b.ask("word_stone", p.inst) : null) : farQuestion();
    if (!q || !Array.isArray(q.options) || !q.options.length) { p.stoneWait = b.time + STONE_RETRY_S; continue; }
    const total = own ? LB.QUIZ_S : LB.QUIZ_S + LAG_S;
    // (`at`: which stone. Not "stone": raidlive.js marks a stone question with stone: true for the screen, which
    // overwrote it, so a player's own right answers said "The stone lights up!" and lit nothing; seen 2026-12-13)
    p.stone = { id: ++b.seq, at: k, q, timeLeft: total, total };
    b.quizzes[p.id] = { id: p.stone.id, move: "word_stone", role: "stone" };
    events.push({ kind: "quiz", player: p.id, role: "stone", stone: k, x: f.x, y: f.y });
  }
}
function settleStone(b, p, correct, choice) {
  const s = p.stone;
  p.stone = null;
  delete b.quizzes[p.id];
  if (!s.card) { if (correct) p.dodged.right++; else p.dodged.wrong++; }
  const f = LB.current(p.inst, "me");
  const st = b.shield && b.shield.stones[s.at];
  const ev = [{ kind: "answer", player: p.id, role: "stone", move: "word_stone", uid: s.q ? s.q.uid : null, correct, fast: false, choice, right: s.q ? s.q.answer : null, x: f.x, y: f.y }];
  if (!correct) { p.stoneWait = b.time + STONE_RETRY_S; ev.push({ kind: "stone-flicker", player: p.id, stone: s.at, x: st ? st.x : f.x, y: st ? st.y : f.y }); return ev; }
  if (!st || st.lit) return ev;
  const sh = b.shield, trick = sh.kind || "stones";
  if (trick === "bottle") { // everyone's right answers count, within the time from the first
    if (!sh.n) sh.until = b.time + trickTime(b, "window");
    sh.n++;
    ev.push({ kind: "stone-lit", player: p.id, trick, stone: s.at, n: sh.n, need: sh.need, x: st.x, y: st.y });
    if (sh.n >= sh.need) breakShield(b, ev);
    return ev;
  }
  if (trick === "copies") { // a shadow: the real one, or not
    if (s.at === b.shieldReal) { breakShield(b, ev); return ev; }
    st.lit = true;
    ev.push({ kind: "copy-fake", player: p.id, trick, stone: s.at, x: st.x, y: st.y });
    return ev;
  }
  st.lit = true;
  if (TRICK[trick] && TRICK[trick].lasts) st.until = b.time + trickTime(b, "lasts");
  ev.push({ kind: "stone-lit", player: p.id, trick, stone: s.at, x: st.x, y: st.y });
  if (sh.stones.every((x) => x.lit)) breakShield(b, ev);
  return ev;
}

// ---------- the clock ----------
export function step(b, dt) {
  const h = clamp(Number(dt) || 0, 0, 0.25);
  const events = b.fired.splice(0); // (moves fired from the aim moment since the last step)
  if (b.over) { for (const p of b.players) LB.step(p.inst, h); if (b.boss.act) b.boss.act.t += h; return events; }
  if (b.cardMode && cardOpen(b)) return events; // (everybody waits for the card)
  b.time += h;
  bossThink(b, h, events);
  autoDodge(b);
  zonesTick(b, h, events);
  if (!b.shield && !b.players.some((p) => p.meaning) && b.time >= b.nextMeaningAt && !b.zones.some((z) => !z.landed)) startMeaning(b, events);
  meaningTick(b, h, events);
  shieldTick(b, events, h);
  const boss = b.boss;
  for (const p of b.players) {
    if (p.out) continue;
    if (p.cover && p.coverLeft !== 0) p.coverLeft = Math.max(0, (p.coverLeft ?? COVER_S) - h);
    if (p.dodge) { // this player's world waits for their answer
      p.dodge.timeLeft -= h;
      if (p.dodge.timeLeft <= 0) events.push(...settleDodge(b, p, false, null));
      continue;
    }
    if (p.stone) {
      p.stone.timeLeft -= h;
      if (p.stone.card) p.stone.open += h;
      if (p.stone.timeLeft <= 0) events.push(...settleStone(b, p, false, null));
      if (b.dodges) continue; // (the old way: this player's world waits; now they walk on while answering)
    }
    if (p.down) { LB.step(p.inst, h); continue; }
    const s = p.inst.theirs[0];
    Object.assign(s, { x: boss.x, y: boss.y, vx: 0, vy: 0, hp: boss.hp, max: boss.max, fainted: boss.hp <= 0, face: boss.face });
    const before = s.hp;
    let ev = tag(LB.step(p.inst, h), p.id);
    if (b.focus && p.inst.quiz && !p.inst.quiz.card && p.focusQ !== p.inst.quiz) { p.focusQ = p.inst.quiz; p.focusAt = b.time - (p.inst.quiz.total - p.inst.quiz.timeLeft); } // (its card just opened)
    const taken = before - s.hp;
    if (taken > 0 && b.shield) { // the fog takes it
      s.hp = before;
      ev = ev.map((e) => (e.kind === "hit" && e.target === "foe" ? { ...e, dmg: 0, shielded: true } : e));
    } else if (taken > 0) {
      const k = stunned(b) ? 1 + STUN_EXTRA : 1;
      boss.hp = Math.max(0, boss.hp - taken * k);
      boss.hurt = { t: 0 };
      if (k > 1) ev = ev.map((e) => (e.kind === "hit" && e.target === "foe" ? { ...e, dmg: Math.round(e.dmg * k), stunned: true } : e));
    }
    const robot = b.autoAnswer && (p.auto || p.id !== b.me);
    if (robot && p.inst.quiz && !p.inst.quiz.asked) { p.inst.quiz.asked = true; p.autoAt = b.time + b.autoAnswer.delay; }
    if (robot && p.inst.quiz && !p.inst.quiz.card && b.time >= p.autoAt) ev.push(...tag(LB.answer(p.inst, b.rand() < b.autoAnswer.right ? p.inst.quiz.q.answer : null), p.id));
    syncQuiz(b, p, ev);
    keepApart(b, p);
    events.push(...ev.filter((e) => e.kind !== "end"));
    if (p.inst.over && !p.inst.won && !p.down) { p.down = true; events.push({ kind: "down", player: p.id }); }
    if (boss.hp <= 0) break;
  }
  if (b.autoAnswer) for (const p of b.players) if (p.dodge && !p.dodge.auto && (p.auto || p.id !== b.me)) { p.dodge.auto = true; p.dodge.timeLeft = Math.min(p.dodge.timeLeft, b.autoAnswer.delay + 0.01); if (b.rand() < b.autoAnswer.right) events.push(...settleDodge(b, p, true, p.dodge.q.answer)); }
  if (b.autoAnswer) for (const p of b.players) if (p.stone && !p.stone.auto && !p.stone.card && (p.auto || p.id !== b.me)) { p.stone.auto = true; p.stone.timeLeft = Math.min(p.stone.timeLeft, b.autoAnswer.delay + 0.01); if (b.rand() < b.autoAnswer.right) events.push(...settleStone(b, p, true, p.stone.q.answer)); }
  if (boss.hurt && (boss.hurt.t += h) > 0.3) boss.hurt = null;
  b.rage = boss.hp <= boss.max * 0.5;
  if (boss.hp <= 0) end(b, true, events);
  else if (!live(b).length && b.players.length) end(b, false, events);
  else if (b.time >= b.timeLimit) end(b, false, events, "time");
  return events;
}
function end(b, won, events, why = null) {
  b.over = true;
  b.won = won;
  b.zones = b.zones.filter((z) => z.landed);
  for (const p of b.players) {
    if (p.dodge) { p.dodge = null; delete b.quizzes[p.id]; }
    p.stone = null;
    p.meaning = null;
    p.inst.quiz = null;
    p.inst.over = true;
    p.inst.won = won;
    delete b.quizzes[p.id];
  }
  if (won) b.boss.act = { kind: "faint", t: 0, dur: 1.2 };
  events.push({ kind: "end", won, why, player: "boss" });
}
/** The boss is big: a creature that walks into it is pushed back out round it. */
function keepApart(b, p) {
  const f = LB.current(p.inst, "me");
  if (!f || f.fainted || f.air || f.under) return;
  const d = dist(b.boss, f);
  if (d >= BOSS_BODY) return;
  const u = unit(f.x - b.boss.x, f.y - b.boss.y);
  const x = b.boss.x + u.x * BOSS_BODY, y = b.boss.y + u.y * BOSS_BODY;
  if (b.ground.canStand(b.map, x, y, { type: f.type, species: f.species })) { f.x = x; f.y = y; }
}

// ---------- someone leaves, or comes back ----------
export function removePlayer(b, id, why = "dropped") {
  const p = b.byId.get(id);
  if (!p || p.out) return [];
  const before = b.players.filter((x) => !x.out).map((x) => x.cards);
  p.out = true;
  p.dodge = null;
  p.stone = null;
  p.meaning = null;
  p.inst.quiz = null;
  delete b.quizzes[id];
  if (!b.over && before.length > 1) p.taken = dropped(b.boss, p.cards, before);
  return [{ kind: "left", player: id, why }];
}
export function addPlayer(b, player) {
  const p = b.byId.get(player && player.id);
  if (!p || !p.out || b.over) return [];
  p.out = false;
  rejoined(b.boss, p.taken);
  p.taken = null;
  return [{ kind: "back", player: p.id }];
}

// ---------- what the screen draws ----------
function bossView(b) {
  const s = b.boss;
  return { boss: true, id: s.id, type: s.type, x: s.x, y: s.y, face: s.face, hp: s.hp, max: s.max, rage: !!b.rage, name: s.id,
           act: s.act ? { kind: s.act.kind, t: Math.min(1, s.act.t / s.act.dur), move: s.act.move || null } : null, hurt: !!s.hurt,
           moving: !!(s.path && s.path.length && !s.act), fainted: s.hp <= 0, shield: !!b.shield, stunned: stunned(b) };
}
function allyView(p) {
  const f = LB.current(p.inst, "me");
  return { id: p.id, username: p.username, x: f.x, y: f.y, face: f.face, look: f.look, type: f.type, species: f.species, hp: f.hp, max: f.max,
           moving: !f.fainted && (f.speed || 0) > 5, act: f.act ? { kind: f.act.kind, t: Math.min(1, f.act.t / f.act.dur) } : null,
           fainted: f.fainted, down: p.down, out: p.out, asking: !!(p.dodge || p.stone || p.inst.quiz || p.asking),
           focus: shieldLeft(p) || p.shieldLeft || 0 };
}
const zoneView = (z) => ({ ...z, hit: undefined, follow: undefined, warnT: Math.max(0, Math.min(1, z.t / z.warn)), waiting: z.t < 0, landed: z.t >= z.warn });

/** Everything player `id`'s screen draws: their own battle's view, with the real boss as the rival, the other
 * players' creatures, the danger zones, and the raid's numbers. (A device that isn't fighting: the first player's.) */
export function view(b, id = b.me) {
  const p = b.byId.get(id) || b.players[0];
  const v = LB.view(p.inst);
  v.foe = { ...v.foe, ...bossView(b) };
  v.boss = bossView(b);
  v.allies = b.players.filter((x) => x !== p).map(allyView);
  v.zones = b.zones.map(zoneView);
  v.stones = b.shield ? b.shield.stones.map((x) => ({ x: x.x, y: x.y, lit: x.lit, kind: b.shield.kind || "stones", left: x.until ? Math.max(0, x.until - b.time) : 0 })) : [];
  // My own fog patches (the right patch isn't told: the screen shows the meanings, the player finds the right one)
  v.meaning = p.meaning ? { id: p.meaning.id, spots: p.meaning.spots.map((x) => ({ ...x })), labels: p.meaning.q ? p.meaning.q.labels.slice() : null,
    prompt: p.meaning.q ? p.meaning.q.prompt : "", sentence: p.meaning.q ? p.meaning.q.sentence : "", reverse: p.meaning.q ? p.meaning.q.reverse : false,
    uid: p.meaning.q ? p.meaning.q.uid : null, timeLeft: Math.max(0, p.meaning.warn - p.meaning.t), total: p.meaning.warn } : null;
  v.raid = { boss: b.boss.id, hp: b.boss.hp, max: b.boss.max, rage: !!b.rage, timeLeft: Math.max(0, b.timeLimit - b.time), dark: (b.dark || 0) > b.time,
             shield: !!b.shield, stunned: stunned(b), mood: b.mood || null, look: b.look || "base", elements: !!b.elements, element: b.boss.type,
             trick: b.shield ? b.shield.kind || "stones" : b.trick || "stones", // (raid_variants: the half-health trick)
             bottle: b.shield && b.shield.kind === "bottle" ? { n: b.shield.n, need: b.shield.need, left: b.shield.n ? Math.max(0, b.shield.until - b.time) : 0 } : null,
             players: b.players.map((x) => ({ id: x.id, username: x.username, down: x.down, out: x.out, me: x === p, look: LB.current(x.inst, "me").look,
               right: Math.max(Number.isInteger(x.rightSeen) ? x.rightSeen : 0, (result(b, x.id).right || 0) + (result(b, x.id).cards || 0)) })) };
  v.over = b.over;
  v.won = b.won;
  if (cardOpen(b) && p.id === b.me) v.quiz = null; // (the card has a screen of its own)
  else if (p.dodge) v.quiz = { side: "foe", dodge: true, move: p.dodge.move, q: p.dodge.q, timeLeft: p.dodge.timeLeft, total: p.dodge.total };
  else if (p.stone) v.quiz = { side: "me", stone: true, move: "word_stone", q: p.stone.q, timeLeft: p.stone.timeLeft, total: p.stone.total };
  else if (b.quizzes[p.id] && b.quizzes[p.id].q) v.quiz = { side: b.quizzes[p.id].role === "dodge" ? "foe" : "me", move: b.quizzes[p.id].move, q: b.quizzes[p.id].q, timeLeft: b.quizzes[p.id].timeLeft, total: b.quizzes[p.id].total, dodge: b.quizzes[p.id].role === "dodge", stone: b.quizzes[p.id].role === "stone" };
  return v;
}

/** For rules.finishBattle: as any live battle's result, mode "raid" (no rating), with the dodges counted in. */
export function result(b, id = b.me) {
  const p = b.byId.get(id);
  const r = p ? LB.battleResult(p.inst) : { mode: "raid" };
  const a = p ? p.inst.answers : { right: 0, wrong: 0 };
  return { ...r, mode: "raid", won: !!b.won, boss: b.boss.id, right: (a.right || 0) + (p ? p.dodged.right : 0), wrong: (a.wrong || 0) + (p ? p.dodged.wrong : 0), ...(p && p.asksCards ? { cards: Math.max((a.cards || 0) + p.stoneCards, p.cardsSeen || 0) } : {}) };
}

// ---------- across the network (partylive.js) ----------
// A creature's fixed parts are made the same on every device from the same checked team; the rest is sent.
const FIXED = new Set(["side", "index", "name", "look", "type", "species", "moves", "atk", "def", "spd", "hungry"]);
const FX_KEYS = ["id", "kind", "form", "side", "move", "element", "x", "y", "dx", "dy", "r", "blast", "len", "half", "width", "warn", "t", "landed", "done", "speed", "turn"];
const ZONE_KEYS = ["id", "move", "element", "kind", "t", "warn", "landed", "x", "y", "r", "r0", "r1", "gap", "gapAt", "dx", "dy", "w", "len", "half", "a0", "turn",
  "angle", "period", "off", "cell", "par", "n", "pr", "heart", "rot", "arms", "pitch", "apart", "glyph", "neg", "step", "stay"];
// a shape's sizes as they arrive, kept within what any boss move uses (a huge count or a tiny period would make the
// drawing loop for ever)
const ZONE_LIMITS = { n: [0, 12], arms: [0, 6], pr: [0, 80], heart: [0, 80], pitch: [8, 120], period: [16, 400], cell: [16, 200], apart: [16, 200], w: [0, 160], len: [0, 600], r: [0, 400], r0: [0, 400], r1: [0, 600], glyph: [0, LOST_WORDS.length - 1], stay: [0, 10] };
const BOSS_KEYS = ["x", "y", "face", "hp", "max"];
const round = (v) => (finite(v) ? Math.round(v * 100) / 100 : v);

export function snapshot(b) {
  const pick = (o, keys) => { const out = {}; for (const k of keys) if (o[k] !== undefined) out[k] = round(o[k]); return out; };
  const players = {};
  for (const p of b.players) {
    const f = LB.current(p.inst, "me");
    const lf = {};
    for (const k of Object.keys(f)) if (!FIXED.has(k)) lf[k] = f[k];
    players[p.id] = { i: p.inst.me, f: lf, bench: p.inst.mine.map((x) => ({ hp: x.hp, max: x.max, fainted: !!x.fainted })), down: p.down, out: p.out,
                      aiming: p.inst.aiming ? { move: p.inst.aiming.move, t: round(p.inst.aiming.timeLeft), total: p.inst.aiming.total } : null,
                      combo: p.inst.combo, fx: p.inst.fx.slice(-40).map((x) => pick(x, FX_KEYS)), asking: !!(p.dodge || p.stone || p.inst.quiz),
                      right: result(b, p.id).right || 0, ...(b.cardLive ? { cards: result(b, p.id).cards || 0 } : {}), ...(b.cardLive || p.cover ? { shield: round(shieldLeft(p)) } : {}),
                      meaning: p.meaning ? { id: p.meaning.id, spots: p.meaning.spots.map((x) => ({ x: round(x.x), y: round(x.y) })), right: p.meaning.right, t: round(p.meaning.t), warn: p.meaning.warn } : null };
  }
  return { time: round(b.time), over: b.over, won: b.won, rage: b.rage, dark: b.dark || 0, nextBossAt: b.nextBossAt, lastMove: b.lastMove, sincePattern: b.sincePattern,
           nextMeaningAt: round(b.nextMeaningAt), shieldDone: !!b.shieldDone, stunUntil: round(b.stunUntil || 0), mood: b.mood || null, look: b.look || "base", ...(b.elements ? { elements: true } : {}),
           shield: b.shield ? { kind: b.shield.kind || "stones", n: b.shield.n || 0, need: b.shield.need || 0, until: round(b.shield.until || 0),
             stones: b.shield.stones.map((x) => ({ x: round(x.x), y: round(x.y), lit: !!x.lit, until: round(x.until || 0) })) } : null, // (never which shadow is real)
           boss: { ...pick(b.boss, BOSS_KEYS), act: b.boss.act ? { kind: b.boss.act.kind, t: round(b.boss.act.t), dur: b.boss.act.dur, move: b.boss.act.move || null } : null, hurt: !!b.boss.hurt },
           zones: b.zones.map((z) => pick(z, ZONE_KEYS)), players, tiles: b.mapChanged ? b.map.tiles.slice() : null };
}

/** The host's picture, on a guest: every number checked before use; a bad one throws and the picture is skipped. */
export function applySnapshot(b, s, myId = b.me) {
  if (!isObj(s) || !finite(s.time)) throw new Error("bad_picture");
  b.time = s.time;
  b.over = s.over === true;
  b.won = s.won === true ? true : s.won === false ? false : null;
  b.rage = s.rage === true;
  b.dark = finite(s.dark) ? s.dark : 0;
  if (finite(s.nextBossAt)) b.nextBossAt = s.nextBossAt;
  if (typeof s.lastMove === "string" && bossMove(s.lastMove)) b.lastMove = s.lastMove;
  if (finite(s.sincePattern)) b.sincePattern = clamp(Math.floor(s.sincePattern), 0, 99);
  if (finite(s.nextMeaningAt)) b.nextMeaningAt = s.nextMeaningAt;
  if (finite(s.stunUntil)) b.stunUntil = s.stunUntil;
  b.shieldDone = s.shieldDone === true;
  if ("mood" in s) b.mood = isMood(s.mood) ? s.mood : null; // (the host's: raid_variants)
  if (isVersion(b.boss.id, s.look)) b.look = s.look; // (a host on an older app may send "base": ours stays)
  if ((s.elements === true) !== !!b.elements) setElements(b, s.elements === true); else if (b.elements) setElements(b, true); // (the host's: raid_elements)
  if (isObj(s.shield) && Array.isArray(s.shield.stones)) {
    const kind = isTrick(s.shield.kind) ? s.shield.kind : "stones";
    const stones = s.shield.stones.slice(0, STONES).filter((x) => isObj(x) && finite(x.x) && finite(x.y))
      .map((x) => ({ x: clamp(x.x, 0, b.width), y: clamp(x.y, 0, b.height), lit: x.lit === true, until: finite(x.until) ? x.until : 0 }));
    const num = (v, hi) => (finite(v) ? clamp(Math.floor(v), 0, hi) : 0);
    b.shield = stones.length ? { kind, stones, n: num(s.shield.n, 99), need: num(s.shield.need, 99), until: finite(s.shield.until) ? s.shield.until : 0 } : null;
  } else b.shield = null;
  if (isObj(s.boss)) {
    for (const k of BOSS_KEYS) if (finite(s.boss[k])) b.boss[k] = k === "x" ? clamp(s.boss[k], 0, b.width) : k === "y" ? clamp(s.boss[k], 0, b.height) : s.boss[k];
    b.boss.hp = clamp(b.boss.hp, 0, b.boss.max);
    const a = s.boss.act;
    b.boss.act = isObj(a) && (a.kind === "attack" || a.kind === "faint") && finite(a.t) && finite(a.dur) ? { kind: a.kind, t: a.t, dur: clamp(a.dur, 0.1, 5), move: typeof a.move === "string" && bossMove(a.move) ? a.move : null } : null;
    b.boss.hurt = s.boss.hurt === true ? { t: 0 } : null;
  }
  if (Array.isArray(s.zones)) b.zones = s.zones.slice(0, MAX_ZONES).filter((z) => isObj(z) && bossMove(z.move) && finite(z.x) && finite(z.y) && finite(z.t) && finite(z.warn))
    .map((z) => { const o = { hit: [] }; for (const k of ZONE_KEYS) if (z[k] !== undefined && (typeof z[k] !== "number" || finite(z[k]))) o[k] = ZONE_LIMITS[k] && finite(z[k]) ? clamp(z[k], ...ZONE_LIMITS[k]) : z[k]; o.kind = ZONE_KINDS.includes(z.kind) ? z.kind : "circle"; return o; });
  if (isObj(s.players)) for (const p of b.players) {
    const x = s.players[p.id];
    if (!isObj(x)) continue;
    p.down = x.down === true;
    p.out = x.out === true;
    if (Number.isInteger(x.i) && x.i >= 0 && x.i < p.inst.mine.length) p.inst.me = x.i;
    if (Array.isArray(x.bench)) p.inst.mine.forEach((f, i) => { const y = x.bench[i]; if (isObj(y) && finite(y.hp)) { f.hp = clamp(y.hp, 0, f.max * 2); f.fainted = !!y.fainted; if (finite(y.max) && y.max > 0) f.max = y.max; } });
    const f = LB.current(p.inst, "me");
    if (isObj(x.f) && finite(x.f.x) && finite(x.f.y)) {
      const to = { x: clamp(x.f.x, 0, b.width), y: clamp(x.f.y, 0, b.height) };
      for (const [k, v] of Object.entries(x.f)) if (!FIXED.has(k) && k !== "x" && k !== "y") f[k] = v;
      p.glide = { x: to.x, y: to.y };
      if (!finite(f.x) || dist(f, to) > 64) { f.x = to.x; f.y = to.y; }
    }
    p.inst.combo = Number.isInteger(x.combo) ? clamp(x.combo, 0, 9) : 0;
    const a = x.aiming; // (the aim moment, to show; it never goes off here: the host fires it)
    p.inst.aiming = isObj(a) && typeof a.move === "string" && Array.isArray(f.moves) && f.moves.includes(a.move) && finite(a.t) && finite(a.total)
      ? { move: a.move, power: 0, surged: false, timeLeft: clamp(a.t, 0, LB.AIM_S), total: clamp(a.total, 0.1, LB.AIM_S) } : null;
    readMeaning(b, p, x.meaning, myId);
    if (Number.isInteger(x.right) && x.right >= 0 && x.right < 100000) p.rightSeen = x.right; // (everyone's right answers, for the victory picture)
    if (Array.isArray(x.fx)) p.inst.fx = x.fx.slice(0, 40).filter((q) => isObj(q) && finite(q.x) && finite(q.y));
    if (p.id !== myId) p.asking = x.asking === true;
    if (b.cardLive) { if (Number.isInteger(x.cards) && x.cards >= 0 && x.cards < 100000) p.cardsSeen = x.cards; }
    p.shieldLeft = finite(x.shield) ? clamp(x.shield, 0, CARD_SHIELD_S) : 0;
  }
  if (Array.isArray(s.tiles) && s.tiles.length === b.map.tiles.length) b.map.tiles.splice(0, b.map.tiles.length, ...s.tiles);
  for (const p of b.players) { p.inst.over = b.over; if (b.over) p.inst.won = b.won; }
}

/** A player's fog patches from the host's picture; on my own player's device, my own word laid on them. */
function readMeaning(b, p, m, myId) {
  const ok = isObj(m) && Number.isInteger(m.id) && Array.isArray(m.spots) && m.spots.length === 4 && m.spots.every((x) => isObj(x) && finite(x.x) && finite(x.y))
    && Number.isInteger(m.right) && m.right >= 0 && m.right < 4 && finite(m.t) && finite(m.warn);
  if (!ok) { p.meaning = null; return; }
  const spots = m.spots.map((x) => ({ x: clamp(x.x, 0, b.width), y: clamp(x.y, 0, b.height) }));
  const warn = clamp(m.warn, 0.5, 15);
  if (p.meaning && p.meaning.id === m.id) { p.meaning.spots = spots; p.meaning.t = clamp(m.t, 0, warn); return; }
  p.meaning = { id: m.id, spots, right: m.right, t: clamp(m.t, 0, warn), warn, q: p.id === myId ? meaningQuestion(b, p, m.right) : null, walking: true };
}

/** Between pictures on a guest: creatures glide to where the host has them, zones and shots move on. */
export function glide(b, dt, myId = b.me) {
  const h = clamp(Number(dt) || 0, 0, 0.1);
  const k = 1 - Math.exp(-h * 12);
  for (const p of b.players) {
    const f = LB.current(p.inst, "me");
    if (p.shieldLeft) p.shieldLeft = Math.max(0, p.shieldLeft - h);
    if (p.glide && f) { f.x += (p.glide.x - f.x) * k; f.y += (p.glide.y - f.y) * k; }
    if (f && f.act) f.act.t = Math.min(f.act.dur, f.act.t + h);
    if (p.inst.aiming) p.inst.aiming.timeLeft = Math.max(0, p.inst.aiming.timeLeft - h);
    for (const q of p.inst.fx) { if (finite(q.t)) q.t += h; if (q.kind === "projectile" && finite(q.speed) && finite(q.dx) && finite(q.dy)) { q.x += q.dx * q.speed * h; q.y += q.dy * q.speed * h; } }
  }
  for (const z of b.zones) z.t += h;
  for (const p of b.players) if (p.meaning) p.meaning.t = Math.min(p.meaning.warn, p.meaning.t + h);
  if (b.boss.act) b.boss.act.t += h;
  b.time += h;
}

/** A guest's copy, filled from pictures, runs on as the host (the old host is gone). */
export function takeOver(b) {
  b.nextBossAt = Math.max(b.nextBossAt || 0, b.time + 1.5);
  b.boss.path = null;
  b.boss.replan = 0;
  for (const p of b.players) { p.glide = null; p.inst.quiz = null; p.dodge = null; p.stone = null; p.shieldLeft = 0; if (p.asksCards && p.cardsSeen) { p.inst.answers.cards = p.cardsSeen; p.stoneCards = 0; } } // (the cards answered so far, as the old host counted them)
  b.quizzes = {};
}
