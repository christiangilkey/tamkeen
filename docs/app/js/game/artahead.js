// What to fetch ahead (render.js warmArt), so a place is whole the moment it opens (the owner, 2026-11-30: "sometimes
// load in very slowly, this is a problem everywhere it seems"; at Lantern Bay his creature stood on the water until
// the dock came). Each picture used to be fetched only when a scene first drew it, so a scene opened in pieces.
//   placesArt(): every picture the places are built from (the ground's tiles, the props, roofs, decals and ornaments
//     that the village, the farm, the trail, Lantern Cove, the hall and the battles' arenas share), the fishing spots'
//     own pieces, and the pond's.
//   noteArt(scene, file) / learntArt(): what each scene was seen to draw beyond those (the cave's wall, the cove's
//     houses...), kept on this device, so a later visit fetches those ahead too.

import { DECALS, ORNAMENTS, PROPS, ROOFS, ROOF_EXTRAS, SHEETS, TERRAIN } from "./battlemap.js";
import { SPOTS, spotArt } from "./pondscenes.js";
import { BOAT_ART } from "./boat.js";
import { nowFor, quietFiles } from "./newprops.js";
import { snowOf } from "./snowmap.js";

/** The pond's own pictures (fishing-ui.js), drawn over every spot. */
export const POND_ART = ["fish/dock.png", "fish/bobber.png", "fx/emote_exclaim.png", "fx/emote_sweat.png", "fx/emote_love.png",
  "fx/shadow_m.png", "habitat/rain.png", "glyph/fog_wisps.png", BOAT_ART];

/** The ground's pictures for terrain sheet `s` ({fill, edges, anim}): both, and their moving versions. */
export function sheetFiles(s) {
  const out = [];
  for (const f of [s && s.fill, s && s.edges]) if (f) { out.push(f); if (s.anim) out.push(f.replace(".png", "_anim.png")); }
  return out;
}

/** Every picture the places are put together from (see above), once each. */
export function placesArt() {
  const out = new Set();
  for (const s of Object.values(SHEETS)) for (const f of sheetFiles(s)) out.add(f);
  for (const t of Object.values(TERRAIN)) if (t.art) for (const f of sheetFiles({ ...t.art, anim: t.anim })) out.add(f);
  for (const [id, p] of Object.entries(PROPS)) if (p && p.art) { const now = quietFiles(id); if (now.length) for (const f of now) out.add(f); if (!now.length || snowOf(p.art)) out.add(p.art); } // (prototype new_ground: the new picture, not today's)
  for (const table of [DECALS, ORNAMENTS, ROOF_EXTRAS]) for (const p of Object.values(table)) if (p && p.art) out.add(p.art);
  for (const r of Object.values(ROOFS)) for (const f of [r.sheet, r.image]) if (f) out.add(f);
  for (const spot of Object.values(SPOTS)) for (const f of spotArt(spot).flatMap(nowFor)) out.add(f);
  for (const f of POND_ART) out.add(f);
  return [...out];
}

// ---------- what each scene drew, kept on this device ----------
const KEY = "tamkeenSceneArt";
const MAX = 400; // pictures kept per scene
let learnt = null; // scene -> Set of files
let saveTimer = 0;
function load() {
  if (learnt) return learnt;
  learnt = new Map();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    for (const [scene, files] of Object.entries(saved)) {
      if (Array.isArray(files)) learnt.set(scene, new Set(files.filter((f) => typeof f === "string" && /^[\w/.-]+\.png$/.test(f)).slice(0, MAX)));
    }
  } catch { /* nothing kept, or no storage: learnt afresh */ }
  return learnt;
}
/** Scene `scene` drew picture `file` (cheap: called for every picture of every frame). */
export function noteArt(scene, file) {
  const m = load();
  let s = m.get(scene);
  if (!s) m.set(scene, (s = new Set()));
  if (s.has(file) || s.size >= MAX) return;
  s.add(file);
  if (!saveTimer && typeof setTimeout === "function") saveTimer = setTimeout(save, 5000);
}
function save() {
  saveTimer = 0;
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...load()].map(([k, v]) => [k, [...v]])))); } catch { /* no room: kept for this visit */ }
}
/** Every picture the scenes were seen to draw, here before. */
export function learntArt() {
  const out = new Set();
  for (const s of load().values()) for (const f of s) out.add(f);
  return [...out];
}
