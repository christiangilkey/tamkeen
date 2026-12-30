// Shared by the advresume tests: an area made as adventure-ui.js makes it, a player that does a bit of everything, and a
// way to compare two areas that knows nothing of how advresume.js saves them.
import * as AB from "../../web/js/game/advbattle.js";
import * as RS from "../../web/js/game/advresume.js";
import * as A from "../../web/js/game/adventure.js";
import * as AR from "../../web/js/game/advareas.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { AREA_SWITCHES } from "../../tools/game_sim/real-rules.mjs";

export const TEAM = fighters(null, wildTeam(rng(5), 3));
const SWITCHES = Object.keys(AREA_SWITCHES); // (the game's own list, so a new switch is tried here the day it is added)
export const OFF = { ...Object.fromEntries(SWITCHES.map((k) => [k, false])), v2: true, cardMode: true }; // (cards, not questions: as everyone plays)
export const ON = { ...OFF, ...Object.fromEntries(SWITCHES.map((k) => [k, true])) };
export const AREAS = AR.AREA_IDS;

/** An area made from the run it starts with (adventure-ui.js playArea does the same). */
export function make(start, how, { team = TEAM, sealed = null, roads = null, after = Math.random } = {}) {
  const seed = A.areaSeed(start), dice = RS.seededBuild(seed, after);
  const a = AB.newArea({ area: start.area, team, cards: 300, seed, level: start.level, run: JSON.parse(JSON.stringify(start)), sealed, roads, ...how, rand: dice.rand });
  dice.free();
  return { a, base: RS.remember(a) };
}
export const newStart = (area, seed, more = {}) => A.cleanRun({ ...A.newRun({ seed, first: area }), ...more });
/** Left and come back to: through JSON, as the game save goes. */
export function leaveAndBack(w, start, how, opts = {}) {
  const run = JSON.parse(JSON.stringify(RS.midRun(w.a, w.base, { start, how, sealed: opts.sealed || null, team: [1, 2, 3] })));
  const clean = A.cleanRun(run);
  const next = make(RS.startOf(clean), clean.mid.how, opts);
  RS.restore(next.a, next.base, clean.mid);
  return { ...next, run: clean };
}

/** The whole area as text, its links between objects included. `leave`: field names not to compare. */
export function dump(a, leave = []) {
  const no = new Set(["rand", "ground", "areaApi", "crewApi", "roadsFn", "hasKey", "events", "fired", "fallsAt", "glowAt", "hintRand", "ask", "sight", "ctl", "ai",
    "theirs", "fx", "quiz", "aiming", "path", "act", "air", "under", "thrown", "dash", "charging", "hold", "vx", "vy", "seal", "picking", "popUntil", "quietUntil", "jump", "routes", "hop", "hopWait", "hopBar", "h", "stats", "aimMoment", "aimCan", ...leave]);
  const ids = new Map(), out = [];
  const walk = (v, name) => {
    if (typeof v === "number") { out.push(`${name}=${Number.isFinite(v) ? Number(v.toFixed(3)) : v}`); return; }
    if (v === null || typeof v !== "object") { if (v !== undefined && typeof v !== "function") out.push(`${name}=${v}`); return; }
    if (!Array.isArray(v) && name !== "a" && Object.values(v).some((x) => typeof x === "function")) return; // (a cache with its own way to ask it: worked out again)
    if (ids.has(v)) { out.push(`${name}->${ids.get(v)}`); return; }
    ids.set(v, ids.size);
    if (ArrayBuffer.isView(v)) { out.push(`${name}=${Array.from(v).join()}`); return; }
    if (v instanceof Map || v instanceof Set) { out.push(`${name} ${v.constructor.name} ${v.size}`); let k = 0; for (const x of v) walk(x, `${name}.${k++}`); return; }
    if (Array.isArray(v)) { out.push(`${name} [${v.length}]`); v.forEach((x, i) => walk(x, `${name}.${i}`)); return; }
    for (const k of Object.keys(v).sort()) if (!no.has(k)) walk(v[k], `${name}.${k}`);
  };
  walk(a, "a");
  return out;
}
/** Where two dumps differ, a few lines of it. */
export function differ(p, q, most = 6) {
  const split = (x) => { const k = x.indexOf("="); return k < 0 ? [x, ""] : [x.slice(0, k), x.slice(k + 1)]; };
  const close = (list) => { const m = new Map(list.map(split)); return { has(x) { const [k, v] = split(x); if (!m.has(k)) return false; const w = m.get(k); return w === v || Math.abs(Number(w) - Number(v)) <= 0.02; } }; };
  const a = close(p), b = close(q);
  return [...p.filter((x) => !b.has(x)).map((x) => `was ${x}`).slice(0, most), ...q.filter((x) => !a.has(x)).map((x) => `now ${x}`).slice(0, most)];
}

/** A player that does a bit of everything: walks at foes and things, uses its moves, jumps, opens chests, answers cards,
 * wakes the Waystone. `rich`: letters to spare. `tough`: its health is topped up (to see more of an area). */
export function player(seed, { tough = false, rich = false } = {}) {
  const r = rng(seed);
  let clock = 1e6, next = 0;
  return function play(a, seconds, each = null) {
    for (let t = 0; t < seconds && !a.over; t += 1 / 30) {
      const m = a.inst.mine[a.inst.me];
      clock += 1000 / 30;
      if (rich) a.run.letters = Math.max(a.run.letters, 60);
      if (tough && !m.fainted) m.hp = Math.max(m.hp, m.max * 0.4);
      if (a.inst.quiz && a.inst.quiz.card) AB.cardAnswer(a, { remembered: r() < 0.7, ms: 2000 });
      else if (a.inst.aiming) AB.fire(a);
      if (a.seal && r() < 0.05) { AB.sealAnswer(a, { remembered: true }, (clock += 3000)); if (a.seal && (a.seal.got >= a.seal.need || r() < 0.04)) AB.closeSeal(a); }
      if (a.picking) { const c = a.things.find((x) => x.id === a.picking); if (r() < 0.1) AB.pickOffer(a, a.picking, c.choices[0]); }
      if (!a.seal && !a.picking && t >= next - 1e9 && r() < 0.03) {
        const near = AB.nearThing(a);
        if (near && near.kind === "secret") { if (!near.info) a.fired.push(...AB.pressSecret(a, near.key)); }
        else if (near && near.kind === "pick") AB.holdOffer(a, near.thing);
        else if (near && near.kind === "stall") { const g = near.wares.find((x) => !x.sold); if (g) AB.openWare(a, near.thing, g.id); }
        else if (near && near.can && near.kind !== "road" && near.kind !== "walkon" && !(near.kind === "waystone" && r() < 0.4)) AB.openSeal(a, near.thing);
        const goals = [...a.foes.filter((f) => !f.leave), ...a.things.filter((x) => !x.open)];
        const g = goals[Math.floor(r() * goals.length)];
        if (g && !a.seal) { if (r() < 0.25 && a.jump === null && !m.fainted) { const s = a.ground.safeSpotNear(a.map, g.x + 20, g.y + 12, { type: "grove", species: null }); if (s) { m.x = s.x; m.y = s.y; } } else AB.input(a, { goTo: { x: g.x, y: g.y } }); }
      }
      if (r() < 0.06) AB.input(a, { attack: m.moves[Math.floor(r() * m.moves.length)], heavy: r() < 0.3 });
      if (r() < 0.02) AB.input(a, { jump: true });
      if (r() < 0.005) AB.useRelic(a);
      const ev = AB.step(a, 1 / 30);
      if (each) each(a, ev);
    }
  };
}
export { AB, RS, A, AR, rng };
