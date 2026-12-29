// Live battles with more than two people (raid bosses, prototype "raid_live"; class battles, the Classroom session):
// the network link only. Several devices, one battle: the HOST (the server's pick: the raid's opener, or the teacher's
// device watching a class game) runs the battle engine (crowdbattle.js); every other device is a GUEST that runs no
// battle of its own, draws the host's pictures of it, sends its player's controls and answers its own questions.
// rankedlive.js does the same for two players; this is that, for 2 to 8, agreed with the Classroom session
// (side-session notes, raid-live/shared-layer.md).
//
// In plain words:
//   - The devices meet on a Supabase Realtime broadcast channel named after the party (`party-<id>`, an id only its
//     members are told). Each says hello with its team; the host checks every team (as a friend's team is checked:
//     remote.cleanTeam, battle.fighters, boss moves taken out) and sends everyone the list of who fights with what.
//   - The host sends pictures of the battle a few times a second (fewer for more players: Supabase's free plan allows
//     about 100 messages a second for the whole app, and each delivery counts). Guests glide between them.
//   - Guests send only their controls (when they change) and, for each question, right or wrong and whether it was
//     fast. Never the word. Everything that arrives is checked before use: who sent it is a member, the player it
//     moves is the sender's own, numbers are in range, a move is one the creature has.
//   - Someone goes quiet: their creature stands still after STALL_S; after `rejoinS` they are out of the battle
//     (a raid boss loses their share of its health, raid.js); heard again, they are back in.
//   - The host goes quiet: everyone waits; after HANDOVER_S the next member in joining order who is still here runs
//     the battle on from the last picture (raids). Where the host can't be replaced (a class game, the teacher's
//     device), the battle stops and nothing counts.
//
// Nothing here touches the page or the network library: the screen gives it a transport ({send, onMessage, joined,
// close}: realtimeLink, or a stand-in in the tests) and an engine with the agreed calls:
//   newCrowdBattle(opts) input(b, cmd, id) answer(b, id, choice) remoteAnswer(b, id, correct, fast) step(b, dt)
//   snapshot(b) applySnapshot(b, state, myId) takeOver(b) removePlayer(b, id) addPlayer(b, player) movesOf(b, id)
//   (b.quizzes: the open questions, by player id: {id, move, role})

import { cleanTeam, clampInt, LIMITS, withoutNew } from "./remote.js";
import { feature } from "../prototype.js";
import { fighters, friendTeam } from "./battle.js";
import { noBossMoves } from "./raid.js";

export const PROTOCOL = 1;
export const PING_S = 1;        // "still here", when nothing else has been sent for this long
export const STALL_S = 1.5;     // a guest quiet this long: its creature stands still; the host quiet: everyone waits
export const HANDOVER_S = 10;   // the host quiet this long: the next member takes over (or the battle stops)
export const HEARD_S = 3;       // "still here" for a handover: heard within this
export const HELLO_S = 20;      // meeting: give up on anyone not heard by then
export const HELLO_EVERY_S = 0.7;
export const INPUT_HZ = 6;      // a guest's controls, a second at most
export const MAX_EVENTS = 60;
export const QUIZ_S = 5;
export const FAST_S = 2;
export const MAX_PLAYERS = 8;
/** Pictures a second for this many fighters (the Classroom session: keep a class of 8 under the plan's limit). */
export const snapHzFor = (n) => (n <= 3 ? 8 : n <= 5 ? 5 : 4);

const finite = (v) => typeof v === "number" && Number.isFinite(v);
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const isId = (v) => typeof v === "string" && v.length > 0 && v.length <= 64;

/** A team from another device: checked as a friend's team is, with no boss moves and no week's rule. */
export function teamFrom(sent) {
  const team = friendTeam({ team: cleanTeam(Array.isArray(sent) ? sent.slice(0, 12) : []) }, null);
  return fighters(null, noBossMoves(team), { rule: null });
}
export const cardsFrom = (v) => clampInt(v, 0, LIMITS.known, 0);

/** The Realtime channel for a party, as {send, onMessage, joined, close}. `client` is the Supabase client. */
export async function realtimeLink(client, partyId) {
  const heard = new Set();
  const ch = client.channel(`party-${partyId}`, { config: { broadcast: { self: false, ack: false } } });
  ch.on("broadcast", { event: "pt" }, ({ payload }) => { for (const f of heard) f(payload); });
  await new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error("timeout")), HELLO_S * 1000);
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") { clearTimeout(t); ok(); } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") { clearTimeout(t); no(new Error(status)); }
    });
  });
  return {
    send: (msg) => { try { ch.send({ type: "broadcast", event: "pt", payload: msg }); } catch { /* down: the others notice the silence */ } },
    onMessage: (f) => heard.add(f),
    joined: () => ch.state === "joined",
    close: () => { heard.clear(); try { client.removeChannel(ch); } catch { /* gone already */ } },
  };
}

/** A guest's controls, checked on the host: only what is there and in range; a move only one its creature has. */
export function cleanInput(m, b, moves) {
  const cmd = {};
  const w = finite(b && b.width) ? b.width : 4096, h = finite(b && b.height) ? b.height : 4096;
  const pt = (p, lo, hiX, hiY) => (isObj(p) && finite(p.x) && finite(p.y) ? { x: clamp(p.x, lo, hiX), y: clamp(p.y, lo, hiY) } : null);
  if ("move" in m) cmd.move = pt(m.move, -1, 1, 1);
  if ("goTo" in m) cmd.goTo = pt(m.goTo, 0, w, h);
  if ("aim" in m) cmd.aim = pt(m.aim, 0, w, h);
  if (typeof m.attack === "string" && Array.isArray(moves) && moves.includes(m.attack)) { cmd.attack = m.attack; if (m.heavy === true) cmd.heavy = true; }
  if (m.fire === true) cmd.fire = true; // (the aim moment: fire now)
  if ("hold" in m) cmd.hold = typeof m.hold === "string" && Array.isArray(moves) && moves.includes(m.hold) ? m.hold : null;
  // the guest's own Auto / Manual aim switch (the owner: "on all adventure, battles, raids"): the aim moment off or on,
  // and how long it lasts (the engine caps these again: livebattle.js input, AIM_WAIT_MAX)
  if (typeof m.aimMoment === "boolean") cmd.aimMoment = m.aimMoment;
  if (typeof m.cover === "boolean") cmd.cover = m.cover; // (a window over their fight: crowdbattle.js COVER_S, counted here)
  if (finite(m.aimWait)) cmd.aimWait = clamp(m.aimWait, 0.75, 6);
  return cmd;
}

/**
 * One device's end of a party battle.
 *   me        my user id; host: the host's id (may be someone not in `members`: a teacher watching)
 *   members   [{id, username}] the fighters, in joining order (the server's list)
 *   kind      "raid" | "class"; seed: the arena (the server's)
 *   team, cards, v2  my own team as sent to friends, my saved cards, the rebalanced moves on
 *   ownCards  (prototype raid_cards) this app can fight with its player's own flashcards. Used only when every player's app
 *             says so (`rc` in its hello, as `nm`): then the battle is made with `cardOpts` too. Else the
 *             whole raid keeps its questions, on every device
 *   engine    the battle engine's calls (above); makeMap(seed): the arena; battleOpts: anything more for
 *             newCrowdBattle (a raid's boss: `bossSide`)
 *   handover  false: the host can't be replaced (a class game)
 *   rejoinS   seconds a quiet player keeps their place (raid.REJOIN_S)
 *   report(said)  tell the server: "won" | "lost" | "quit" | "broken"
 */
export function partyLink({ me, host, members = [], kind = "raid", seed = 1, team = [], cards = 0, v2 = false, newMoves = feature("battle_moves_new"), ownCards = false, cardOpts = {}, transport, engine,
  makeMap, battleOpts = {}, handover = true, rejoinS = 30, minPlayers = 2, report = async () => {},
  now = () => performance.now() / 1000, rand = Math.random, online = () => (typeof navigator === "undefined" || navigator.onLine !== false) }) {
  const order = members.filter((m) => isObj(m) && isId(m.id)).slice(0, MAX_PLAYERS).map((m) => ({ id: m.id, username: String(m.username || "").slice(0, 40) }));
  const memberIds = new Set(order.map((m) => m.id));
  const fighting = memberIds.has(me);
  let hostId = host;
  const amHost = () => hostId === me;
  // (nm: this app has the attacks of prototype "battle_moves_new": used only when every player's app says so, else
  // every device takes them out of every team, as an app that has never heard of them does)
  const mine = { team: Array.isArray(team) ? team : [], cards: cardsFrom(cards), v2: !!v2, nm: !!newMoves, rc: !!ownCards };
  const hellos = new Map();     // id -> {team, cards, v2, nm} (host: what each member sent)
  const heard = new Map();      // id -> when last heard
  let players = null;           // [{id, username, team (raw), cards, v2}] once the host has said who fights
  let b = null, done = false, timer = 0, helloTimer = 0;
  let lastSent = -1e9, lastSnap = now(), seq = 0, stalledShown = 0, term = 0;
  let hooks = { banner: () => {}, close: () => {}, host: () => {} };
  const inbox = [];
  const removed = new Map();    // host: id -> when taken out of the battle
  const stalled = new Set();
  let connected = null;

  const send = (msg) => { lastSent = now(); transport.send({ v: PROTOCOL, from: me, ...msg }); };
  const startMsg = () => ({ t: "start", host: hostId, players: players.map((p) => ({ id: p.id, team: p.team, cards: p.cards, v2: p.v2, nm: p.nm, ...(p.rc ? { rc: true } : {}) })) });

  transport.onMessage((m) => {
    if (!isObj(m) || done || m.v !== PROTOCOL || !isId(m.from)) return;
    if (!memberIds.has(m.from) && m.from !== hostId) return;        // only the party's own devices
    heard.set(m.from, now());
    if (m.t === "hello") {
      if (memberIds.has(m.from) && !hellos.has(m.from)) hellos.set(m.from, { team: Array.isArray(m.team) ? m.team.slice(0, 12) : [], cards: cardsFrom(m.cards), v2: m.v2 === true, nm: m.nm === true, rc: m.rc === true });
      if (amHost() && players) send(startMsg());                     // (a late or repeated hello: tell them again)
      if (connected) connected.check();
      return;
    }
    if (m.t === "start") {
      if (m.from !== hostId || players || !Array.isArray(m.players)) return;
      players = m.players.filter((p) => isObj(p) && memberIds.has(p.id)).slice(0, MAX_PLAYERS)
        .map((p) => ({ id: p.id, username: (order.find((o) => o.id === p.id) || {}).username || "", team: Array.isArray(p.team) ? p.team.slice(0, 12) : [], cards: cardsFrom(p.cards), v2: p.v2 === true, nm: p.nm === true, rc: p.rc === true }));
      if (connected) connected.check();
      return;
    }
    inbox.push(m);
  });

  // ---------- meeting ----------
  function connect() {
    return new Promise((ok, no) => {
      const started = now();
      const stopIt = () => { clearInterval(helloTimer); connected = null; };
      connected = {
        check() {
          if (amHost() && !players) {
            const everyone = order.every((o) => o.id === me || hellos.has(o.id));
            const enough = order.filter((o) => o.id === me || hellos.has(o.id)).length >= minPlayers;
            if (everyone || (enough && now() - started > HELLO_S / 2)) {
              if (fighting) hellos.set(me, mine);
              players = order.filter((o) => hellos.has(o.id)).map((o) => ({ ...o, ...hellos.get(o.id) }));
              send(startMsg());
            }
          }
          if (players) { stopIt(); ok({ players: players.map((p) => ({ id: p.id, username: p.username })) }); }
        },
        fail(why) { stopIt(); no(new Error(why)); },
      };
      const hello = () => {
        if (now() - started > HELLO_S) {
          if (amHost() && order.filter((o) => o.id === me || hellos.has(o.id)).length >= minPlayers) { connected.check(); return; }
          if (connected) connected.fail("timeout");
          return;
        }
        if (amHost() && players) send(startMsg()); else send({ t: "hello", team: fighting ? mine.team : [], cards: mine.cards, v2: mine.v2, nm: mine.nm, ...(mine.rc ? { rc: true } : {}) });
        if (connected) connected.check();
      };
      hello();
      helloTimer = setInterval(hello, HELLO_EVERY_S * 1000);
    });
  }

  // ---------- the battle ----------
  const forBattle = (p) => ({ id: p.id, username: p.username, cards: p.cards, v2: p.v2, team: teamFrom(players.every((x) => x.nm) ? p.team : withoutNew(p.team)) });
  /** Every player's app fights with their own cards (known once the players are). */
  const withCards = () => !!players && players.length > 0 && players.every((p) => p.rc);
  function start({ ask = null, ...more } = {}) {
    if (!players) throw new Error("start_before_connect");
    b = engine.newCrowdBattle({ players: players.map(forBattle), map: makeMap(seed >>> 0), seed, mode: kind, ask, rand, remote: true,
      v2: players.every((p) => p.v2), me: fighting ? me : null, ...battleOpts, ...(withCards() ? cardOpts : {}), ...more });
    if (!b.quizzes) b.quizzes = {};
    if (!b.ask) b.ask = ask;
    lastSnap = now();
    for (const p of players) heard.set(p.id, now());
    timer = setInterval(heartbeat, PING_S * 1000);
    return b;
  }
  function heartbeat() {
    if (done) return;
    if (now() - lastSent >= PING_S * 0.9) send({ t: "ping" });
    if (!amHost() && b && !b.over) guestWatch();
  }

  /** The battle can't go on (the host is gone for good, or I am offline): nothing counts. */
  function lost() {
    if (done) return;
    done = true;
    clearInterval(timer);
    send({ t: "bye" });
    report("broken");
    hooks.close("lost");
  }

  // ----- host -----
  const host$ = { events: [], hz: 8 };
  function hostIncoming() {
    const out = [];
    const list = inbox.splice(0);
    for (let i = 0; i < list.length; i++) {
      const m = list[i], id = m.from;
      if (m.t === "host" || (m.t === "s" && id !== me && memberIds.has(id))) { // (I was away too long: someone else runs it now, and the rest is for a guest)
        takeClaim(m.t === "s" ? { id, from: id, term: m.term } : m);
        if (!amHost() && m.t === "s") { inbox.unshift(...list.slice(i)); break; }
        if (!amHost()) { inbox.unshift(...list.slice(i + 1)); break; }
        continue;
      }
      if (!memberIds.has(id) || !players.some((p) => p.id === id)) continue;
      if (removed.has(id) && m.t !== "quit" && m.t !== "bye") { // back in time? back in the battle
        removed.delete(id);
        const p = players.find((x) => x.id === id);
        out.push(...(engine.addPlayer(b, forBattle(p)) || []));
      }
      if (m.t === "in") {
        const cmd = cleanInput(m, b, engine.movesOf(b, id));
        if (Object.keys(cmd).length) { stalled.delete(id); engine.input(b, cmd, id); }
      } else if (m.t === "ans") {
        const q = b.quizzes && b.quizzes[id];
        if (q && q.id === m.id && !b.over) out.push(...(engine.remoteAnswer(b, id, m.correct === true, m.fast === true, m.idk === true) || []));
      } else if (m.t === "quit" || m.t === "bye") {
        if (!removed.has(id)) { removed.set(id, now()); out.push(...(engine.removePlayer(b, id, m.t) || [])); }
      }
    }
    return out;
  }
  /** Quiet players: standing still, then out of the battle. */
  function hostWatch(out) {
    for (const p of players) {
      if (p.id === me || removed.has(p.id)) continue;
      const quiet = now() - (heard.get(p.id) || 0);
      if (quiet > rejoinS) { removed.set(p.id, now()); out.push(...(engine.removePlayer(b, p.id, "dropped") || [])); }
      else if (quiet > STALL_S && !stalled.has(p.id)) { stalled.add(p.id); engine.input(b, { move: null, goTo: null }, p.id); }
    }
  }
  function hostStep(dt) {
    let events = hostIncoming();
    if (!amHost()) return [...events, ...guestStep(dt)]; // (handed over while I was away)
    if (done) return b.over ? [...events, ...engine.step(b, dt)] : events;
    hostWatch(events);
    const inBattle = players.filter((p) => !removed.has(p.id)).length;
    if (!b.over && fighting && !online()) { lost(); return events; }
    events = [...events, ...engine.step(b, dt)];
    for (const e of events) if (!String(e.kind).startsWith("card-")) host$.events.push(e); // (raid_cards: a card is its player's own; each device says what its own cards do)
    if (host$.events.length > MAX_EVENTS) host$.events.splice(0, host$.events.length - MAX_EVENTS);
    host$.hz = snapHzFor(Math.max(1, inBattle));
    const opened = events.some((e) => e.kind === "quiz" || e.kind === "end");
    const told = b.tell === true; // (a battle engine that wants the others to see something now: a boss's warning, prototype raid_fair)
    if (told) b.tell = false;
    if (opened || told || b.over || now() - lastSnap >= 1 / host$.hz) snapshot();
    return events;
  }
  function snapshot() {
    lastSnap = now();
    const quizzes = {};
    for (const [id, q] of Object.entries(b.quizzes || {})) if (isObj(q)) quizzes[id] = { id: q.id, move: q.move, role: q.role };
    send({ t: "s", seq: ++seq, term, over: !!b.over, state: engine.snapshot(b), quizzes, out: [...removed.keys()], events: host$.events.splice(0) });
  }

  // ----- guest -----
  const guest$ = { seen: 0, events: [], pendingIn: {}, sentIn: {}, inAt: -1e9, lastSeq: 0 };
  function guestIncoming() {
    for (const m of inbox.splice(0)) {
      if (m.t === "s" && m.from === hostId) {
        if (!Number.isInteger(m.seq) || m.seq <= guest$.lastSeq) continue;
        guest$.lastSeq = m.seq;
        lastSnap = now();
        try {
          if (isObj(m.state)) engine.applySnapshot(b, m.state, me);
          if (Array.isArray(m.events)) for (const e of m.events.slice(0, MAX_EVENTS)) if (isObj(e) && e.kind !== "quiz" && e.kind !== "answer") guest$.events.push({ ...e });
          if (m.over && !b.over) b.over = true;
          guestQuiz(isObj(m.quizzes) ? m.quizzes[me] : null);
        } catch { /* a bad picture is skipped: the next one puts it right */ }
      } else if (m.t === "host" || m.t === "s") {
        takeClaim(m.t === "s" ? { id: m.from, from: m.from, term: m.term } : m);
        if (m.t === "s" && m.from === hostId) inbox.push(m); // (it just took over: its picture is read on the next pass)
      }
    }
  }
  /** My question: the host opened one for my player (I attack, or I must dodge). */
  function guestQuiz(q) {
    const mineQ = b.quizzes[me];
    if (isObj(q) && Number.isInteger(q.id) && q.id > guest$.seen) {
      guest$.seen = q.id;
      if (b.cardLive) { // (one of my own cards, on my own screen: nothing is asked and nothing runs out)
        const role = q.role === "stone" ? "stone" : "attack";
        b.quizzes[me] = { id: q.id, move: q.move, role, card: true, open: 0 };
        guest$.events.push({ kind: "card-open", side: "me", player: me, move: q.move });
        return;
      }
      const question = b.ask ? b.ask(q.move, b) : null;
      if (question && Array.isArray(question.options) && question.options.length) {
        b.quizzes[me] = { id: q.id, move: q.move, role: q.role === "dodge" || q.role === "stone" ? q.role : "attack", q: question, timeLeft: QUIZ_S, total: QUIZ_S };
        guest$.events.push({ kind: "quiz", player: me, move: q.move, role: b.quizzes[me].role });
      } else send({ t: "ans", id: q.id, correct: false, fast: false }); // (no word to ask: as a wrong answer)
    } else if (!q && mineQ && mineQ.card) { // the host closed it (the creature fell, the raid ended)
      delete b.quizzes[me];
      guest$.events.push({ kind: "card-cancel", side: "me", player: me, move: mineQ.move });
    } else if (!q && mineQ && mineQ.q) { // the host settled it (out of time on its clock)
      delete b.quizzes[me];
      guest$.events.push({ kind: "answer", player: me, move: mineQ.move, correct: false, plain: true, timeout: true });
    }
  }
  /** Someone took over running the battle: a member, the host quiet for a while (or me, the old host, back late). */
  // Each handover raises the term; a claim from an older term (a host back after it was replaced) is ignored, and that
  // old host steps down when it hears the newer one.
  function takeClaim(m) {
    if (!isId(m.id) || m.id !== m.from || !memberIds.has(m.id) || m.id === hostId || !handover) return;
    if (!Number.isInteger(m.term) || m.term <= term) return;
    term = m.term;
    hostId = m.id;
    lastSnap = now();
    guest$.lastSeq = 0;
    guest$.seen = 0; // (the new host numbers its questions from the start: they were taken for old ones, and not asked)
    // the new host never heard my Auto / Manual aim switch (it is sent only when it changes): send it once more
    for (const k of ["aimMoment", "aimWait"]) if (k in guest$.sentIn && !(k in guest$.pendingIn)) guest$.pendingIn[k] = guest$.sentIn[k];
    hooks.host(m.id);
  }
  /** Who runs the battle if the host is gone: the first member in joining order still heard (me included). */
  function nextHost() {
    for (const o of order) if (o.id !== hostId && (o.id === me || now() - (heard.get(o.id) || 0) < HEARD_S)) return o.id;
    return null;
  }
  function guestWatch() {
    const quiet = now() - lastSnap;
    if (quiet > STALL_S && now() - stalledShown > 1.5) { stalledShown = now(); hooks.banner("stall"); }
    if (quiet <= HANDOVER_S) return;
    if (!handover || !online()) { lost(); return; }
    const next = nextHost();
    if (next !== me) return;          // (they will claim it; if they don't, I'm next once they go quiet too)
    if (!engine.takeOver) { lost(); return; }
    hostId = me;
    term++;
    for (const p of players) heard.set(p.id, now()); // everyone gets a fresh start with the new host
    engine.takeOver(b);
    for (let i = 0; i < 3; i++) send({ t: "host", id: me, term });
    hooks.host(me);
    snapshot();
  }
  function guestStep(dt) {
    guestIncoming();
    const events = guest$.events.splice(0);
    if (done || b.over) return events;
    guestWatch();
    if (amHost()) return events;     // (I took over: the next step runs the battle here)
    const q = b.quizzes[me];
    if (q && q.card) q.open += clamp(Number(dt) || 0, 0, 0.1);
    else if (q && q.q) {
      q.timeLeft = Math.max(0, q.timeLeft - clamp(Number(dt) || 0, 0, 0.1));
      if (q.timeLeft <= 0) events.push(...guestAnswer(null));
    }
    if (engine.glide) engine.glide(b, dt, me); // (creatures and shots move on between pictures)
    flushInput();
    if (now() - lastSent >= PING_S) send({ t: "ping" });
    return events;
  }
  function guestAnswer(choice) {
    const qz = b.quizzes[me];
    if (!qz || !qz.q) return [];
    delete b.quizzes[me];
    const picked = Number.isInteger(choice) && choice >= 0 ? choice : null;
    const correct = picked !== null && picked === qz.q.answer;
    const fast = correct && qz.total - qz.timeLeft <= FAST_S;
    const idk = choice === "idk" && qz.role === "attack"; // (prototype pve_focus: "I don't know"; the host keeps the chain)
    send({ t: "ans", id: qz.id, correct, fast, ...(idk ? { idk: true } : {}) });
    return [{ kind: "answer", player: me, move: qz.move, role: qz.role, uid: qz.q.uid, correct, fast, choice: picked, right: qz.q.answer, plain: true, ...(idk ? { idk: true } : {}) }];
  }
  /** (raid_cards) My open card marked, or put away: the host is told only that, never how it was marked or which word it was
   *  (sent as an ordinary "right, not fast" or "wrong"). */
  function guestCard(done) {
    const qz = b.quizzes[me];
    if (!qz || !qz.card) return [];
    delete b.quizzes[me];
    send({ t: "ans", id: qz.id, correct: done, fast: false });
    return [{ kind: done ? "card-answer" : "card-cancel", side: "me", player: me, move: qz.move }];
  }
  function guestInput(cmd = {}) {
    const p = guest$.pendingIn;
    const r = (v) => (v && typeof v === "object" ? { x: Math.round(v.x * 20) / 20, y: Math.round(v.y * 20) / 20 } : v == null ? null : v);
    const same = (a, c) => JSON.stringify(a) === JSON.stringify(c);
    for (const k of ["move", "goTo", "aim", "hold", "aimMoment", "aimWait"]) {
      if (!(k in cmd)) continue;
      const v = r(cmd[k]);
      if (same(v, k in p ? p[k] : guest$.sentIn[k] === undefined ? null : guest$.sentIn[k])) continue; // (only what changed is sent)
      p[k] = v;
    }
    if (typeof cmd.cover === "boolean") { p.cover = cmd.cover; flushInput(true); }
    if (cmd.attack) { p.attack = cmd.attack; if (cmd.heavy) p.heavy = true; flushInput(true); }
    if (cmd.fire === true) { p.fire = true; flushInput(true); } // (with the aim just set: they go together)
  }
  function flushInput(force = false) {
    const p = guest$.pendingIn;
    if (!Object.keys(p).length || done) return;
    if (!force && now() - guest$.inAt < 1 / INPUT_HZ) return;
    guest$.inAt = now();
    guest$.pendingIn = {};
    for (const k of ["move", "goTo", "aim", "hold", "aimMoment", "aimWait"]) if (k in p) guest$.sentIn[k] = p[k];
    send({ t: "in", ...p });
  }

  // ---------- what the battle screen calls ----------
  const screen = {
    step: (bb, dt) => (amHost() ? hostStep(dt) : guestStep(dt)),
    answer: (bb, choice) => (amHost() ? engine.answer(b, me, choice) || [] : guestAnswer(choice)),
    input: (bb, cmd) => (amHost() ? engine.input(b, cmd, me) : guestInput(cmd)),
    // (raid_cards; `ans` {remembered, ms}: a card marked too quickly is the screen's to turn down, livebattle.js CARD_FAST_MS)
    cardAnswer: (bb, ans) => (amHost() ? engine.cardAnswer(b, ans) || [] : guestCard(true)),
    cardCancel: () => (amHost() ? engine.cardCancel(b) || [] : guestCard(false)),
  };

  return {
    connect, start, engine: screen,
    get battle() { return b; },
    get host() { return hostId; },
    isHost: amHost,
    withCards,
    get snapHz() { return host$.hz; },
    get players() { return players ? players.map((p) => ({ id: p.id, username: p.username, out: removed.has(p.id) })) : []; },
    /** The screen's: banner(kind) "stall"; close(why) "lost"; host(id) someone else runs the battle now. */
    attach(h) { hooks = { ...hooks, ...h }; },
    /** Leaving on purpose: out of the battle for good (told to the others and to the server). */
    quit() {
      if (done) return Promise.resolve();
      done = true;
      clearInterval(timer);
      for (let i = 0; i < 3; i++) send({ t: "quit" });
      return report("quit");
    },
    /** The end card is up: tell the server how it went for me. */
    finish(won) {
      if (done) return Promise.resolve();
      done = true;
      clearInterval(timer);
      if (amHost()) snapshot();
      return report(won ? "won" : "lost");
    },
    stop() { done = true; clearInterval(timer); clearInterval(helloTimer); if (connected) connected.fail("stopped"); transport.close(); },
    get pending() { return inbox.length; },
  };
}
