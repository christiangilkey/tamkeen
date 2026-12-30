// Who took the most health from the player in an area, for the end card of a lost run: whoever loses must see why.

/** Adds an area's events to `by` (Map: a foe's kind, a guardian's name in GUARDIANS, or "ground" -> health). */
export function whoHurt(by, events, foes) {
  for (const e of events || []) {
    const mine = (e.kind === "hit" && e.target === "me") || ((e.kind === "terrain-tick" || e.kind === "trap") && e.side === "me");
    if (!mine || !(e.dmg > 0)) continue;
    const f = e.foe != null && (foes || []).find((o) => o.id === e.foe), k = f ? f.guardian || f.kind : e.foe != null ? null : "ground"; // (a foe already gone: nobody is blamed for it)
    if (k) by.set(k, (by.get(k) || 0) + e.dmg);
  }
  return by;
}
/** The one that took the most, or null. */
export const worstOf = (by) => [...by].sort((p, q) => q[1] - p[1]).map(([k]) => k)[0] || null;
