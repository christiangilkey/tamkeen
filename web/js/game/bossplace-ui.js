// The words, presses, light and saving of a boss's own place (bossplaces.js, prototype adv_boss_places). adventure-ui.js calls it.
import { pads } from "./pads.js";
import { calm } from "./daylight-ui.js";
import { t } from "../i18n.js";
import { KINDS as MUFFLES } from "./advcrew.js";
import { carried } from "./bossplace-looks.js";
import { grabEye } from "./bossplace-grab.js";
import { eye as stairEye, fallEye, HALL_LOOK, hallEye } from "./bossplace-stair.js";
import { EXITS } from "./bossplace-exits.js";
import { eye as seaEye } from "./bossplace-tide.js";
import { eye as breachEye } from "./bossplace-breach.js";
import { ARCH } from "./bossplace-ways.js";
import { ENTER, SLIDE, STEPS, rowIn, skip, calm as onRoad } from "./bossplaces.js";

/** One of his way in's own lines (PLACES way), or null: said as at a Waystone. */
export const word = (a, key, ...args) => { const w = a.place && a.place.row.way; return w ? (args.length === 1 && args[0] === 1 && w[`${key}1`] ? t(w[`${key}1`]) : t(w[key], ...args)) : null; }; // (the last card: said as one)
/** The button at the way out and at the fire. */
export const buttonText = (a, near) => (near.kind === "enter" ? word(a, "go") : near.kind === "climb" ? t((a.place.stair && a.place.row.out.climb) || a.place.row.out.button) : near.kind === "rest" ? t("Rest by the fire") : null);
/** Whether what is said now goes low, over the buttons: he stands so far above the player that the line would lie on his head. */
export const sayLow = (a, e) => !!a.place && (a.place.row.enter === "crater" || a.place.row.enter === "volcano") && e.y < a.inst.mine[a.inst.me].y - 40;
/** What is said: {text, ms, sound} or null. `foot`: at the picture's foot, clear of the word being written above him. */
export function lineOf(a, e) {
  const r = a.place && a.place.row, muffle = (id) => (MUFFLES[id] ? MUFFLES[id].name : "");
  if (!r) return null;
  switch (e.kind) {
    case "place-tell": return { text: t(e.chests ? r.way.tellChests : r.way.tell) + (e.who && muffle(e.who) ? ` ${t("{0} is still waiting for help up here.", muffle(e.who))}` : ""), ms: e.who ? 5600 : 4200, sound: "tick", low: e.low }; // (`low`: down over the buttons, where it covers neither the player nor the way in above them)
    case "place-murmur": return { text: "", sound: "babble" }; // (three times, one running into the other)
    case "place-brought": return muffle(e.who) ? { text: t("{0} came along, and waits by the fire on the road.", muffle(e.who)), ms: 3600, sound: "lucky" } : null;
    case "place-rub": return { text: t("It has rubbed out more of the room."), ms: 2400, foot: true, sound: "tick" };
    case "place-sea": return { text: t("The sea is taking the edge of the sand back."), ms: 2400, sound: "tick" };
    case "place-open": return { text: r.enter === "fall" ? t(r.way.woke) : r.enter === "ebb" ? t("The sea is pulling back.") : t(r.way.open), ms: 1700, sound: { ebb: "break_stone", stair: "tick", gate: "break_wood", voice: "babble", cart: "tick", shelf: "break_wood", follow: "break_stone", icefall: "break_stone", ride: "lucky", upsteps: "lucky" }[r.enter] || "break_stone" };
    case "place-cracks": return { text: t("The floor is cracking under you!"), ms: 1600, sound: "tick" };
    case "place-breach": return { text: "", sound: "break_stone" }; // (the stone figure goes through the wall)
    case "place-toll": return { text: "", sound: "tide_bell" }; // (prototype tide_walk)
    case "place-shuts": return { text: t("The sea is closing behind you!"), ms: 2000, sound: "cove_wave" };
    case "place-ready": if (a.place.walks) return { text: t("The sea has opened a way."), ms: 3600, sound: "" };
      if (a.place.breach) return { text: t("Follow him through the wall."), ms: 3600, sound: "" };
      if (a.walkIn) return { text: "", sound: e.again ? "" : r.enter === "fall" ? "break_stone" : "tick" }; // (prototype walk_in_ways: its light says it)
      return { text: t(r.way.ready), ms: 3600, sound: e.again ? "" : r.enter === "fall" ? "break_stone" : "tick" }; // (it waits: bossplaces.js STEPS)
    case "place-enter": return { text: a.place.seen ? t("Press anything to skip.") : STEPS[r.enter] && (r.enter === "fall" || r.enter === "ebb" || r.enter === "crater") || !r.way.woke ? "" : t(r.way.woke), ms: 1300, sound: r.enter === "fall" || r.enter === "ebb" || r.enter === "crater" ? "tick" : { lamp: "lucky", fog: "tick", archway: "tick", keep: "break_wood", volcano: "tick", willow: "babble", sunken: "tick", ebb: "break_stone", stair: "tick", gate: "break_wood", voice: "babble", cart: "break_wood", shelf: "tick", follow: "tick", icefall: "tick", ride: "break_wood", upsteps: "tick" }[r.enter] || "break_stone" };
    case "place-land": return { text: "", sound: { fall: "break_crystal", gate: "break_stone", ebb: "cove_wave", cart: "break_wood" }[r.enter] || "tick" };
    case "place-won": if (a.place.stair) return { text: "", sound: "lucky" }; // (prototype ice_stairs: a quiet moment, then the roof)
      return { text: t(r.out.say), ms: 4200, sound: r.enter === "fall" ? "break_crystal" : "lucky" };
    case "place-road": return { text: t(e.count > 1 ? r.road.say : r.road.sayOne), ms: 2800, sound: "lucky" };
    case "place-cool": return { text: "", sound: "roar" }; // (prototype lava_stairs: his fire goes out of the ground)
    case "place-roof": return { text: "", sound: EXITS[r.out.exit].sounds.roof };
    case "place-thud": return { text: "", sound: EXITS[r.out.exit].sounds[e.last ? "last" : "thud"] };
    case "place-glint": return { text: "", sound: "lucky" };
    case "place-stairs": return { text: t(r.out.stair), ms: 4600, sound: "" };
    case "place-left": return { text: e.muffle ? t("{0} is still waiting for help here.", muffle(e.muffle)) : e.what === "chest" ? t("There is still a chest here.") : e.what === "item" ? t("There is still something lying here.") : t("There are still letters lying here."), ms: 3000, sound: "tick" };
    case "place-rest": return { text: t("Rested. Everyone feels better."), ms: 2000, sound: "lucky" };
    default: return null;
  }
}

/** What may be said while his entrance plays and as the fight begins; every other line waits (Chris's clip, 2026-12-29: a satchel's
 * line lay over the sea opening, a Muffle's over the leviathan rising). `hush(a)`: asked at each line; true: hold it. */
const OWN = /^(place-(?!brought|left|tell)|guardian$|say$)/;
export function hush(a, kind) {
  const p = a.place; if (!p) return false;
  const plays = p.state === "enter" || p.state === "open" && !p.ready || p.state === "climb";
  if (plays) p.quietTo = a.inst.time + (p.state === "open" ? 3.4 : 5);
  return a.inst.time < (p.quietTo || 0) && !OWN.test(kind || "");
}

/** Any press (a finger, a key, a controller's button) skips an entrance seen before. `tick(v)`: called at every picture. */
export function skipper(a) {
  let on = false, was = true; // (`was`: a button already down as it begins is not a press)
  const go = () => { skip(a); }, off = () => { if (!on) return; on = false; removeEventListener("pointerdown", go, true); removeEventListener("keydown", key, true); };
  const key = (e) => { if (!e.repeat) go(); };
  const pad = () => { try { for (const p of pads()) if (p && p.buttons.some((b) => b.pressed)) return true; } catch { /* no controllers here */ } return false; };
  return {
    tick() {
      const rises = !!a.place && !!a.place.stair && a.place.stair.st === "rises" && a.place.stair.t >= 1, want = rises || !!a.place && (a.place.state === "enter" || (a.place.state === "open" && !a.place.ready)) && (a.place.seen || ((a.place.walks || a.place.breach) && a.place.state === "open"));
      if (!want) { off(); was = true; return; }
      if (!on) { on = true; addEventListener("pointerdown", go, true); addEventListener("keydown", key, true); }
      const down = pad();
      if (down && !was) go();
      was = down;
    },
    off,
  };
}

const still = calm; // (asked many times a frame: daylight-ui.js keeps the answer)
/** The light of his place: `net` as adventureNet made it. The cave keeps the level's own light; out on the road it is
 * evening, in the open. And the creature comes down from above as it lands. `look`: the look the area wears; `sky(map, look)`:
 * advlight.js lookSky. */
export function lightPlace(net, { area, look, sky }) {
  if (!look || !rowIn(area)) return net; // (no other area's light goes through here)
  const was = { sky: net.sky, look: net.look, view: net.view }, outside = () => { const a = net.battle, p = a && a.place; return !!p && (onRoad(a) || (p.state === "climb" && p.down)); };
  const worn = (was.look && was.look()) || look;
  net.look = () => ({ ...worn, get light() { return outside() ? "dusk" : worn.light; } }); // (the screen asks once and keeps it; without the lighting it tints by this)
  net.sky = () => {
    const a = net.battle, p = a && a.place;
    if (outside()) return { indoor: false, hour: p.row.road.hour, rain: false };
    if (p && p.crossed && p.row.arena.hour != null) return { indoor: false, hour: p.row.arena.hour, rain: false }; // (another hour in there than outside)
    if (p && p.crossed && p.row.arena.light) { const s = sky(a.map, look, { inside: true }); return s && p.row.arena.ambient ? { ...s, ambient: p.row.arena.ambient } : s; } // (under a roof: neither the hour nor the rain comes in)
    return (was.sky && was.sky()) || (a && look ? sky(a.map, look) : null);
  };
  net.view = () => {
    const v = was.view(), p = v && v.adv && v.adv.place;
    if (p && (p.state === "enter" || p.state === "climb")) Object.assign(v.adv, { shield: false, pop: 0, shell: 0, focus: 0 }); // (the shield's ring hid the creature it stands round: none while a scene plays)
    if (p && p.grab != null && !p.down) p.eye = grabEye(p, v.me); // (the view holds still on the whole scene, not on the creature in his hand)
    if (p && v.me && p.state === "enter" && p.hop && !p.down && p.t < ENTER.fall && !still() && Math.hypot(p.hop.x - p.mouth.x, p.hop.y - p.mouth.y) >= 8) v.me = { ...v.me, air: { t: Math.max(0, Math.min(1, (p.t - STEPS.fall.go) / (ENTER.fall - STEPS.fall.go))), rise: 0.5, h: 22 } }; // (it hops over the hole, then drops)
    if (p && p.hall && p.down && v.me && p.state === "enter" && p.t > ENTER.end) p.eye = hallEye(p.hall, v.me, (p.t - ENTER.end) / HALL_LOOK); // (prototypes geode_hall, lamp_hall: the wall is seen once, shut, before the fight)
    if (p && p.falls && v.me && p.state === "won") p.eye = fallEye(p.falls, v.me);
    if (p && p.stair && v.me && p.state === "won") p.eye = stairEye(p.stair, v.me); // (prototype ice_stairs: the picture goes up with the steps)
    if (p && p.walk && v.me && p.state === "open" && !p.walk.still && !still()) { const at = seaEye(p.walk.line, p.walk.sea, p.walk.t, v.me); if (at) p.eye = at; } // (prototype tide_walk: out to sea with the water, and back)
    if (p && p.breach && v.me && p.open && !p.ready && !still()) { const at = breachEye(p.breach, p.guide.from, p.o, v.me); if (at) p.eye = at; } // (prototype walk_in_ways: along with the stone figure, through the wall, and back)
    if (p && p.mid && !p.down && v.me && p.state === "climb") v.me = { ...v.me, moving: p.t < 0.75, speed: 70 };
    const to = p && v.me ? carried(p, v.me) : null;
    if (to) v.me = { ...v.me, ...to };
    if (p && p.march && p.march.k > 0) v.adv.things = [...v.adv.things, { id: -9, kind: "way_front", x: p.way.x + ARCH.dx, y: p.way.y, sortY: p.way.y + 1 }]; // (in the opening: the arch is before it)
    if (p && v.me && p.state === "enter" && p.run && !p.down && p.t > SLIDE.from) v.me = { ...v.me, moving: true, speed: 90 }; // (it runs down to the seabed)
    if (p && p.state === "enter" && (p.enter === "fall" || p.enter === "lamp") && p.down && p.t < ENTER.land && v.me && !still()) {
      v.me = { ...v.me, air: { t: 0.5 + (0.5 * (p.t - ENTER.drop)) / (ENTER.land - ENTER.drop), rise: 0.5, h: 90 } };
    }
    if (p && p.state === "enter" && p.down && (p.enter === "ebb" || p.enter === "icefall" || (!p.hailed && ["gate", "keep", "voice", "willow", "cart"].includes(p.enter)))) v.adv.foes = v.adv.foes.filter((f) => f.id !== net.battle.guardian || (f.show && p.enter !== "ebb" && p.enter !== "icefall")).map((f) => (f.id === net.battle.guardian ? { ...f, unnamed: true } : f)); // (it is still in the sea; and in their older fights Static, the Si'lat and the Blank Page have no picture of coming: there when the name is called)
    if (p && (p.enter === "gate" || p.enter === "keep") && p.state === "enter" && still()) for (const f of v.adv.foes) if (f.show && f.show.junk) f.show = { ...f.show, lying: [], on: ["door", "barrel", "shield", "horn"].map((id) => ({ id, k: 1, at: 0 })) }; // (less motion: he stands there built)
    if (p && p.state === "enter" && p.down) for (const f of v.adv.foes) if (f.id === net.battle.guardian) f.rise = Math.max(0, Math.min(1, (p.t - ENTER.land) / (ENTER.end - ENTER.land))); // (a hill that gets up: for a boss with a picture of it)
    if (p && v.foe && (p.state === "enter" || p.state === "won" || p.state === "climb" || p.state === "road")) v.foe = { ...v.foe, fainted: true, act: null }; // (no arrow at the screen's edge toward him any more)
    return v;
  };
  return net;
}
