// The Forgetting's last wisps (prototype "fog_wisps"; the lore: side-session notes forgetting-lore-outline.md, part 4;
// the owner said yes on 2026-11-29: "those are good"). Faint plum mist hangs over the places the learner hasn't opened
// yet: the hidden North Road steps on the trail (open at 1,000 known words), the cave's dark corners (clear when the
// glyph awakens, 3,000) and the dark lighthouse in Lantern Cove (lit at 2,000; the two swapped on 2026-12-13). Fewer and fainter as the learner gets
// close; gone once the chapter is reached. Only drawn: nothing is blocked, taps go straight through.
//
// Pure: where each wisp hangs and how thick the fog is. glyphfog-ui.js draws them (game-art/glyph/fog_wisps.png, from
// game/art-src/glyph/fog_wisps.aseprite, planned in game/art-src/glyph/plans/fog_art.py: 3 shapes x 3 frames of 48 x 16).

/** One wisp: its middle (world px of its view), which of the 3 shapes, and a phase so they don't move together. The
 * first in each list stay longest (as the fog thins, the last ones go first). */
export const FOG_PLACES = [
  { view: "trail", chapter: "north", at: 1000, wisps: [ // (between the trail's ruined pillars, where the steps lie hidden)
    { x: 452, y: 20, shape: 0, phase: 0 }, { x: 470, y: 32, shape: 1, phase: 0.4 },
    { x: 436, y: 34, shape: 2, phase: 0.75 }, { x: 476, y: 12, shape: 1, phase: 0.2 }] },
  { view: "cave", chapter: "awaken", at: 3000, wisps: [ // (the cave's dark corners, left and right of the dais)
    { x: 40, y: 98, shape: 0, phase: 0 }, { x: 282, y: 100, shape: 1, phase: 0.5 },
    { x: 30, y: 124, shape: 2, phase: 0.3 }, { x: 292, y: 124, shape: 0, phase: 0.8 },
    { x: 72, y: 134, shape: 1, phase: 0.6 }, { x: 250, y: 134, shape: 2, phase: 0.15 }] },
  { view: "cove", chapter: "lighthouse", at: 2000, wisps: [ // (round the dark lighthouse, glyphcove.js LIGHTHOUSE)
    { x: 584, y: 30, shape: 0, phase: 0 }, { x: 600, y: 58, shape: 1, phase: 0.45 },
    { x: 570, y: 86, shape: 2, phase: 0.7 }, { x: 598, y: 110, shape: 0, phase: 0.25 },
    { x: 560, y: 128, shape: 1, phase: 0.9 }] },
];
export const fogPlace = (view) => FOG_PLACES.find((p) => p.view === view) || null;

/** How thick the fog is, 0..1: 1 far off (or the count not in yet), thinning as the known words near `at`, 0 once the
 * chapter is reached. */
export function fogStrength(known, at, reached) {
  if (reached) return 0;
  const k = Number(known);
  if (!Number.isFinite(k) || k < 0) return 1;
  return Math.max(0, Math.min(1, (at - k) / at));
}
/** How many of a place's `n` wisps show at a strength (never none until the chapter: at least one). */
export const wispCount = (n, strength) => (strength > 0 ? Math.max(1, Math.ceil(n * (0.35 + 0.65 * strength))) : 0);
/** How see-through they are at a strength (the art's own alpha times this). */
export const wispAlpha = (strength) => (strength > 0 ? 0.35 + 0.65 * Math.min(1, strength) : 0);
