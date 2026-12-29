// What the boss hints say and look at for the mini bosses (prototype boss_hints; a row's parts: bosshints-rows.js; when a
// line comes: bosshints.js). The hub, 2026-12-29: the question first, the full answer only at step 3; so with the hints on
// their fights keep back the answer they give on waking (advmini-kit.js answer). No worn picture: their own signs lead to
// them (advminiboss.js `sign`). `sure`: how often it must go right to count as found out.
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const nearest = (list, m) => list.slice().sort((p, q) => far(p, m) - far(q, m))[0] || null;
const spot = (p, r) => (p ? [{ x: Math.round(p.x), y: Math.round(p.y), r }] : []);
const hurtBy = (e, move) => e.kind === "hit" && e.target === "me" && e.move === move;

export const MINI_HINTS = {
  alicanto: {
    mini: true, name: "Alicanto",
    start: "It is thin and hungry. What if it ate its fill?",
    steps: ["While it is hungry it hardly feels a blow.", "It wants its gold. A blow drives it away from its food.", "Keep away from the gold and let it eat. When it can hardly walk, strike!"],
    lost: "It stayed hungry and quick. Next time, let it eat first.",
    found: "Full of gold it can hardly walk, and every blow counts for more.",
    open: (f) => f.adv.mode === "full",
    weak: (f) => f.adv.mode !== "full",
    /** Struck when it was full, once each time; driven off its food. */
    after(f, e, was) {
      const s = f.adv; let q = 0;
      if (e.kind === "foe-hit" && e.foe === f.id && s.mode === "full" && was.full !== s.at) { was.full = s.at; q = 1; }
      if ((was.mode === "going" || was.mode === "eating") && s.mode === "hungry") q = -1;
      was.mode = s.mode; return q;
    },
    use: () => [],
  },
};
