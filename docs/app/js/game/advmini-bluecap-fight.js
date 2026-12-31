// THE BLUECAP, a mini boss in the Crystal grotto and the Echo mines (prototype "adv_minibosses"; the English and Scottish
// border): a blue flame that worked in the mines, moved the coal tubs as if with strong arms, warned of falls, and wanted
// fair wages, no more and no less (en.wikipedia.org/wiki/Bluecap). No screen code; how it plugs in: advminiboss.js MORE.
//
//   The trick: PUT OUT ITS LAMPS. There is no body to hit. The flame sits in one of four miners' lamps (the blue one); hit
//   it there and that lamp goes dark and the flame flies to another. With one lamp left it has nowhere to go. Leave it be
//   too long and it moves by itself, and lights a dark one again.
//   In our world: it worked for fair wages and warned of falls. The count of what it is owed is gone, so it won't stop.
import { answer, hpOf, local, once, rest, row, say } from "./advmini-kit.js";

export const BLUECAP = {
  hits: 5.4, lamp: 0.7, caught: 1.4,     // ordinary attacks to fall; what one counts for on a lamp it can leave, and on the last
  staySlow: 6.5, stayQuick: 5.2,         // how long it keeps to one lamp by itself; below half its health
  flyS: 0.8, caughtS: 5, wake: 96, leash: 460,
};
const mem = (f) => f.adv || (f.adv = {});
const lampsOf = (a, f) => a.things.filter((t) => t.kind === "miner_lamp" && t.of === f.id);

export default {
  id: "bluecap",
  names: { bluecap: "Bluecap" },
  foes: { bluecap: local("bluecap", "Bluecap", "grotto", { element: "ember", size: 48, hp: hpOf(BLUECAP.hits, 17), atk: 22, def: 17, spd: 20, speed: 0.6, reach: 240, every: 2.3, band: "medium", hits: BLUECAP.hits, tall: 58, fly: true,
    moves: ["bluecap_tub", "bluecap_picks", "bluecap_fall"], look: { fill: "#4d9be6", hi: "#ffffff" } }) },
  bosses: { bluecap: { id: "bluecap", area: "grotto", also: ["mines"], drops: "blue_lantern", sign: { kind: "wages", step: 66, looks: 2 }, props: { kind: "miner_lamp", n: 4, r: 82, more: { lit: true, blue: false } } } },
  keys: { blue_lantern: { name: "Blue lantern", from: "bluecap", got: "A lamp that burns blue! It wants to stand beside another like it.", look: "#4d9be6" } },
  moves: [
    row("bluecap_tub", "Tub Run", "stone", 32, { kind: "line", w: 26, len: 200 }, { warn: 1, push: 40, text: "A loaded tub comes rolling from the lamp. Step off its line, or jump it." }),
    row("bluecap_picks", "Pick Throw", "stone", 26, { kind: "circles", n: 3, r: 17 }, { warn: 0.95, text: "Picks come spinning over. Move off the marks." }),
    row("bluecap_fall", "Roof Fall", "stone", 28, { kind: "circles", n: 6, r: 18 }, { warn: 1.35, text: "It knocks first: it always gave warning. Then the roof comes down on the marks." }),
  ],
  roles: { bluecap: { think(ctx) {
    const { f, d, api } = ctx, s = mem(f);
    if (!api.canAttack() || d > 240 || s.mode !== "in") return;
    s.n = (s.n || 0) + 1; api.attack(["bluecap_tub", "bluecap_picks", "bluecap_tub", "bluecap_fall"][s.n % 4]);
  } } },
  after: {},
  tick: { bluecap(ctx) {
    const { a, f, me, api } = ctx, s = mem(f), v = f.show || (f.show = { rig: "bluecap", gone: [] }), T = api.time, lamps = lampsOf(a, f);
    v.now = T;
    const fly = () => { // off to another lit lamp, not the nearest to you; with one left, that is where it is caught
      const here = lamps.find((t) => t.id === s.lamp), rest = lamps.filter((t) => t.lit && t !== here);
      const far = rest.sort((p, q) => Math.hypot(q.x - me.x, q.y - me.y) - Math.hypot(p.x - me.x, p.y - me.y)), to = far.length > 1 ? far[Math.floor(api.rand() * 2)] : far[0];
      if (here) here.blue = false;
      if (!to) { s.mode = "caught"; s.until = T + BLUECAP.caughtS; return; }
      s.mode = "fly"; s.at = T; s.to = to.id; v.from = { x: f.x, y: f.y }; v.to = { x: to.x, y: to.y }; f.act = null; api.hide(true); api.event({ kind: "mini-dark", x: f.x, y: f.y });
    };
    if (rest(ctx, s, v, T, BLUECAP, () => { for (const t of lamps) { t.lit = true; t.blue = false; } s.lamp = 0; answer(a, api, "The flame hides in the lamps. Hit the blue one, and that lamp goes out!"); fly(); })) { for (const t of lamps) { t.lit = true; t.blue = false; } return true; }
    if (s.mode === "fly") {
      v.k = (T - s.at) / BLUECAP.flyS;
      if (v.k < 1) return true;
      const to = lamps.find((t) => t.id === s.to); if (!to) { s.mode = "caught"; s.until = T + BLUECAP.caughtS; api.hide(false); return true; }
      api.teleport(to.x, to.y); api.hide(false); f.state = "chase"; to.blue = true; s.lamp = to.id; s.struck = false; f.nextAt = Math.max(f.nextAt, T + 0.7);
      if (lamps.filter((t) => t.lit).length <= 1) { s.mode = "caught"; s.until = T + BLUECAP.caughtS; once(s, "told", () => say(api, "Every other lamp is dark. It has nowhere to go. Now!")); }
      else { s.mode = "in"; s.until = T + (f.hp < f.max * 0.5 ? BLUECAP.stayQuick : BLUECAP.staySlow); }
    }
    if (s.mode === "caught") {
      v.pose = "caught"; v.dizzy = true;
      if (T < s.until) return true;
      v.pose = null; v.dizzy = false; for (const t of lamps) t.lit = true; // (it gets away, and lights them all again)
      fly(); return s.mode !== "caught";
    }
    if (s.mode === "in") {
      const here = lamps.find((t) => t.id === s.lamp);
      if (s.struck) { s.struck = false; if (here) here.lit = false; fly(); return true; }
      if (T > s.until && !f.act) { const dark = lamps.find((t) => !t.lit); if (dark) dark.lit = true; fly(); return true; }
    }
    return false;
  } },
  hurt: { bluecap(ctx) { const s = mem(ctx.f); s.hit = true; if (ctx.burn) return; ctx.dmg *= s.mode === "caught" ? BLUECAP.caught : BLUECAP.lamp; if (s.mode === "in") s.struck = true; } },
};
