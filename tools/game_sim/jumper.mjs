// A made-up player who jumps a foe's LOW attacks (prototype adv_jump; advfoemoves.js attackHigh): for the balance sims.
// Of the low attacks that are about to land on its creature it decides once for each, by chance, whether it will jump it
// (`share` of them: 0.7 is a player who sees most of them coming, 1 a perfect one, 0 one who never jumps), and jumps
// about 0.2 s before it lands, so that it is in the middle of its arc as the attack passes under it. It never jumps for
// any other reason, so a jump earns it nothing but the dodge.
import { inside, WAVE_S } from "../../web/js/game/crowdbattle.js";

const LEAD = 0.2;
export function jumper(share, rand) {
  const will = new Map();
  let made = 0, tried = 0;
  /** Call before each step. `jump`: (a) => the game's own input for a jump. */
  const tick = (a, jump) => {
    if (!(share > 0) || !a.jumpOn) return;
    const m = a.inst.mine[a.inst.me];
    if (!m || m.fainted || a.jump) return;
    for (const z of a.zones) {
      if (z.high !== false || z.hit || z.vs || z.heal) continue;
      if (!will.has(z.id)) { will.set(z.id, rand() < share); tried++; }
      if (!will.get(z.id)) continue;
      const waves = z.kind === "ring" || z.kind === "sweep";
      const t = z.t + LEAD;
      if (t < z.warn || t > z.warn + (waves ? WAVE_S : 0.05) || !inside({ ...z, t }, m, a)) continue;
      jump(a);
      made++;
      break;
    }
    if (will.size > 400) for (const id of will.keys()) { if (!a.zones.some((z) => z.id === id)) will.delete(id); }
  };
  return { tick, get made() { return made; }, get tried() { return tried; } };
}
