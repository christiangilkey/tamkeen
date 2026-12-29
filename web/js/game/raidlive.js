// A live raid on the battle screen (prototype "raid_live"): the link the screen is given as `setup.net`, as a ranked
// battle gives it rankedlive.js's. It puts partylive.js (the devices) and crowdbattle.js (the raid) together, and hands
// the screen something shaped like an ordinary battle: its own player's battle against the boss, with the real boss,
// the other players and the danger zones in view(), and only the events that are this player's or the boss's.
// No page code here (the tests drive it with stand-ins).

import * as CB from "./crowdbattle.js";
import { partyLink } from "./partylive.js";
import { REJOIN_S } from "./raid.js";
import { generateMap } from "./battlemap.js";
import { FOCUS_S, cancelWait } from "./livebattle.js";
import { GROUP_TUNE } from "./battleform.js";

/** The arena for a raid: a larger map (battlemap's default size), the same on every device from the server's seed. */
export const raidMap = (seed) => generateMap(seed >>> 0);

/**
 *   raid      the raid as raidsync.readRaid gives it (members in joining order, the opener runs the battle, seed, boss)
 *   me        my user id; team, cards, v2: as for a ranked battle
 *   transport partylive.realtimeLink(client, raid.raid), or a stand-in
 *   report(said)  raidsync.report(raid, said); won(result): called once if the raid was won (the week's reward)
 */
export function raidNet({ raid, me, team, cards = 0, v2 = false, lang = null, transport, report = async () => null, now, rand, makeMap = raidMap, online, variants = false, look = null, focus = false, elements = false, fair = false, ownCards = false }) {
  const link = partyLink({
    ownCards, cardOpts: { cardLive: true, ...GROUP_TUNE }, // (prototype raid_cards: the players' own flashcards, when every app in the raid has it)
    me, host: raid.opener, members: raid.members.map((m) => ({ id: m.id, username: m.username })), kind: "raid", seed: raid.seed,
    team, cards, v2, transport, engine: CB, makeMap, battleOpts: { boss: raid.boss, lang, variants, look, focus, elements, fair }, // (focus: prototype pve_focus, the host's decides who the boss turns to)
    // (fair: whoever hosts sets the warnings' length, raid_fair)
    // (variants: the host's raid_variants decides; the guests take its mood from its picture. look: the version everyone
    // was shown before the battle, raid.js raidVersion)
    rejoinS: REJOIN_S, report, // (lang: whoever hosts writes The Lost Word in their own script)
    ...(now ? { now } : {}), ...(rand ? { rand } : {}), ...(online ? { online } : {}),
  });
  let crowd = null, face = null;
  const mine = () => crowd && (crowd.byId.get(me) || crowd.players[0]);
  /** Only what this screen should show: my own battle's events, the boss's, and the end. */
  const forMe = (events) => (events || []).filter((e) => !e.player || e.player === me || e.player === "boss" || ["left", "back", "down", "stone-lit", "copy-fake"].includes(e.kind))
    .map((e) => (e.player === "boss" && e.kind === "end" ? { ...e, side: undefined } : e));

  let covered = false; // (a window lies over my fight: safewindow.js)
  function facade() {
    const p = mine();
    const inst = p.inst;
    return {
      raid: true, mode: "raid", hints: 0,
      get aiming() { return inst.aiming; },
      get quiz() {
        if (p.dodge) return Object.assign(p.dodge, { side: "foe", dodge: true });
        if (p.stone) return Object.assign(p.stone, { side: "me", stone: true, move: "word_stone" });
        const q = crowd.quizzes[me];
        if (q && q.card && !link.isHost()) return Object.assign(q, { side: "me", stone: q.role === "stone" });
        if (q && q.q) return Object.assign(q, { side: q.role === "dodge" ? "foe" : "me", dodge: q.role === "dodge", stone: q.role === "stone" });
        return inst.quiz && (inst.quiz.card || (inst.quiz.q && !inst.quiz.q.far)) ? inst.quiz : null;
      },
      get over() { return crowd.over; },
      get won() { return crowd.won; },
      get mine() { return inst.mine; },
      get theirs() { return inst.theirs; },
      get sight() { return inst.sight; },
      get quizS() { return inst.quizS; },
      get width() { return crowd.width; },
      get height() { return crowd.height; },
      get map() { return crowd.map; },
      get v2() { return inst.v2; },
      get answers() { const r = CB.result(crowd, me); return { right: r.right || 0, wrong: r.wrong || 0, fast: 0, ...(crowd.cardLive ? { cards: r.cards || 0 } : {}) }; },
      get focus() { return !!crowd.focus; },
    };
  }

  return {
    raid: true,
    /** Whether this raid is fought with everybody's own flashcards (known once the players have met: `connect`). */
    get ownCards() { return link.withCards(); },
    connect: () => link.connect(),
    get guest() { return !link.isHost(); },
    get battle() { return crowd; },
    start({ ask = null } = {}) {
      crowd = link.start({ ask });
      face = facade();
      return face;
    },
    engine: {
      step: (bb, dt) => forMe(link.engine.step(crowd, dt)),
      answer: (bb, choice) => forMe(link.engine.answer(crowd, choice)),
      cardAnswer: (bb, ans) => forMe(link.engine.cardAnswer(crowd, ans)),
      cardCancel: () => forMe(link.engine.cardCancel(crowd)),
      cancelWait: () => { if (link.isHost()) cancelWait(mine().inst); }, // (a guest's: the host waits for it, crowdbattle.js remoteAnswer)
      input: (bb, cmd) => {
        if (cmd && typeof cmd.cover === "boolean") covered = cmd.cover;
        if (!link.isHost() && cmd && "aim" in cmd) CB.input(crowd, { aim: cmd.aim }, me); // (my own aim, drawn here at once)
        return link.engine.input(crowd, cmd);
      },
      fire: () => { link.engine.input(crowd, { fire: true }); return []; }, // (it goes off on the host, at my aim)
    },
    view: () => {
      const v = CB.view(crowd, me);
      const q = crowd.focus && !link.isHost() && crowd.quizzes && crowd.quizzes[me]; // (a guest: its card is in the host's list; the shield drawn from its clock)
      if (q && q.q && q.role === "attack") v.focus = Math.max(0, FOCUS_S - (q.total - q.timeLeft));
      if (crowd.cardLive) v.focus = CB.cardShield(crowd, me, link.isHost() ? null : q);
      if (covered) v.focus = link.isHost() ? CB.cardShield(crowd, me, null) : crowd.byId.get(me).shieldLeft || 0; // (a window is open: what is left of its shield)
      return v;
    },
    result: () => CB.result(crowd, me),
    players: () => link.players,
    attach: (h) => link.attach(h),
    quit: () => link.quit(),
    finish: (won) => link.finish(won),
    stop: () => link.stop(),
  };
}

/**
 * A practice raid on this device only: the player and `allies` computer-played creatures against the week's boss (the
 * owner can try a raid without gathering anyone). No server and no network; the same screen, the same rules. Nothing
 * is reported, and it never gives the week's reward (only battle XP for right answers, as any battle).
 */
export function practiceNet({ boss, team, cards = 0, v2 = false, lang = null, allies = [], makeMap = raidMap, seed = (Math.random() * 2 ** 32) >>> 0, variants = false, look = null, focus = false, elements = false, fair = false, cardMode = false, tune = {} }) {
  const me = "me";
  let crowd = null;
  const forMe = (events) => (events || []).filter((e) => !e.player || e.player === me || e.player === "boss" || ["left", "back", "down", "stone-lit", "copy-fake"].includes(e.kind));
  return {
    raid: true, practice: true, guest: false, ownCards: !!cardMode, // (ownCards: prototype battle_same, the player's own flashcards: crowdbattle.js cardMode)
    connect: async () => ({ players: [] }),
    get battle() { return crowd; },
    start({ ask = null } = {}) {
      crowd = CB.newCrowdBattle({ players: [{ id: me, username: "", team, cards, v2 }, ...allies.map((a, i) => ({ id: `ally${i}`, username: a.username, team: a.team, cards: a.cards || cards, auto: true }))],
        map: makeMap(seed), seed, boss, me, ask, v2, lang, variants, look, focus, elements, fair, cardMode, ...tune, autoAnswer: { right: 0.75, delay: 2.2 } });
      const p = crowd.byId.get(me), inst = p.inst;
      return {
        raid: true, mode: "raid", hints: 0, get aiming() { return inst.aiming; },
        get quiz() { if (p.dodge) return Object.assign(p.dodge, { side: "foe", dodge: true }); if (p.stone) return Object.assign(p.stone, { side: "me", stone: true, move: "word_stone" }); return inst.quiz; },
        get over() { return crowd.over; }, get won() { return crowd.won; }, get mine() { return inst.mine; }, get theirs() { return inst.theirs; },
        get sight() { return inst.sight; }, get quizS() { return inst.quizS; }, get width() { return crowd.width; }, get height() { return crowd.height; },
        get map() { return crowd.map; }, get v2() { return inst.v2; }, get focus() { return !!crowd.focus; },
        get answers() { const r = CB.result(crowd, me); return { right: r.right || 0, wrong: r.wrong || 0, fast: 0, ...(cardMode ? { cards: r.cards || 0 } : {}) }; },
      };
    },
    engine: {
      cardAnswer: (bb, ans) => forMe(CB.cardAnswer(crowd, ans)),
      cardCancel: () => forMe(CB.cardCancel(crowd)),
      cancelWait: () => cancelWait(crowd.byId.get(me).inst),
      step: (bb, dt) => forMe(CB.step(crowd, dt)),
      answer: (bb, choice) => forMe(CB.answer(crowd, me, choice)),
      input: (bb, cmd) => CB.input(crowd, cmd, me),
      fire: () => { CB.input(crowd, { fire: true }, me); return []; },
    },
    view: () => CB.view(crowd, me),
    result: () => ({ ...CB.result(crowd, me), practice: true }),
    players: () => crowd ? crowd.players.map((p) => ({ id: p.id, username: p.username, out: p.out })) : [],
    attach: () => {}, quit: async () => {}, finish: async () => {}, stop: () => {},
  };
}
