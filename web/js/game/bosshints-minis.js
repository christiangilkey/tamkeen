// What the boss hints say and look at for the mini bosses (prototype boss_hints; a row's parts: bosshints-rows.js; when a
// line comes: bosshints.js). The hub, 2026-12-29: the question first, the full answer only at step 3; so with the hints on
// their fights keep back the answer they give on waking (advmini-kit.js answer). No worn picture: their own signs lead to
// them (advminiboss.js `sign`). `sure`: how often it must go right to count as found out.
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const nearest = (list, m) => list.slice().sort((p, q) => far(p, m) - far(q, m))[0] || null;
const spot = (p, r, thing) => (p ? [{ x: Math.round(p.x), y: Math.round(p.y), r, ...(thing ? { thing } : {}) }] : []);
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
    /** Its gold, to be left to it (lit, but no arrow sends anybody there). */
    use: (a, f) => (f.adv.mode === "full" ? [] : a.things.filter((t) => t.kind === "gold_lump" && t.of === f.id && !t.eaten).slice(0, 1).map((t) => ({ x: t.x, y: t.y, r: 22, thing: "lump of gold", still: true }))),
  },
  dokkaebi: {
    mini: true, name: "Dokkaebi",
    start: "Only its footprints show. How do you catch what you can't see?",
    steps: ["One of its legs is bad. Step on its newest print, and it trips.", "It grabs where it stands. If it grabs nothing it falls, and its hat rolls off.", "Step on its newest print, get out of the ring, then run and take its hat!"],
    lost: "It hid under its hat. Next time, make it fall and take the hat.",
    found: "Its hat hides it. Each hat you take costs it dearly.",
    open: (f) => f.adv.mode === "race",
    weak: (f) => !!f.show.unseen,
    after(f, e, was) { const n = f.adv.hats || 0; if (hurtBy(e, "dokkaebi_grab")) return -1; if (n > (was.hats || 0)) { was.hats = n; return 1; } was.hats = n; return 0; },
    /** Its hat, once it has rolled off; else its newest print, the limping row's. */
    use(a, f) { const h = a.things.find((t) => t.kind === "magic_hat" && t.of === f.id); return h ? spot(h, 16, "his hat") : f.adv.mode === "hat" ? spot((f.show.prints || []).find((p) => p.last && !p.row), 13) : []; },
  },
  kui: {
    mini: true, name: "Kui",
    start: "One leg, and every step is thunder. Can you keep time with it?",
    steps: ["Each landing sends a ring of thunder out along the ground.", "A ring that goes by and never touches you rolls back, and hurts it.", "Let each ring go by without touching you. Then it rolls back and hurts it!"],
    lost: "Its thunder caught you. Next time, don't let the rings touch you.",
    found: "A ring that goes by and never touches you rolls back, and hurts it.",
    open: () => false, // (its own thunder is the blow)
    hold: () => false,
    weak: () => true,
    after(f, e, was) { const b = f.show.back; if (hurtBy(e, "kui_ring")) return -1; if (b && b.at !== was.back) { was.back = b.at; return 1; } return 0; },
    /** The open side of the ring on its way, as far out as you are (none where it is to be jumped). */
    use(a, f, m) { const z = a.zones.find((q) => q.foe === f.id && q.move === "kui_ring" && q.gap); if (!z) return []; const d = Math.max(30, Math.hypot(m.x - z.x, m.y - 4 - z.y)); return spot({ x: z.x + Math.cos(z.gapAt) * d, y: z.y + 4 + Math.sin(z.gapAt) * d }, 16); },
    text(key, a) { return key === "3" ? (a.jumpOn ? "Jump over the ring! Then it rolls back and hurts it!" : "One side of each ring is open. Stand there as it goes by. Then it rolls back and hurts it!") : null; },
  },
  dahu: {
    mini: true, name: "Dahu",
    start: "Its legs are shorter on one side. Can it run both ways round?",
    steps: ["It runs rings round you, always the same way.", "Once you are out of its ring, it has to turn.", "Run right out of its ring! It tries to turn and falls over. Then strike!"],
    lost: "It ran rings round you. Next time, run right out of the ring.",
    found: "When it has to turn, its short legs let it down.",
    open: (f) => f.adv.mode === "down",
    weak: (f) => f.adv.mode !== "down",
    /** Made to turn (the slip it makes by itself doesn't count). */
    after(f, e, was) { const s = f.adv; let q = 0; if (s.mode === "down" && was.mode !== "down" && !s.slip) q = 1; was.mode = s.mode; return q; },
    /** The way out of its ring: straight on from its middle, past where you are. */
    use(a, f, m) {
      const s = f.adv; if (s.mode !== "lap" || !s.c) return [];
      const to = Math.atan2(m.y - s.c.y, m.x - s.c.x), r = s.r + 34;
      for (let k = 0; k < 12; k++) { const g = to + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5236, x = Math.round(s.c.x + Math.cos(g) * r), y = Math.round(s.c.y + Math.sin(g) * r * 0.8); if (a.ground.canStand(a.map, x, y, { type: m.type, species: m.species })) return [{ x, y, r: 22 }]; }
      return [];
    },
  },
  karkadann: {
    mini: true, name: "Karkadann",
    start: "Its hide is thick. What here is harder than its hide?",
    steps: ["It charges long and straight, and it can't stop.", "A standing stone it runs into comes down on its back and breaks its hide.", "Get a standing stone behind you. When it charges, step aside, and it runs into the stone!"],
    lost: "Its hide is thick. Next time, let it run into the standing stones.",
    found: "A stone it runs into breaks its hide. While it is down, every blow counts double.",
    open: (f) => f.adv.mode === "broken",
    weak: (f) => f.adv.mode !== "broken",
    /** A stone brought down on it, but for the first, which it finds by itself; its horn in you. */
    after(f, e, was) { const n = f.adv.stones || 0; if (hurtBy(e, "karkadann_charge")) return -1; if (n > (was.stones || 0)) { was.stones = n; return n > 1 ? 1 : 0; } return 0; },
    /** The nearest stone that still stands. */
    use: (a, f, m) => spot(nearest(a.things.filter((t) => t.kind === "horn_stone" && t.of === f.id && t.hits < 2), m), 20, "standing stone"),
    text(key, a, f) { return key >= "1" && key <= "3" && !a.things.some((t) => t.kind === "horn_stone" && t.of === f.id && t.hits < 2) ? "No stone is left. Step off its line, and strike it after each charge!" : null; },
  },
  bluecap: {
    mini: true, name: "Bluecap", sure: 1,
    start: "No body, only a blue flame in a lamp. Where can it go?",
    steps: ["Strike the lamp that burns blue, and that lamp goes out.", "The flame flies to another lamp. Wait too long, and it lights a dark one again.", "Put out the blue lamp each time it moves. At the last lamp it is caught: strike!"],
    lost: "It always had a lamp left. Next time, put them out quickly, one after the other.",
    found: "With only one lamp left, it has nowhere to go.",
    open: (f) => f.adv.mode === "caught",
    weak: () => false,
    /** Caught at the last lamp; flown on by itself. */
    after(f, e, was, a) {
      const s = f.adv, lit = a.things.filter((t) => t.kind === "miner_lamp" && t.of === f.id && t.lit).length; let q = 0;
      if (s.mode === "caught" && was.mode !== "caught") q = 1; else if (s.mode === "fly" && was.mode === "in" && lit >= was.lit) q = -1;
      was.mode = s.mode; was.lit = lit; return q;
    },
    use: (a, f) => (f.adv.mode === "in" ? spot(a.things.find((t) => t.kind === "miner_lamp" && t.of === f.id && t.blue), 20, "blue lamp") : []),
  },
  berberoka: {
    mini: true, name: "Berberoka",
    start: "It drinks the whole pool dry. What is left lying there?",
    steps: ["As the water goes, fish are left on the ground.", "A fish down its throat hurts it, and then less water comes back out.", "While it drinks, run over the fish: each one flies into its mouth. Then get off the bed!"],
    lost: "All the water came back at once. Next time, kick the fish into its mouth first.",
    found: "Each fish down its throat hurts it.",
    open: (f) => f.adv.mode === "empty",
    weak: (f) => f.adv.mode === "drink",
    after(f, e, was) { const n = f.adv.took || 0; if (hurtBy(e, "berberoka_flood")) return -1; const q = n > (was.took || 0) ? 1 : 0; was.took = n; return q; },
    /** The fish nearest to you. */
    use: (a, f, m) => spot(nearest(a.things.filter((t) => t.kind === "bait_fish" && t.of === f.id && !t.fed), m), 14, "bait fish"),
  },
  amphisbaena: {
    mini: true, name: "Amphisbaena",
    start: "Two heads, and only one of them is awake. What if the other wakes up?",
    steps: ["The waking head hardly feels a blow.", "The sleeping head wakes up cross, and bites the other one.", "Run round it to the head that sleeps, and strike that one!"],
    lost: "Its waking head was ready for you. Next time, run round to the one that sleeps.",
    found: "Strike the sleeping head: it wakes up and bites the other.",
    open: (f) => f.adv.mode === "up" && f.adv.on === -1,
    hold: () => false,
    weak: (f) => f.adv.mode === "up" && f.adv.on === 1,
    after(f, e, was) { const b = f.show.bit; if (b && b.at !== was.bit) { was.bit = b.at; return 1; } return 0; },
    use: (a, f) => (f.show.sleeper ? spot(f.show.sleeper, 20) : []),
  },
};
