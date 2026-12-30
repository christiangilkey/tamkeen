// When a run in the middle of an area is saved, and where (prototype "adv_resume"). No screen code: adventure-ui.js hands
// over the game and what to say (advresume-ui.js keeper). How an area is written down and put back: advresume.js.
//
// Two copies, for two reasons. The game save (`advRun`) travels to the player's other devices, but writing it sends the
// whole game off to be stored and synced, so it is written at the moments that count: leaving, the app put away, a chest
// opened, the Waystone woken, a guardian beaten, a creature fainted. In between, every EVERY_S seconds and with every card
// answered, a copy of the run alone goes into this device's own storage (localStorage: at once, even as the page is
// closed). Carry on takes the later of the two, and the device's copy only counts for the very run and area the game save
// says is under way: once a run is over there, no copy brings it back.
//
// IN A BOSS FIGHT (the owner, 2026-12-29: "it should open up at the boss. Like at the beginning of the boss"). What is saved
// during a fight is the run as the fight began (AB.fightOn), whenever one leaves: coming back, the boss is whole, and the
// team's health, the letters and the items are what they were then, so leaving is neither a rest nor a loss. The cards
// answered since count for their words as ever (their reviews are saved one by one), and what the area owes for them comes
// along (`mid.fight.kept`). An area that can't be made the same again (an app update changed its map, another team, a run
// begun on a made-up map) is made afresh and taken straight to that boss (AB.toBoss), never to the area's start.

import { GRAND } from "./bossplace-grand.js";
import * as A from "./adventure.js";
import * as AB from "./advbattle.js";
import * as RS from "./advresume.js";
import { stageOf } from "./genome.js";

const KEY = "tamkeenAdvRun";

// ---------- this device's own copy ----------
const readHere = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && typeof v === "object" ? v : null; } catch { return null; } };
const writeHere = (run) => { try { localStorage.setItem(KEY, JSON.stringify(run)); return true; } catch { return false; } };
/** The area is behind the run: no copy of it is needed. */
export const forgetHere = () => { try { localStorage.removeItem(KEY); } catch { /* no storage here */ } };
/** The run is over (fainted, or ended by the player): said here at once, since the game save is stored a second later, and
 * an app closed in that second would find its last automatic save again. */
export const endHere = (run, game) => { writeHere({ v: 1, over: true, seed: run.seed, at: after(game) }); };
/** Now, in seconds, but never before what the game save's run already says: another device's clock may run ahead, and the
 * later one wins (merge.js), so a run ended here by a slower clock would come back. */
export const after = (game) => Math.max(Date.now() / 1000, (Number(game && game.advRun && game.advRun.at) || 0) + 0.001);

/** The run to carry on: the game save's, or this device's later copy of the same run in the same area. */
export function runToGoOn(game) {
  const saved = A.cleanRun(game && game.advRun);
  if (!saved || saved.stage !== "area") return saved;
  const raw = readHere();
  if (raw && raw.over && raw.seed === saved.seed && Number(raw.at) >= saved.at) return null; // (over, and the game save not yet told)
  const here = raw && !raw.over ? A.cleanRun(raw) : null;
  return here && here.mid && here.seed === saved.seed && here.cleared === saved.cleared && here.area === saved.area && here.stage === "area" && here.at > saved.at ? here : saved;
}

/** The team the area was left with, as places in the roster, in its order; null when one of them isn't there any more. */
export function teamLeft(game, mid) {
  const seeds = mid && Array.isArray(mid.team) ? mid.team : [];
  const at = seeds.map((s) => game.roster.findIndex((g) => g && g.seed === s && stageOf(g.growth || 0).id !== "egg"));
  return at.length && at.every((i) => i >= 0) ? at : null;
}

// ---------- keeping a run while it is played ----------
/** Moments worth writing the whole game save for (engine events, advbattle.js), and those worth this device's copy. */
const BIG = new Set(["satchel", "item", "relic", "guardian-item", "capsule", "shop-sold", "waystone", "faint", "sealed-open", "roads", "sealed-door", "key", "crew-joined", "secret"]);
const SMALL = new Set(["card", "lit", "offer"]);

/**
 * Keeps one area of a run saved. adventure-ui.js calls: make() in place of AB.newArea (the area put back as it was left, or
 * begun), heard() with what happens, tick() every step, stop() as the screen goes away.
 *   run     the run (changed in place to how it stood as the area began: what the area is made from)
 *   team    the creatures' seeds, in order
 *   game, saveGame, version  the game save now, the way to store it, and this app's version
 *   again   called when the area couldn't be put back (say so): with "boss" when it was made afresh at its boss, "won" when he was beaten already, null at its start; gone: called once when the run turns out to have gone on (or ended) on another device or in another tab
 */
export function keeper({ run, team = [], game, saveGame, version = () => "", gone = () => {}, again = () => {} }) {
  let a = null, base = null, start = null, how = [], sealed = null, dice = null, back = null, mine = 0, wrote = 0, last = 0, live = false, soon = null, asking = null;
  const owned = A.cleanRun(run) || { ...run }; // (everything the player owns now: what an area that can't come back starts again with)
  delete owned.mid;
  let fight = null, lost = null; // (fight: the run as the fight that is on began; lost: the saved area that couldn't be put back)
  const become = (r) => { for (const k of Object.keys(run)) delete run[k]; Object.assign(run, r); };
  /** What AB.newArea gets: for a saved area, the switches and the run it was made with, not today's. */
  function opts(o) {
    back = run.mid || null;
    start = (back && RS.startOf(run)) || A.cleanRun(owned) || owned;
    become(start);
    const flags = Object.keys(o).filter((k) => typeof o[k] === "boolean");
    how = back && Array.isArray(back.how) ? back.how : flags.filter((k) => o[k]);
    sealed = back ? back.sealed || null : o.sealed;
    dice = RS.seededBuild(o.seed);
    return { ...o, ...Object.fromEntries(flags.map((k) => [k, how.includes(k)])), run: JSON.parse(JSON.stringify(start)), sealed, rand: dice.rand };
  }
  /** The area is made: what was saved goes back onto it. False: it didn't fit, and the area is to be made again, from its
   * start, with all the player owns. */
  function begun(area) {
    a = area;
    dice.free();
    base = RS.remember(a);
    let met = null;
    if (lost) met = lost.phase === "cleared" ? (AB.alreadyWon(a), "won") : lost.phase === "guardian" || lost.fight ? (AB.toBoss(a, { hp: Array.isArray(lost.hp) ? lost.hp : [], quiet: RS.QUIET_S, door: !!lost.door, mini: (lost.fight && lost.fight.mini) || null }) ? "boss" : null) : null;
    if (back) {
      const mid = back;
      try {
        if (JSON.stringify(mid.team) !== JSON.stringify(team)) throw new Error("another team");
        RS.restore(a, base, mid);
        if (mid.fight) {
          AB.fightAgain(a);
          const k = mid.fight.kept || {};
          if (k.w > 0) a.wellKnown = k.w;
          if (k.a && a.inst.answers) for (const [id, n] of Object.entries(k.a)) if (typeof a.inst.answers[id] === "number" && Number.isFinite(n)) a.inst.answers[id] = n;
        }
      } catch (err) {
        console.warn("Adventure: the saved area could not be put back:", err && err.message);
        become(owned);
        a = null;
        lost = mid;
        if (RS.fromLater(mid, version())) asking = { format: Number(mid.f) > RS.FORMAT };
        return false;
      }
    }
    where = met;
    if (!asking) { begin(); if (lost) again(met); }
    return true;
  }
  let where = null;
  /** The run as it stands, or, while a fight is on, as that fight began. */
  function runNow() {
    const on = AB.fightOn(a), whole = () => { const r = RS.midRun(a, base, { start, how, sealed, team, app: version() }); if (r.mid && a.grand && a.place && GRAND[a.place.boss] && a.place.row.enter !== GRAND[a.place.boss].enter) r.mid.plain = true; return r; }; // (`plain`: no room here for the great way in, so its words are the old one's)
    if (!on) { fight = null; const r = whole(); if (r.mid && a.place && a.phase === "guardian" && !a.place.crossed) r.mid.door = a.place.boss; return r; }
    if (!fight || fight.foe !== on.foe) { const r = whole(); if (!r.mid) return r; r.mid.fight = on.mini ? { mini: on.mini } : { boss: on.boss }; fight = { foe: on.foe, mini: !!on.mini, text: JSON.stringify(r) }; }
    const r = JSON.parse(fight.text), n = a.inst.answers || {};
    r.at = Math.max(Date.now() / 1000, r.at);
    r.mid.fight.kept = { w: a.wellKnown || 0, a: Object.fromEntries(Object.entries(n).filter(([, v]) => typeof v === "number")) };
    return r;
  }
  function begin() {
    live = true;
    wrote = Number((game().advRun || {}).at) || 0;
    mine = Math.max(Number(run.at) || 0, wrote); // (the first save here is later than both copies)
    if (typeof window !== "undefined") { window.addEventListener("visibilitychange", away, true); window.addEventListener("pagehide", away, true); }
    K.save();
  }
  const K = {
    /** Whether this area was put back as it was left (not begun). */
    get back() { return !!back; },
    make(o) {
      let area = AB.newArea(opts(o));
      if (!begun(area)) { area = AB.newArea(opts(o)); begun(area); }
      return area;
    },
    /** The run was saved by a later app and can't be put back by this one: nothing is written until the player has chosen
     * (settle(true): its area starts again; settle(false): left as it is). { format }: this app can't read it at all. */
    get asking() { return asking; },
    settle(anew) { asking = null; if (anew) { begin(); again(where); } },
    /** The run as it stands now, for the save; null when there is nothing to keep (the area is over, or not begun). */
    now() { return live && a && !a.over ? runNow() : null; },
    /** Whether the game save holds another run than the one this screen last put there: it went on, or ended, elsewhere.
     * (Not "a later one": this device's own copies are later still, and would hide it.) */
    stale() { const s = game().advRun; return !!(live && s && Math.abs((Number(s.at) || 0) - wrote) > 0.0005); },
    /** It did: this screen writes nothing more and closes. */
    leaveIt() { K.drop(); gone(); },
    /** `here`: only this device's own copy. */
    save({ here = false } = {}) {
      if (!live || !a || a.over) return false;
      last = performance.now();
      soon = null;
      if (K.stale()) { K.leaveIt(); return false; }
      const r = K.now();
      r.at = Math.max(r.at, mine + 0.001);
      mine = r.at;
      const kept = writeHere(r);
      if (!here || !kept) { wrote = r.at; game().advRun = r; saveGame(); }
      return true;
    },
    heard(events) {
      for (const e of events || []) {
        if (fight && fight.mini && e.kind !== "faint" && BIG.has(e.kind)) fight = null; // (something won while a mini boss is after one: never lost by leaving)
        if (BIG.has(e.kind) || (e.kind === "foe-down" && e.guardian)) soon = "game";
        else if (SMALL.has(e.kind)) soon ||= "here";
      }
    },
    tick() {
      if (!live) return;
      if (a && !a.over && (AB.fightOn(a) || {}).foe !== (fight || {}).foe) runNow(); // (a fight begins: this is the moment to come back to)
      if (soon) K.save({ here: soon === "here" });
      else if (performance.now() - last >= RS.EVERY_S * 1000) K.save({ here: true });
    },
    /** The area is over, or the run was ended: nothing more is written, and this device's copy goes. */
    drop() { if (live) unhook(); live = false; },
    /** The screen goes away: kept as it stands, unless it has ended. */
    stop() { const ok = K.save(); K.drop(); return ok; },
  };
  const away = (e) => { if (e.type === "pagehide" || document.hidden) K.save(); };
  const unhook = () => { if (typeof window !== "undefined") { window.removeEventListener("visibilitychange", away, true); window.removeEventListener("pagehide", away, true); } };
  return K;
}
