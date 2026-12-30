// A teal button at everything one can use in a boss's fight (Chris, 2026-12-30: whatever one can use shows a button naming
// it; before that these worked only by walking into them, and nobody could know). Walking into it still works. A press
// reaches further than a touch, costs nothing and asks no flashcard. Pure: advbattle.js nearThing offers `trickNear`,
// adventure-ui.js presses `trickUse`; the texts are English, for t().
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const ofKind = (a, f, kind) => a.things.filter((t) => t.kind === kind && t.of === f.id);
/** By the boss: what can be used now ([{x, y}]), how near one must stand, what the button says, what a press does. */
export const HANDS = {
  berberoka: { act: "Kick the fish", reach: 40, list: (a, f) => (f.adv.mode === "drink" ? ofKind(a, f, "bait_fish").filter((t) => !t.fed) : []), press: (a, f, t) => { t.kick = true; } },
  dokkaebi: { act: "Take the hat", reach: 46, list: (a, f) => (f.adv.mode === "race" ? ofKind(a, f, "magic_hat") : []), press: (a, f, t) => { t.take = true; } },
  bluecap: { act: "Put out the lamp", reach: 40, list: (a, f) => (f.adv.mode === "in" ? ofKind(a, f, "miner_lamp").filter((t) => t.blue) : []), press: (a, f) => { f.adv.struck = f.adv.hit = true; } },
  mumbler: { act: "Rattle the chain", reach: 40, list: (a, f) => (f.show.chains || []).filter((c) => c.ready).map((c) => ({ x: c.x, y: c.y, chain: c })), press: (a, f, t) => { f.adv.pull = { x: t.x, y: t.y }; } },
  word_collector: { act: "Take the pen", reach: 40, list: (a, f) => (f.adv.trick && f.adv.trick.pen ? [f.adv.trick.pen] : []), press: (a, f) => { f.adv.trick.taken = true; } },
};
/** The nearest of them, or null: {f, row, t}. `bossOf(f)`: the boss's id of a foe. */
function found(a, m, bossOf) {
  let best = null;
  for (const f of a.foes) {
    const row = HANDS[bossOf(f)]; if (!row || !f.adv || !f.show || f.leave || f.worn) continue;
    for (const t of row.list(a, f)) { const d = far(t, m); if (d < row.reach && (!best || d < best.d)) best = { f, row, t, d }; }
  }
  return best;
}
/** What the button offers there (advbattle.js nearThing), or null. */
export function trickNear(a, m, bossOf) {
  const b = a.bossHints == null || !m ? null : found(a, m, bossOf); // (null: the switch boss_hints is off)
  return b ? { thing: -1, kind: "trick", act: b.row.act, letters: 0, cards: 0, can: true, why: null } : null;
}
export function trickUse(a, m, bossOf) { const b = found(a, m, bossOf); if (b) b.row.press(a, b.f, b.t); return !!b; }
