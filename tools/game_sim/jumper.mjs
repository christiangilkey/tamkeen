// A made-up player who jumps a foe's LOW attacks (prototype adv_jump; advfoemoves.js attackHigh): for the balance sims.
// Of the low attacks that are about to land on its creature it decides once for each, by chance, whether it will jump it
// (`share` of them: 0.7 is a player who sees most of them coming, 1 a perfect one, 0 one who never jumps), and jumps
// about 0.2 s before it lands, so that it is in the middle of its arc as the attack passes under it. It never jumps for
// any other reason, so a jump earns it nothing but the dodge.
// With the jump's items it plays them as a player would: Jump is kept down with a Thistledown cloak (it drifts); with a
// Thunder clog and a jump to spare it jumps twice (the second landing shoves); with the Wayfarer's whistle it dashes
// out of the same share of the HIGH attacks, which no jump clears.
// Two other players, each a named option and never the default: `mash` presses Jump on every step without looking (the
// game's own waits decide how often that is a jump); `clumsy` (0 to 1) mistimes the jumps it decides on, each pressed
// up to 0.35 s x clumsy early or late, so some are over before the attack lands and some come too late.
import { inside, waveOf } from "../../web/js/game/crowdbattle.js";
import * as IT from "../../web/js/game/advitems.js";
import * as AB from "../../web/js/game/advbattle.js";

const LEAD = 0.2, DASH_LEAD = 0.3;
export function jumper(share, rand, { mash = false, clumsy = 0 } = {}) {
  const will = new Map(), leads = new Map();
  let made = 0, tried = 0, dashed = 0;
  /** Call before each step. `jump`: (a) => the game's own input for a jump. */
  const tick = (a, jump) => {
    if (mash && a.jumpOn) { const c = a.inst.mine[a.inst.me]; if (c && !c.fainted) jump(a); return; }
    if (!(share > 0) || !a.jumpOn) return;
    const m = a.inst.mine[a.inst.me];
    if (!m || m.fainted) return;
    const items = a.run.items;
    if (IT.driftMore(items) > 0 && !a.jumpHold) AB.input(a, { jumpHold: true });
    if (a.jump) return;
    const lands = (z, lead) => {
      const waves = z.kind === "ring" || z.kind === "sweep";
      const t = z.t + lead;
      return t >= z.warn && t <= z.warn + (waves ? waveOf(z) : 0.05) && inside({ ...z, t }, m, a);
    };
    const whistle = a.ist.relic === "wayfarers_whistle" && IT.relicWait(a.ist, a.inst.time) === 0;
    for (const z of a.zones) {
      if (z.hit || z.vs || z.heal || z.kind === "orb") continue;
      if (z.high !== false && !whistle) continue;
      if (!will.has(z.id)) { will.set(z.id, rand() < share); tried++; if (clumsy > 0) leads.set(z.id, LEAD + (rand() * 2 - 1) * 0.35 * clumsy); }
      if (!will.get(z.id)) continue;
      if (z.high === false) {
        if (!lands(z, clumsy > 0 ? leads.get(z.id) : LEAD)) continue;
        jump(a);
        if (IT.amount(items, "thunder_clog") > 0 && AB.jumpsOf(a) > 1) jump(a); // (pressed again at once: the second begins at the top of the first)
        made++;
      } else {
        if (!lands(z, DASH_LEAD)) continue;
        if (AB.useRelic(a).length) dashed++;
      }
      break;
    }
    if (will.size > 400) for (const id of will.keys()) { if (!a.zones.some((z) => z.id === id)) { will.delete(id); leads.delete(id); } }
  };
  return { tick, get made() { return made; }, get tried() { return tried; }, get dashed() { return dashed; } };
}
