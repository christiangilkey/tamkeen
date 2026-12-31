// Adventure mode on the battle screen's canvas (prototype "adventure"): the foes, the satchels and the Waystone, the
// loose letters, the moss rings, ink puddles and brambles, and the energy shield. livebattle-ui.js calls these at its
// own moments (the ground, things back to front, over the world); the art comes through its own `want` (loaded once,
// retried later), and until a picture is drawn a plain stand-in shape shows so the game can be played and tested.
//
// Art (game-art/adventure/, hand-drawn in Aseprite on Resurrect 64, game/art-src/adventure/):
//   foes/<kind>/<anim>.png   square frames side by side: idle, move, warn, attack, hurt, leave
//   things/waystone.png      dormant, then lit (frames side by side); things/satchel.png closed, open
//   things/waystone_base.png the Waystone's walkable slab: 2 frames of 144x49 (dormant; awake, a teal glyph ring), the
//                            stone's foot at its 72,24; drawn first of the things standing, nothing blocks on it
//   fx/waystone_beam.png     the lit Waystone's beam: 4 frames of 16x96, a loop, rising from the stone's top
//   letters.png              the six loose letters, one frame each; shield.png the shield's loop
//   fx/*.png                 the foes' marks on the ground (ink puddles, brambles, moss tufts), the Page wisp's paper
//                            dart, and the great falls' spray and rainbow: square cells side by side, 120 ms a frame

import { FOES, GUARDIANS } from "./advfoes.js";
import { POP_S } from "./advbattle.js";
import * as FL from "./advfloors.js";
import { SOFT as STAIR_LIGHT, stairsDrawer } from "./advstairs-draw.js";
import { outlineOf } from "./advfloorlight.js";
import { ALWAYS, RIMMED } from "./foerim.js";
import { RIM, rimWatch } from "./darkrim.js";
import { hazardDrawer } from "./advhazards-draw.js";
import { DRAW as SECRET_DRAW } from "./advsecrets-draw.js";
import { canyonDrawer } from "./advcanyon-draw.js";
import * as HG from "./advheight.js";
import { stairFile } from "./advhillstairs.js";
import { seen as chestSeen } from "./advchests.js";
import { FLY, familyOf, fxFile } from "./advfoefx.js";
import { FOE_ART, stripsOf } from "./advfoeart.js";
import { feature } from "../prototype.js";
import { iconOf } from "./advitems.js";
import { forkGround, forkOver, rideWagon } from "./roadfork-draw.js"; // (prototype road_fork)
import { drawEnding, studyGlow, homeGround, homeOver } from "./advending-draw.js";
import { studyThing, studyThings } from "./advending-room.js"; // (prototype last_ending)
import { placeDots, placeDraw, placeGround, placeOver } from "./bossplace-draw.js";
import * as WDRAW from "./advworld-draw.js";
import { COATS } from "./advcombo.js"; // (prototype adv_combos)
import { drawSteam } from "./steamcloud.js";
import { waitingHalf } from "./cardjoin.js"; // (prototype cards_join)
import { cardSet, part } from "./cardart.js";
import { smallSize } from "./papyruscard.js";
import { calm as stillOn } from "./daylight-ui.js"; // (less movement asked for on this device)
import { rigDrawer } from "./advboss-draw.js";
import { drawnAs, silatDrawer } from "./advboss-silat-draw.js";
import { bossDress, dressOf } from "./advboss-dress.js";
import { crewDrawer } from "./advcrew-draw.js";
import { finishDrawer } from "./advfinish-draw.js";
import { SOFT } from "./softground.js";
import { DECK, crossingDrawer } from "./bridgedeck.js";
import { LIES, isDown, isUp, lowOf } from "./advstun.js";
import { HIT_UP } from "./crowdbattle.js";
import { shotDrawer } from "./shotdraw.js"; // (prototype shot_looks)
import { hintGround, openSign } from "./bosshints-draw.js"; // (prototype boss_hints)

const STUN_IN = 52; // (px over a stunned boss's head: its stars, the ring of its time, the arrow)
const BAR_IN = 18; // (px a guardian's health bar stays below the top of the picture, prototype adv_boss_art)
const R64 = { ink: "#2e222f", violet: "#a884f3", plum: "#6b3e75", teal: "#0eaf9b", tealHi: "#30e1b9", tealPale: "#8ff8e2", gold: "#f9c22b",
  moss: "#239063", mossHi: "#91db69", bramble: "#4c3e24", brambleHi: "#a2a947", inkPool: "#45293f", sand: "#c7dcd0", red: "#e83b3b",
  orange: "#fb6b1d", grey: "#9babb2", greyDark: "#625565" };
/** An element's colour (an orb's, a mark's). */
const ELEMENT = { grove: "#91db69", ember: "#fb6b1d", tide: "#4d9be6", spark: "#f9c22b", stone: "#ab947a", dusk: "#a884f3", plain: "#c7dcd0" };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;

/** The drawing helpers, made once per battle screen: `ctx` its canvas, `want(file)` its picture loader (null until in),
 * `bossFrame(view, now)` its raid boss picture (for the guardian). */
export function advDrawer({ ctx, want, bossFrame, twin = null, foes = null, spot = false, lumAt = () => 0 }) {
  // (prototype adv_progress, `spot`: where the world lay in the last picture drawn with real cards open, so the cards'
  // progress pop-up can keep clear of the creature: at() below)
  let lay = null;
  const heads = new Map(); // foe id -> its head and the place beside its bar, as last drawn
  const COIN = feature("card_magic") && feature("card_words") && feature("card_marks"); // what lies on a foe is a small round sign at its bar's end (cardwords.js)
  const JOIN = !COIN && feature("cards_join") && feature("papyrus_cards"); // half a card over a foe that wears a coat (cardjoin.js)
  const MAGIC = feature("magic_shield"), FOE_FX = feature("adv_foe_fx"); // each foe attack's own effect (advfoefx.js)
  const LOOK = feature("adv_collector_look"); // a guardian's look changes with its act (the Word Collector's, first)
  // The Word Collector's drawn pictures (boss/word_collector/: calm, change strips, acts) wait for the owner's yes:
  // prototype adv_collector_art. Until then players keep his stand-in, even when some of his files are in.
  const ART_WAITS = !feature("adv_collector_art");
  const artWaits = (boss) => ART_WAITS && boss === "word_collector";
  const FIN = finishDrawer({ ctx, want, colours: ELEMENT, still: stillOn }); // (prototype adv_finishers: the skull over a foe on its last hit, and the finishing blow)
  const actSeen = new Map(); // guardian id -> {n: the act last drawn, at: when it began on this screen}
  let shieldSince = null; // when this screen first drew the shield up (its rise plays from then)
  const openedAt = new Map(); // satchel id -> when this screen first drew it open (its opening frames play from then)
  const DRESS = bossDress({ ctx, want, strip: (file) => strip(file) }); // (the guardians with one idea each, prototype adv_boss_ideas)
  const SHOTS = feature("shot_looks") ? shotDrawer({ want, lumAt }) : null; // (prototype shot_looks)
  const strip = (file) => { const img = want(file); return img ? { img, n: Math.max(1, Math.round(img.width / img.height)), size: img.height } : null; };
  // The foes' pictures: asked for at the first frame drawn, not here. The screen shows once every picture asked for here
  // has come or is known to be missing, and a missing one is known only after 8.6 s of retries (render.js RETRY_MS), so
  // a foe without its art yet (most of the 35, and any without a move strip, like the Page wisp) held the arena black
  // for the whole 6 s wait (render.js HOLD_MS). Only the foes this area sends (`foes`); any other is asked for when drawn.
  let foesAsked = false;
  const NEW_FOES = feature("adv_foe_art"); // the 22 enemies' own pictures (advfoeart.js)
  const newArt = (f) => (NEW_FOES && FOE_ART[f.kind] && strip(`adventure/foes/${f.kind}/idle.png`) ? FOE_ART[f.kind] : null); // (null too while it is on its way: the stand-in and its marks until then)
  // (an enemy with new pictures: all it has at once, so its first warning is not drawn standing still; never one it doesn't have)
  const askFoes = () => { foesAsked = true; for (const kind of foes || Object.keys(FOES)) for (const anim of NEW_FOES && FOE_ART[kind] ? stripsOf(kind) : ["idle", "move"]) want(`adventure/foes/${kind}/${anim}.png`); };
  // A foe's beaten picture, asked for the moment such a foe is first drawn: asked for only as it fell, the first one beaten
  // showed the old burst of letters while its picture was on its way. With the new level art alone (prototype
  // adv_level_art) or the new enemies' own (adv_foe_art): everyone else would download it for foes they never beat.
  const EARLY = feature("adv_level_art") || NEW_FOES, early = new Set();
  const askLeave = (f) => { if (!EARLY || early.has(f.kind) || !strip(`adventure/foes/${f.kind}/idle.png`)) return; early.add(f.kind); want(`adventure/foes/${f.kind}/leave.png`); }; // (none for a foe with no pictures at all yet)
  want("adventure/things/waystone.png"); want("adventure/things/waystone_base.png"); want("adventure/fx/waystone_beam.png"); want("adventure/things/satchel.png"); want("adventure/letters.png"); want("adventure/shield.png");
  if (!MAGIC) for (const k of ["rise", "pop", "ripple"]) want(`adventure/shield_${k}.png`);
  want("battle/terrain/decal_fairy_ring.png"); want("battle/terrain/prop_bramble_tunnel.png"); // (the secrets)
  const PLANKS = feature("new_ground") ? crossingDrawer(() => want(DECK)) : null; if (PLANKS) want(DECK); // (the approved bridge: bridgedeck.js)
  for (const p of ["footbridge", "footbridge_v", "lily_pad_big", "log_bridge", "floating_log", "paper_nest"]) want(`battle/terrain/prop_${p}.png`); // (crossings, marks)
  for (const p of ["ink_trail", "pinned_page"]) want(`battle/terrain/decal_${p}.png`);
  for (const p of ["ink_puddle", "bramble", "bramble_wither", "moss_tuft", "moss_tuft_mine", "paper_dart", "spray", "rainbow", "firefly"]) want(`adventure/fx/${p}.png`);
  const FRAME = 120; // ms: the fx strips' pace
  let hazards = null; // (the areas team's: each area's hazard, its warnings first. Made at its first use, so its pictures
  const hz = () => hazards || (hazards = hazardDrawer({ ctx, want })); // load while the run goes on and never hold the arena back)
  const WORLD = feature("adv_big_areas") || feature("adv_secrets_new") || feature("adv_shops") || feature("adv_minibosses"); // (their pictures and tells: advworld-draw.js)
  if (WORLD) for (const f of WDRAW.filesNow()) want(f);
  const SILAT = silatDrawer({ ctx, twin, want, turning: DRESS.turning }); // (the Si'lat as your own creature, prototype adv_boss_ideas; `twin`: the player's creature's picture now)
  const RIG = rigDrawer({ ctx, want }); // (bosses and foes built from parts, prototypes adv_bosses_new and adv_foes_new)
  const crew = feature("adv_crew") ? crewDrawer({ ctx, want, fresh: feature("muffles_new") }) : null; // (prototype adv_crew: the Muffles walking with you, and the ones to find)
  const calmNow = stillOn; // (asked many times a frame: daylight-ui.js keeps the answer)
  const secretDraw = (t) => (t && !t.hidden && (RIG.thing(t) || placeDraw(t) || SECRET_DRAW[t.kind] || WDRAW.DRAW2[t.kind])) || null; // (the areas team's: secrets after Willow falls)

  // ---------- the hills' pictures (prototype adv_high_ground) ----------
  // A hill is drawn from its set's cliff pictures (advheight.js CLIFF_SET, CLIFF_READY: adventure/cliffs/<set>_<name>.png;
  // which piece goes on which tile is advheight.js hillPiece, the artists' own table). A set that is not in the game
  // yet, a piece its set does not have, and any piece while its picture is still on its way, gets the STAND-IN drawn
  // by code: plain stone over the map's own tiles, a face two or three tiles tall with a bright lip at its top and a
  // dark foot, a shadow on the ground under it, steps scored across a ramp between two rails. Each hill is drawn once
  // into its own small picture (again when its last pictures have come) and that is laid down each frame.
  const GREY = { shine: "#c7dcd0", lip: "#9babb2", top: "#7f708a", mid: "#625565", face: "#3e3546", dark: "#2e222f" };
  // (Cíbola, advcanyon.js: its temple's terraces are pale dressed sandstone, its ledges and rim the canyon's own red rock)
  const SANDSTONE = { shine: "#ffffff", lip: "#fdcbb0", top: "#ab947a", mid: "#966c6c", face: "#625565", dark: "#3e3546" };
  const REDROCK = { shine: "#e6904e", lip: "#cd683d", top: "#9e4539", mid: "#7a3045", face: "#6e2727", dark: "#45293f" };
  let STONE = GREY;
  const hillPics = new Map(); // hill id -> canvas (`waits`: the pictures it still stands in for)
  let canyon = null; // (Cíbola's own stand-in pictures: made at its first use)
  const cn = () => canyon || (canyon = canyonDrawer({ ctx, want }));
  let hillsOf = null, hillParts = null; // (the area's hills those pictures are of, and which piece each of their tiles is)
  /** The stand-in for one tile: `p` its piece (advheight.js hillPieces). */
  function standIn(c, x, y, T, p, tx, ty, lv) {
    const speck = (tx * 7 + ty * 13) % 5, name = p.name || "";
    if (name === "top") { c.fillStyle = "rgba(255, 255, 255, 0.13)"; c.fillRect(x, y, T, T); return; } // (a level on a level is washed twice: a step lighter)
    if (/^ramp|^stair/.test(name)) { // a ramp: steps across the way up, a rail down each side
      c.fillStyle = rgba(STONE.lip, 0.55); c.fillRect(x, y, T, T);
      const upDown = !/_[we]$/.test(name);
      for (let s = 1; s < T; s += 4) {
        c.fillStyle = rgba(STONE.dark, 0.6); if (upDown) c.fillRect(x, y + s, T, 1); else c.fillRect(x + s, y, 1, T);
        c.fillStyle = rgba(STONE.shine, 0.7); if (upDown) c.fillRect(x, y + s + 1, T, 1); else c.fillRect(x + s + 1, y, 1, T);
      }
      const first = p.wide ? p.wide.part === 0 : p.part === 0, last = p.wide ? p.wide.part === 3 : p.part === 1;
      c.fillStyle = STONE.dark;
      if (upDown) { if (first) c.fillRect(x, y, 2, T); if (last) c.fillRect(x + T - 2, y, 2, T); } else { if (first) c.fillRect(x, y, T, 2); if (last) c.fillRect(x, y + T - 2, T, 2); }
      return;
    }
    if (p.row) { // a face: a bright lip where it meets the top, rock streaked down to a dark foot
      const lip = p.row === 1 || p.row === 4, foot = p.row === 3 || p.row === 4, y0 = lip ? 5 : 0;
      if (lip) {
        c.fillStyle = STONE.lip; c.fillRect(x, y, T, 3);
        c.fillStyle = STONE.shine; c.fillRect(x, y + 1, T, 2);
        c.fillStyle = STONE.mid; c.fillRect(x, y + 3, T, 2);
      }
      c.fillStyle = STONE.face; c.fillRect(x, y + y0, T, T - y0);
      c.fillStyle = STONE.dark;
      for (let s = (tx * 5) % 4; s < T; s += 4) c.fillRect(x + s, y + y0 + ((s + tx) % 3), 1, T - y0 - (foot ? 2 : 0) - ((s + tx) % 3));
      c.fillStyle = rgba(STONE.mid, 0.6);
      c.fillRect(x + ((tx * 3) % 11), y + y0 + 2 + speck, 3, 1);
      if (foot) { c.fillStyle = STONE.dark; c.fillRect(x, y + T - 1, T, 1); }
      if (/_w$/.test(name)) { c.fillStyle = STONE.dark; c.fillRect(x, y, 1, T); c.fillStyle = STONE.mid; c.fillRect(x + 1, y + y0, 1, T - y0); }
      if (/_e$/.test(name)) { c.fillStyle = STONE.dark; c.fillRect(x + T - 1, y, 1, T); }
      return;
    }
    // a pale rock shelf, speckled (nothing of the map's own shows through), a darker band along the sides that look out
    c.fillStyle = STONE.lip; c.fillRect(x, y, T, T);
    c.fillStyle = STONE.shine; c.fillRect(x + 2 + speck, y + 3 + ((speck * 3) % 7), 2, 1); c.fillRect(x + 11 - speck, y + 12 - ((speck * 2) % 5), 2, 1);
    c.fillStyle = STONE.top; c.fillRect(x + 9 - speck, y + 6 + (speck % 3), 1, 1); c.fillRect(x + 4 + speck, y + 13 - speck, 2, 1);
    const n = /^(rim_n|corner_n)/.test(name), w = /^(rim_w|corner_nw)$/.test(name), e = /^(rim_e|corner_ne)$/.test(name);
    c.fillStyle = STONE.mid;
    if (n) c.fillRect(x, y, T, 3);
    if (e) c.fillRect(x + T - 3, y, 3, T);
    if (w) c.fillRect(x, y, 3, T);
    c.fillStyle = STONE.dark;
    if (n) c.fillRect(x, y, T, 1);
    if (e) c.fillRect(x + T - 1, y, 1, T);
    if (w) c.fillRect(x, y, 1, T);
    const notch = { inner_nw: [0, 0], inner_ne: [T - 3, 0], inner_sw: [0, T - 3], inner_se: [T - 3, T - 3] }[name];
    if (notch) { c.fillStyle = STONE.mid; c.fillRect(x + notch[0], y + notch[1], 3, 3); }
  }
  /** A temple wall's variant: the plain one nearly everywhere, each carved one once or twice along a wall. */
  const rareLook = (tx) => ({ 5: 1, 11: 2, 17: 3 }[(tx * 7) % 23] || 0);
  /** (prototype hill_stairs) What lies under a stair's picture where its ramp was: the plain face, or the hill's own ground (no rim runs under it). */
  const uncut = (p, tx, ty) => (/^ramp_n/.test(p.name) ? { ...p, name: "top", v: 0, row: 0 } : /^ramp_s/.test(p.name) ? { ...p, name: p.name.replace("ramp_s", "face"), v: p.row === 4 ? (tx * 3 + ty) & 7 : tx & 7, wide: null } : p);
  function hillPic(h, g) {
    STONE = /^temple/.test(h.name || "") ? SANDSTONE : h.name ? REDROCK : GREY;
    const T = g.T, pic = document.createElement("canvas");
    pic.width = (h.w + 1) * T; pic.height = (h.h + 1) * T; // (a row and a column more: the shadows under its south face and beside its east side)
    const c = pic.getContext("2d");
    const set = HG.cliffSetOf(g, h), has = (set && HG.CLIFF_READY[set]) || null;
    const waits = new Set(); // (pictures asked for that have not come yet)
    const img = (name) => { if (!has || !has.includes(name)) return null; const f = HG.cliffFile(set, name), im = want(f); if (!im) waits.add(f); return im || null; };
    if (set === "canyon") { // (Cíbola's ledges and rim: the canyon's low set, picked and drawn by its own drawer; the stand-in below until its sheets are in)
      const still = cn().ledge(c, g, h);
      if (!still) { pic.waits = null; return pic; }
      for (const f of still) waits.add(f);
    }
    const mine = (i) => (g.owner ? g.owner[i] === h.id : g.level[i] === h.lv);
    const cells = [], under = [];
    for (let ty = h.y0; ty < h.y0 + h.h; ty++) for (let tx = h.x0; tx < h.x0 + h.w; tx++) {
      const i = ty * g.cols + tx;
      if (g.kind[i] && mine(i)) { const p = hillParts.piece(tx, ty); cells.push([tx, ty, g.stairs && p && p.name ? uncut(p, tx, ty) : p]); }
      else if (g.level[i] > h.lv) under.push([tx, ty]); // (what stands on it: its own top runs on underneath, so an upper level comes out a step lighter)
    }
    // the shadows on the lower ground first: under a face's foot, and east of a side (never on a ramp or another face)
    const shS = img("shadow_s"), shE = img("shadow_e");
    const plain = (tx, ty) => { const k = g.kind[ty * g.cols + tx]; return k !== 2 && k !== 3 && k !== 4; };
    for (const [tx, ty, p] of cells) {
      const x = (tx - h.x0) * T, y = (ty - h.y0) * T;
      if (p.shadowS && plain(tx, ty + 1)) {
        if (shS) c.drawImage(shS, x, y + T);
        else { const sh = c.createLinearGradient(0, y + T, 0, y + T + 10); sh.addColorStop(0, "rgba(27, 20, 32, 0.5)"); sh.addColorStop(1, "rgba(27, 20, 32, 0)"); c.fillStyle = sh; c.fillRect(x, y + T, T, 10); }
      }
      if (p.shadowE && plain(tx + 1, ty)) {
        if (shE) c.drawImage(shE, x + T, y);
        else { c.fillStyle = "rgba(27, 20, 32, 0.28)"; c.fillRect(x + T, y, 4, T); }
      }
    }
    for (const [tx, ty] of under) cells.push([tx, ty, { ...HG.hillPiece(() => false, 1, tx, ty), under: true }]);
    for (const [tx, ty, p] of cells) {
      const x = (tx - h.x0) * T, y = (ty - h.y0) * T, lv = g.level[ty * g.cols + tx];
      const wide = p.wide ? img(p.wide.name) : null; // (a stair four tiles wide, where the set has one)
      if (wide) { c.drawImage(wide, p.wide.part * T, 0, T, T, x, y, T, T); continue; }
      let im = p.name ? img(p.name) : null;
      if (!im && p.name === "top") im = img("top_tint"); // (a set with one top tile only)
      const src = im && HG.pieceSource(p.name === "top" && im.width < 64 ? { ...p, v: 0 } : p);
      if (!im || !src) { standIn(c, x, y, T, p, tx, ty, lv); continue; }
      const n = Math.max(1, Math.floor(im.width / T)); // (how many variants its sheet holds: 4, the rampart's faces 8)
      const sx = p.row && !/_end_/.test(p.name) && /^face/.test(p.name) ? ((set === "temple" ? rareLook(tx) : p.v) % n) * T : src[0];
      c.drawImage(im, sx, src[1], T, T, x, y, T, T);
    }
    if (set === "temple" && h.name === "temple") { // (the carved spiral in the paving: once, on the lower terrace, east of the stair)
      const sp = img("top_spiral"), at = cells.filter(([tx, ty, p]) => p.name === "top" && tx > h.x0 + h.w * 0.72 && ty >= h.y0 + h.h - (h.face || 1) - 3).pop();
      if (sp && at) c.drawImage(sp, (at[0] - h.x0) * T, (at[1] - h.y0) * T);
    }
    for (const st of g.stairs || []) if (st.hill === h.id) { const f = stairFile(st.set, st.look), im = want(f); if (im) c.drawImage(im, (st.tx - h.x0) * T - 8, (st.ty - h.y0) * T); else waits.add(f); } // (prototype hill_stairs)
    pic.waits = waits.size ? [...waits] : null;
    return pic;
  }
  // Each hill's picture is put together when somebody comes near it (HILL_NEAR px round the creature: more than the largest
  // window shows), the next ones one a frame: all of an area's at once stopped a slow phone for a moment at the start.
  const HILL_NEAR = 400, HILL_NEXT = 640;
  // (`win`: what the window shows, {x, y, w, h, hidden: the arena isn't up yet}. A hill in it is worked over at once, the others, and all while it is hidden, a few ms a frame.)
  const HILL_MS = 3;
  function hills(adv, me = null, win = null) {
    const g = adv.high && adv.high.grid;
    if (!g || typeof document === "undefined") return;
    if (hillsOf !== g) { hillPics.clear(); hillsOf = g; hillParts = HG.hillPieces(g); } // (another area's hills: their pictures go)
    let made = false, worked = false;
    for (const h of g.hills) {
      const x0 = h.x0 * g.T, y0 = h.y0 * g.T, off = me ? Math.max(x0 - me.x, me.x - x0 - (h.w + 1) * g.T, y0 - me.y, me.y - y0 - (h.h + 1) * g.T) : 0;
      if (off > HILL_NEXT) { if (off > 2 * HILL_NEXT) hillPics.delete(h.id); continue; }
      let pic = hillPics.get(h.id); if (!pic) { if (off > HILL_NEAR && made) continue; made = true; }
      if (!pic || (pic.waits && pic.waits.every((f) => want(f)))) { pic = hillPic(h, g); hillPics.set(h.id, pic); } // (drawn with stand-ins while its pictures are on their way: once more when they have come)
      const soft = SOFT.get(g); // (prototype adv_ground_calm: the same hill in the soft ground's hand, softhill.js; made once)
      if (soft && soft.hill && !pic.waits) { if (!pic.soft) {
        if (!pic.work) pic.work = soft.hill(pic, { h, g, set: HG.cliffSetOf(g, h), kindOf: (tx, ty) => { const i = ty * g.cols + tx; return tx < 0 || ty < 0 || tx >= g.cols || ty >= g.rows || !g.kind[i] || g.level[i] < h.lv ? null : (hillParts.piece(tx, ty) || {}).name || "top"; } });
        const now = !win || (!win.hidden && x0 < win.x + win.w + 24 && y0 < win.y + win.h + 24 && x0 + (h.w + 1) * g.T > win.x - 24 && y0 + (h.h + 1) * g.T > win.y - 24);
        if (now || !worked) { const t0 = performance.now(); let r; do r = pic.work.next(); while (!r.done && (now || performance.now() - t0 < HILL_MS)); worked = true; if (r.done) { pic.soft = r.value; pic.work = null; if (pic.soft !== pic) pic.width = pic.height = 1; } }
      } } // (the picture it was made from is not drawn again)
      const im = pic.soft || pic, m = im.off || 0;
      ctx.drawImage(im, h.x0 * g.T - m, h.y0 * g.T - m);
    }
  }

  // ---------- the floors' ways up and down (prototype adv_floors) ----------
  // Each is a picture of its own by the area's look (advfloors.js LINK_ART: `stairs_down`, `hole`...; the dungeon's and the
  // Archive's begin with dungeon_ and archive_), asked for when first drawn. Until one is in, a STAND-IN drawn by code
  // shows: a stairway is a dark well in the floor with stone steps going down into it (or coming up into light); a drop
  // is a round black hole with a pale rim and a glint from below; its landing is a pool of pale light on the floor.
  // While the guardian is up the links are shut: a violet haze lies over each.
  function linkPic(name, art, x, y, now) {
    const img = want(FL.linkArt(name, art)), d = FL.LINK_ART[name];
    if (!img) return false;
    const n = Math.max(1, Math.round(img.width / d.w)), i = n > 1 && d.ms && !stillOn() ? Math.floor(now / d.ms) % n : 0;
    ctx.drawImage(img, i * d.w, 0, d.w, d.h, Math.round(x - d.w / 2), Math.round(y - d.h / 2), d.w, d.h);
    return true;
  }
  /** The soft light on the ground under what glows in a level with a second floor (advfloorlight.js `glows`). */
  const STAIRS = stairsDrawer({ ctx, want, still: stillOn });
  const floorLit = new Map();
  function floorGlows(list) {
    for (const g of list) {
      if (!(g.paint > 0)) continue; // (the ice stairs' own, still there when a picture is drawn a second time)
      const key = `${g.rgb}|${g.r}|${g.paint}`; let gr = floorLit.get(key); // (kept: the same ones every frame)
      if (!gr) { gr = ctx.createRadialGradient(0, 0, 0, 0, 0, g.r); if (floorLit.size > 60) floorLit.clear(); floorLit.set(key, gr);
      gr.addColorStop(0, `rgba(${g.rgb}, ${(g.paint * 0.75).toFixed(3)})`);
      gr.addColorStop(0.45, `rgba(${g.rgb}, ${(g.paint * 0.42).toFixed(3)})`);
      gr.addColorStop(1, `rgba(${g.rgb}, 0)`); }
      ctx.save();
      ctx.translate(g.x, g.y + 4); ctx.scale(1, 0.7);
      ctx.fillStyle = gr; ctx.fillRect(-g.r, -g.r, g.r * 2, g.r * 2);
      ctx.restore();
    }
  }
  function floorLinks(adv, now) {
    const fl = adv.floors, art = fl.art || "";
    if (fl.flights) { STAIRS.ground(fl, adv.area, now); floorGlows(fl.flights.filter((f) => f.dir === "up").map((f) => ({ x: (f.x0 + f.x1) / 2, y: f.mouth - 84, r: 70, rgb: adv.area === "grotto" ? STAIR_LIGHT.grotto.rgb : "251, 185, 84", paint: 0.34 }))); } // (prototype walk_stairs)
    for (const l of fl.links) {
      if (l.look || l.walk) continue; // (a cave's mouth, a doorway: Cíbola draws its own, advcanyon-draw.js)
      const p = fl.at === 0 ? l.up : l.down, look = FL.linkLook(l, fl.at, fl.up);
      if (!linkPic(look, art, p.x, p.y, now)) {
        if (l.kind === "stairs") {
          const w = 30, h = 22, x = Math.round(p.x - w / 2), y = Math.round(p.y - h / 2), down = look === "stairs_down";
          ctx.fillStyle = STONE.dark; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
          ctx.fillStyle = STONE.lip; ctx.fillRect(x, y, w, h);
          for (let s = 0; s < 5; s++) { // five steps, each darker the deeper it lies (going down), or lighter the higher (coming up)
            const k = down ? s / 4 : 1 - s / 4;
            ctx.fillStyle = rgba(STONE.dark, 0.25 + 0.7 * k); ctx.fillRect(x + 2, y + 1 + s * 4, w - 4, 4);
            ctx.fillStyle = rgba(STONE.shine, down ? 0.55 - 0.45 * k : 0.2 + 0.5 * (1 - k)); ctx.fillRect(x + 2, y + 1 + s * 4, w - 4, 1);
          }
          ctx.fillStyle = STONE.shine; // an arrowhead: which way these go
          const ax = x + w / 2, ay = down ? y + h - 5 : y + 3, d = down ? 1 : -1;
          ctx.fillRect(ax - 3, ay - d, 6, 1); ctx.fillRect(ax - 2, ay, 4, 1); ctx.fillRect(ax - 1, ay + d, 2, 1);
        } else if (look === "hole") {
          ctx.fillStyle = STONE.lip; ctx.beginPath(); ctx.ellipse(p.x, p.y, 29, 27, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = STONE.mid; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 26, 24, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#1b1420"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 23, 21, 0, 0, Math.PI * 2); ctx.fill();
          const tw = 0.25 + 0.2 * Math.sin(now / 600 + l.id);
          ctx.fillStyle = `rgba(199, 220, 208, ${tw.toFixed(2)})`; ctx.fillRect(Math.round(p.x) - 4, Math.round(p.y) + 6, 3, 1); ctx.fillRect(Math.round(p.x) + 5, Math.round(p.y) + 2, 2, 1);
        } else { // where a drop lands: light from the hole above
          ctx.fillStyle = "rgba(199, 220, 208, 0.13)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(199, 220, 208, 0.12)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (fl.shut && look !== "hole_light" && !linkPic(l.kind === "stairs" ? "stairs_shut" : "hole_shut", art, p.x, p.y, now)) { // the fog holds it shut
        ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + 0.12 * Math.sin(now / 400 + l.id)).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, l.kind === "stairs" ? 21 : 27, l.kind === "stairs" ? 15 : 24, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /** Each Waystone's slab in view: the last of the ground, so it lies under every warning, whoever walks over it and the
   * stone itself. (Until 2026-12-25 it was drawn with what stands: with the battle's lighting off, over the warnings.) */
  function slabs(v, now, seen) {
    for (const t of (v.adv && v.adv.things) || []) {
      if (t.kind !== "waystone" || t.way || t.hidden || !seen(t.x - 72, t.y - 24, t.x + 72, t.y + 25)) continue;
      const slab = want("adventure/things/waystone_base.png");
      const lay = () => ctx.drawImage(slab, t.awake ? 144 : 0, 0, 144, 49, Math.round(t.x) - 72, Math.round(t.y) - 24, 144, 49);
      if (slab && !DRESS.slab(v, t, lay)) lay(); // (the Tide leviathan's water stands over part of it)
      DRESS.ground(v, now, t); // (Blank Page's gaps and the Ifrit's vents show on the stone too)
    }
  }
  /** The ground layer, under everything that stands: moss rings, ink puddles, bramble trails. */
  function ground(v, now, win = null) {
    if (!foesAsked) askFoes();
    const adv = v.adv;
    if (!adv) return;
    if (adv.canyon) cn().ground(adv, now, calmNow(), v);
    if (adv.high) hills(adv, v.me, win);
    STONE = GREY;
    if (adv.hint) hintGround(ctx, adv.hint, now, want); // (prototype boss_hints)
    if (adv.glows) floorGlows(adv.glows);
    if (adv.floors) floorLinks(adv, now);
    if (adv.hazard) hz().ground(adv.hazard, now);
    if (adv.home) homeGround(ctx, adv.home, now, want);
    if (adv.fork) forkGround(ctx, adv, now, want);
    if (adv.ride) rideWagon(ctx, adv.ride, now, want, false);
    if (adv.place) placeGround(ctx, adv.place, now, want, v.me, adv); // (prototype adv_boss_places)
    SILAT.ground(v); DRESS.ground(v, now);
    if (WORLD && v.me) WDRAW.ground(ctx, adv, v.me, now, want);
    if (crew) crew.ground(adv, v.me, now, calmNow());
    for (const t of adv.things) { const d = secretDraw(t); if (d && d.layer === "under") d.draw(ctx, t, now, want); }
    const trail = want("battle/terrain/decal_ink_trail.png"); // an Inkling's drips, ending in a blot under a satchel
    for (const p of adv.trails || []) {
      if (trail) ctx.drawImage(trail, p.v * 16, 0, 16, 16, p.x - 8, p.y - 8, 16, 16);
      else { ctx.fillStyle = rgba(R64.inkPool, 0.7); ctx.fillRect(p.x - 2, p.y - 1, 4, 3); }
    }
    const log = want("battle/terrain/prop_floating_log.png"); // logs floating down the river (under the bridges), bobbing
    for (const g of adv.logs || []) {
      const fi = Math.floor((now + g.id * 170) / 450) % 2;
      if (log) ctx.drawImage(log, fi * 32, 0, 32, 16, Math.round(g.x - 16), Math.round(g.y - 8), 32, 16);
      else { ctx.fillStyle = "#6e4c30"; ctx.fillRect(Math.round(g.x - 14), Math.round(g.y - 4), 28, 8); }
    }
    for (const c of adv.crossings || []) { if (PLANKS && PLANKS(ctx, c)) continue; // footbridges (a rocking frame), the log bridge, big lily pads (tipping left or right)
      const [file, w, h, fi] = c.kind === "pad" ? ["lily_pad_big", 24, 16, c.tip < 0 ? 1 : c.tip > 0 ? 2 : 0]
        : c.kind === "bridge_v" ? ["footbridge_v", 16, 48, c.rock ? 1 : 0] : c.kind === "log" ? ["log_bridge", 64, 16, 0] : ["footbridge", 48, 16, c.rock ? 1 : 0];
      const img = want(`battle/terrain/prop_${file}.png`);
      if (img) ctx.drawImage(img, fi * w, 0, w, h, Math.round(c.x - w / 2), Math.round(c.y - (c.kind === "log" ? 7 : h / 2)), w, h); // (the log's walkable top: rows 3-11)
      else { ctx.fillStyle = c.kind === "pad" ? R64.moss : "#966c6c"; ctx.fillRect(Math.round(c.x - w / 2), Math.round(c.y - h / 2), w, h); }
    }
    for (const t of adv.things) { // a fairy ring: plain moss while its Puffcap keeps it, glowing teal once it heals (48x32 cells)
      if (t.kind !== "fairy") continue;
      const img = want("battle/terrain/decal_fairy_ring.png");
      if (img) ctx.drawImage(img, t.open ? 48 : 0, 0, 48, 32, Math.round(t.x) - 24, Math.round(t.y) - 16, 48, 32);
      else { ctx.strokeStyle = rgba(t.open ? R64.tealHi : R64.mossHi, 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r, t.r * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); }
      if (t.open) { ctx.fillStyle = rgba(R64.tealPale, 0.08 + 0.05 * Math.sin(now / 400)); ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r, t.r * 0.6, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    const time = adv.time || 0;
    for (const r of adv.rings) { // a Puffcap's moss ring: a soft wash ringed with tufts (teal: the one that heals you)
      const tuft = want(`adventure/fx/${r.mine ? "moss_tuft_mine" : "moss_tuft"}.png`);
      ctx.save();
      ctx.fillStyle = rgba(r.mine ? R64.tealHi : R64.moss, (tuft ? 0.14 : 0.22) + 0.05 * Math.sin(now / 300));
      ctx.strokeStyle = rgba(r.mine ? R64.tealPale : R64.mossHi, 0.7);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.fill(); if (!tuft) ctx.stroke();
      ctx.restore();
      if (tuft) {
        const n = Math.max(6, Math.round((Math.PI * 2 * r.r) / 13));
        for (let i = 0; i < n; i++) { const ang = (i / n) * Math.PI * 2; ctx.drawImage(tuft, ((i + r.id) % 4) * 16, 0, 16, 16, Math.round(r.x + Math.cos(ang) * r.r) - 8, Math.round(r.y + Math.sin(ang) * r.r) - 12, 16, 16); }
      }
    }
    const pool = want("adventure/fx/ink_puddle.png");
    for (const p of adv.puddles) { // an Inkling's puddle: the splash, wet (a violet glint now and then), drying at the end
      if (pool) {
        const age = time - (p.at ?? time), left = p.until - time;
        const fi = left < 0.6 ? 3 : age < FRAME / 1000 ? 0 : Math.floor((now + p.id * 300) / 700) % 3 === 2 ? 2 : 1;
        ctx.drawImage(pool, fi * 32, 0, 32, 32, Math.round(p.x) - 16, Math.round(p.y) - 12, 32, 32);
        continue;
      }
      ctx.fillStyle = rgba(R64.inkPool, 0.75);
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, p.r, p.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba(R64.violet, 0.35);
      ctx.fillRect(Math.round(p.x - p.r / 3), Math.round(p.y + 1), 3, 1);
    }
    const piece = want("adventure/fx/bramble.png"), wither = want("adventure/fx/bramble_wither.png");
    for (const b of adv.brambles) { // a Thornhog's roll: a bramble every 7 px on soil, crumbling in its last moments
      const len = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), n = Math.max(1, Math.floor(len / 7));
      const going = b.until - time < 0.36 ? Math.min(2, Math.floor((0.36 - (b.until - time)) / 0.12)) : -1;
      const age = time - (b.at ?? -9);
      for (let i = 0; i <= n; i++) {
        const k = i / n, x = Math.round(b.x0 + (b.x1 - b.x0) * k), y = Math.round(b.y0 + (b.y1 - b.y0) * k);
        const mark = b.marks ? b.marks[i] || "b" : "b"; // (the ground under it, advbattle.js brambleMarks: no bramble on water or stone)
        if (mark === "-") continue;
        if (mark === "w") { // water: a ring of ripples where it rolled through, gone in a moment
          if (age > 1.2) continue;
          ctx.strokeStyle = rgba(R64.tealPale, 0.6 * (1 - age / 1.2)); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(x, y, 3 + age * 5, (3 + age * 5) * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
          continue;
        }
        if (mark === "s") { // stone, floors, sand: a scuff of its spines, fading at the end
          if (i % 2) continue;
          ctx.fillStyle = rgba(R64.ink, 0.45 * (going >= 0 ? 0.5 : 1));
          ctx.fillRect(x - 2, y, 2, 1); ctx.fillRect(x + 1, y - 1, 2, 1);
          continue;
        }
        if (going >= 0 && wither) { ctx.drawImage(wither, going * 16, 0, 16, 16, x - 8, y - 12, 16, 16); continue; }
        if (piece) { ctx.drawImage(piece, ((i + b.id) % 4) * 16, 0, 16, 16, x - 8, y - 12, 16, 16); continue; }
        ctx.fillStyle = R64.bramble; ctx.fillRect(x - 2, y - 2, 4, 3);
        ctx.fillStyle = (i % 2) ? R64.brambleHi : "#676633"; ctx.fillRect(x - 1 + (i % 3) - 1, y - 3, 2, 1);
      }
    }
    for (const c of adv.clouds || []) { // a foe's cloud (slows the moves): a grey wash with drifting puffs, thinning as it ends
      const fade = Math.min(1, (c.until - time) / 0.6);
      ctx.fillStyle = rgba(R64.grey, 0.22 * fade);
      ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + now / 2400 + c.id, rr = c.r * 0.55;
        ctx.fillStyle = rgba(i % 2 ? R64.grey : R64.sand, 0.3 * fade);
        ctx.beginPath(); ctx.arc(Math.round(c.x + Math.cos(ang) * rr), Math.round(c.y + Math.sin(ang) * rr * 0.7), c.r * 0.3, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const fi of [...(adv.fires || []), ...(adv.patches || []).map((q) => ({ ...q, mine: true }))]) { // fire on the ground (a foe's; an item's, teal-edged: it burns foes): a scorched patch with flickering tongues
      const fade = Math.min(1, (fi.until - time) / 0.5);
      ctx.fillStyle = rgba(R64.inkPool, 0.45 * fade);
      ctx.beginPath(); ctx.ellipse(fi.x, fi.y, fi.r, fi.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      if (fi.mine) { ctx.strokeStyle = rgba(R64.tealHi, 0.6 * fade); ctx.lineWidth = 1; ctx.stroke(); }
      const n = Math.max(3, Math.round(fi.r / 5));
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + fi.id, rr = fi.r * (0.3 + ((i * 37) % 10) / 16);
        const fx0 = Math.round(fi.x + Math.cos(ang) * rr), fy0 = Math.round(fi.y + Math.sin(ang) * rr * 0.6);
        const tall = 3 + ((Math.floor(now / 110) + i) % 3);
        ctx.fillStyle = rgba((Math.floor(now / 110) + i) % 2 ? R64.gold : R64.orange, fade);
        ctx.fillRect(fx0 - 1, fy0 - tall, 2, tall);
      }
    }
    for (const p of (adv.combos && adv.combos.patches) || []) coatPatch(p, now); // (prototype adv_combos)
    for (const l of adv.lights || []) { // (prototype adv_jump, the Lamplighter's wick) a light left where it landed: a warm pool on the ground, a small flame in its middle; a foe standing in it is dazzled
      const k = l.k * (0.9 + 0.1 * Math.sin(now / 160 + l.id));
      ctx.fillStyle = rgba(R64.gold, 0.16 * k);
      ctx.beginPath(); ctx.ellipse(l.x, l.y, l.r, l.r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba(R64.gold, 0.14 * k);
      ctx.beginPath(); ctx.ellipse(l.x, l.y, l.r * 0.55, l.r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba(R64.gold, 0.5 * k); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(l.x, l.y, l.r, l.r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
      const fx0 = Math.round(l.x), fy0 = Math.round(l.y), tall = 3 + (Math.floor(now / 130 + l.id) % 2);
      ctx.fillStyle = rgba(R64.orange, k); ctx.fillRect(fx0 - 1, fy0 - tall, 2, tall);
      ctx.fillStyle = rgba(R64.gold, k); ctx.fillRect(fx0 - 1, fy0 - tall + 1, 1, tall - 1);
    }
  }

  /** Over the props and creatures: fireflies, the Page wisps' paper darts in flight, the great falls' spray and its
   * rainbow. */
  function fx(v, now, calm = false) {
    const adv = v.adv;
    if (!adv) return;
    if (WORLD && v.me) WDRAW.over(ctx, adv, v.me, now);
    for (const m of (adv.combos && adv.combos.mists) || []) drawSteam(ctx, m, now, calm); // (prototype adv_combos)
    RIG.fx(v, now); SILAT.fx(v); DRESS.fx(v, now);
    const fly = want("adventure/fx/firefly.png");
    if (fly) adv.glow.forEach((g, i) => { // (a few at a time: each drifts in a slow loop and rests unlit for a while; still, lit, with reduce motion)
      const ph = i * 2.39, cyc = (now / 1000 + ph * 3) % 14;
      if (!calm && cyc > 9) return;
      const x = calm ? g.x : g.x + Math.cos(now / 2300 + ph) * 14 + Math.sin(now / 900 + ph) * 3;
      const y = calm ? g.y - 8 : g.y - 8 + Math.sin(now / 1700 + ph) * 8;
      ctx.drawImage(fly, (calm ? 2 : Math.floor(now / FRAME + i) % 4) * 4, 0, 4, 4, Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    });
    const dart = want("adventure/fx/paper_dart.png");
    for (const z of v.zones || []) { // (a fan of darts flies the length of each line once it lands)
      if (z.move !== "paper_cuts" || z.kind !== "line" || !z.landed) continue;
      const k = (z.t - z.warn) / 0.3;
      if (k > 1) continue;
      const x = z.x + z.dx * z.len * k, y = z.y + z.dy * z.len * k;
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.atan2(z.dy, z.dx));
      if (dart) ctx.drawImage(dart, (calm ? 0 : Math.floor(now / FRAME) % 2) * 8, 0, 8, 8, -4, -4, 8, 8);
      else { ctx.fillStyle = R64.sand; ctx.fillRect(-4, -1, 8, 2); }
      ctx.restore();
    }
    const arming = adv.redGround ? "rgba(255, 255, 255, 0.9)" : rgba(R64.red, 0.8); // (red is lost on red ground: Cíbola's is white)
    const armLine = () => { if (PLANKS) { ctx.lineWidth = 3; ctx.strokeStyle = rgba(R64.ink, 0.75); ctx.stroke(); } ctx.lineWidth = 1; ctx.strokeStyle = arming; ctx.stroke(); }; // (new_ground: over a thin dark rim, as every warning)
    for (const z of v.zones || []) { // a foe's orb: a glowing ball in its element's colour, drifting after the creature
      if (z.kind !== "orb" || z.waiting) continue;
      if (SHOTS && SHOTS.has(z.element)) { // (in the air it is its picture alone, as wide as what strikes; while it still gathers, the thin line closes in on it)
        const m = v.me || z, dx = m.x - z.x, dy = m.y - HIT_UP - z.y; SHOTS.shot(ctx, { id: z.id, element: z.element, x: z.x, y: z.y - 8, dx, dy, up: HIT_UP + 8 }, now); // (8 px off the ground; the shadow lies where it strikes)
        if (!z.landed) { ctx.beginPath(); ctx.arc(Math.round(z.x), Math.round(z.y), z.r + 5 - 3 * z.warnT, 0, Math.PI * 2); armLine(); }
        continue;
      }
      ctx.beginPath(); ctx.arc(Math.round(z.x), Math.round(z.y), z.r + 8, 0, Math.PI * 2); armLine(); // (how near it strikes: advbattle.js zonesTick counts 8 px for the creature)
      const fam = FOE_FX ? familyOf(z.move) : null, fly = fam && FLY.has(fam) ? strip(fxFile(fam, "fly")) : null; // its own flying shot, once drawn (advfoefx.js)
      if (fly) {
        const k = Math.floor(now / 90) % fly.n;
        ctx.drawImage(fly.img, k * fly.size, 0, fly.size, fly.size, Math.round(z.x - fly.size / 2), Math.round(z.y - fly.size / 2), fly.size, fly.size);
        if (!z.landed) { ctx.beginPath(); ctx.arc(Math.round(z.x), Math.round(z.y), z.r + 5 - 3 * z.warnT, 0, Math.PI * 2); armLine(); } // (still arming)
        continue;
      }
      const col = ELEMENT[z.element] || R64.violet, pulse = 0.5 + 0.5 * Math.sin(now / 90);
      const x = Math.round(z.x), y = Math.round(z.y);
      ctx.fillStyle = rgba(col, 0.25 + 0.15 * pulse);
      ctx.beginPath(); ctx.arc(x, y, z.r + 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = R64.ink;
      ctx.beginPath(); ctx.arc(x, y, z.r * 0.7 + 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, z.r * 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 2, y - 2, 2, 2);
      if (!z.landed) { ctx.beginPath(); ctx.arc(x, y, z.r + 5 - 3 * z.warnT, 0, Math.PI * 2); armLine(); } // (still arming)
    }
    if (SHOTS) SHOTS.rest(ctx, now); // (one that has hit, or is spent: its burst)
    if (crew) crew.fx(adv, now, calm, SHOTS);
    const f = adv.falls;
    if (!f) return;
    const bow = want("adventure/fx/rainbow.png"), spray = want("adventure/fx/spray.png");
    if (bow) ctx.drawImage(bow, Math.round(f.x) + 44 - 32, Math.round(f.y) + 34 - 32); // (by day, in the spray over the pool, beside the falls, not over the cave)
    if (spray) for (const [dx, off] of [[-14, 0], [0, 2], [14, 4]]) ctx.drawImage(spray, (calm ? off : (Math.floor(now / FRAME) + off) % 6) * 32, 0, 32, 32, Math.round(f.x + dx) - 16, Math.round(f.y) - 18, 32, 32);
  }

  /** Each standing thing, in its place among the props and creatures (livebattle-ui sorts them by y). */
  function things(v, put, seen) {
    const adv = v.adv;
    if (!adv) return;
    for (const t of adv.things) {
      if (t.kind === "fairy" || t.kind === "falls" || t.hidden) continue;
      const d = secretDraw(t);
      if (d && d.layer !== "things") continue; // (drawn with the ground)
      if (d || seen(t.x - 24, t.y - 56, t.x + 24, t.y + 8)) put(t.y, 11, t); // (a chain's markers spread wide: always sorted in)
    }
    if (adv.canyon) cn().things(adv, put, seen);
    if (adv.floors && adv.floors.flights) STAIRS.stand(adv.floors, (y, o) => put(y, 15, o));
    rimsOn = !!(adv.redGround && adv.redGround.rims);
    foeRim = adv.foeRim || 0;
    darkHere = adv.darkHere || null;
    if (WORLD && v.me) for (const o of WDRAW.extras(adv, v.me, performance.now())) put(o.y, 11, o);
    if (crew) crew.things(adv, put, seen);
    DRESS.things(v, put, seen);
    if (adv.study && seen(adv.study.win.x - 120, adv.study.win.y - 100, adv.study.win.x + 120, adv.study.win.y + 8)) studyThings(adv.study, adv.ending, put); // (prototype last_ending)
    for (const d of adv.drops) if (seen(d.x - 8, d.y - 16, d.x + 8, d.y + 4)) put(d.y, 12, d);
    for (const n of adv.nests || []) if (seen(n.x - 24, n.y - 64, n.x + 24, n.y + 8)) put(n.y + 0.5, 13, n); // (just after its tree)
    for (const f of adv.foes) { const s = (f.size || 32) / 2 + 8; if (seen(f.x - s, f.y - s * 2, f.x + s, f.y + 8)) put(f.y, 10, f); }
  }
  function drawThing(k, o, now, v) {
    if (k === 10) foe(o, now, v);
    else if (k === 11) thing(o, now, v);
    else if (k === 12) drop(o, now);
    else if (k === 13) nest(o);
    else if (k === 15) STAIRS.draw(o, now);
  }
  /** A paper nest in its willow (still, shaking) with the pages pinned to the trunk; fallen, at the tree's foot. */
  function nest(n) {
    const x = Math.round(n.x), y = Math.round(n.y);
    const pin = want("battle/terrain/decal_pinned_page.png");
    if (pin) for (const p of n.pages || []) ctx.drawImage(pin, p.v * 8, 0, 8, 8, x - 4 + p.dx, y - 18 + p.dy, 8, 8); // (on the trunk)
    const img = want("battle/terrain/prop_paper_nest.png");
    if (!img) return;
    if (n.state === "fallen") ctx.drawImage(img, 48, 0, 24, 24, x + 2, y - 18, 24, 24);
    else ctx.drawImage(img, n.state === "shaking" ? 24 : 0, 0, 24, 24, x - 12, y - 64 + 8, 24, 24); // (in the canopy: the willow's top-left + 12, 8)
  }

  /** The ring on the ground under the foe the player's attacks go at (prototype adventure_target): gold, with a dark
   * edge so it reads on sand and snow alike, and four short ticks at its sides; it stays still (reduce motion too). */
  function aimRing(x, y, rx) {
    const ry = Math.max(4, Math.round(rx * 0.38));
    ctx.save();
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(46, 34, 47, .75)";
    ctx.beginPath(); ctx.ellipse(x, y + 1, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = R64.gold;
    ctx.beginPath(); ctx.ellipse(x, y + 1, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = R64.gold;
    for (const [dx, dy, w, h] of [[-rx - 5, -1, 5, 3], [rx, -1, 5, 3], [-1, -ry - 4, 3, 4], [-1, ry + 2, 3, 4]]) ctx.fillRect(x + dx, y + 1 + dy, w, h);
    ctx.restore();
  }
  /** With the ring: a gold arrow pointing down at the foe, its tip at `y` (over its health bar, so nothing hides it). */
  function aimArrow(x, y) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = "rgba(46, 34, 47, .85)";
    for (let r = 0; r < 6; r++) ctx.fillRect(x - 6 + r, y - 7 + r, 13 - 2 * r, 2);
    ctx.fillStyle = R64.gold;
    for (let r = 0; r < 5; r++) ctx.fillRect(x - 4 + r, y - 6 + r, 9 - 2 * r, 1);
  }
  // On red ground (Cíbola, advareas `redGround`) small red, orange and violet things sink into the floor by day and
  // at dusk, so the loose letters and the red and orange foes wear a thin pale rim there. A strip's rimmed copy is made
  // once: its shape in white, one pixel out to each side, under the strip itself; each frame is 2 px bigger.
  const rims = new WeakMap();
  function rimmed(art) {
    let r = rims.get(art.img);
    if (r === undefined) {
      r = null;
      try {
        const s = art.size, w = art.n * (s + 2), mk = () => { const c = document.createElement("canvas"); c.width = w; c.height = s + 2; return c; };
        const shape = mk(), g = shape.getContext("2d"), out = mk(), o = out.getContext("2d");
        for (let i = 0; i < art.n; i++) g.drawImage(art.img, i * s, 0, s, s, i * (s + 2) + 1, 1, s, s);
        o.drawImage(shape, 0, 0);
        g.globalCompositeOperation = "source-in"; g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, s + 2);
        o.globalCompositeOperation = "destination-over"; o.globalAlpha = 0.85;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.drawImage(shape, dx, dy);
        r = out;
      } catch { r = null; } // (no canvas to make it on: the strip as it is)
      rims.set(art.img, r);
    }
    return r;
  }
  // The enemies' new pictures on dark ground (foerim.js): a thin light-blue rim, the picture itself untouched. It never
  // comes and goes more than once in 0.9 s (rimWatch).
  const ONE = [[0, 0, 0]], SWARM = [[1, 7, -8], [0, -9, -3], [2, 3, 2]], watch = new Map(), linedBy = new Map();
  let darkHere = null; // (this frame: whether the ground at x, y is dark; the screen says)
  function rimFor(f, now) {
    if (!darkHere || !(RIMMED.has(f.kind) || ALWAYS.has(f.kind))) return null;
    if (!watch.has(f.id)) { if (watch.size > 200) watch.clear(); watch.set(f.id, rimWatch()); }
    return watch.get(f.id)(darkHere(f.x, f.y) ? 0 : 255, now) ? `rgb(${RIM})` : ALWAYS.has(f.kind) ? R64.ink : null;
  }
  /** A strip with that rim round every frame, each frame 2 px bigger. Made once a colour. */
  function lined(art, colour) {
    const key = `${art.img.src || ""}|${colour}`, old = linedBy.get(key);
    if (old && old.img === art.img) return old.c;
    let c = null;
    try {
      const s = art.size, mk = () => Object.assign(document.createElement("canvas"), { width: art.n * (s + 2), height: s + 2 }), shape = mk(), g = shape.getContext("2d");
      for (let i = 0; i < art.n; i++) for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(art.img, i * s, 0, s, s, i * (s + 2) + dx, dy, s, s);
      g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, shape.width, s + 2);
      g.globalCompositeOperation = "source-over";
      for (let i = 0; i < art.n; i++) g.drawImage(art.img, i * s, 0, s, s, i * (s + 2) + 1, 1, s, s);
      c = shape;
    } catch { /* (no canvas to make it on: the strip as it is) */ }
    linedBy.set(key, { img: art.img, c });
    return c;
  }
  /** Whether a foe's own colour is a red or an orange (its row's `look.fill`): the ones a red floor swallows. */
  const warmly = new Map();
  function warm(kind) {
    if (!warmly.has(kind)) {
      const hex = ((FOES[kind] || {}).look || {}).fill || "", r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
      const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b), hue = !d ? -1 : (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
      warmly.set(kind, hue >= 0 && (hue <= 30 || hue >= 340) && d / mx >= 0.5 && mx >= 0.5);
    }
    return warmly.get(kind);
  }
  let foeRim = 0; // (this frame, in a dark level with a second floor: how strong the pale line round a foe is; advfloorlight.js)
  let rimsOn = false; // (this frame: on red ground, not at night; set as the things are sorted in)
  function shadow(x, y, rx, ry = rx * 0.3) {
    ctx.fillStyle = "rgba(20, 10, 38, .4)";
    ctx.beginPath(); ctx.ellipse(Math.round(x) + 1, Math.round(y) + 1, rx, Math.max(2, ry), 0, 0, Math.PI * 2); ctx.fill();
  }

  /** A foe: its own picture when drawn (else a stand-in shape in its colours), fog-glazed violet eyes, its warning
   * crouch, its level and health once it is the one being fought. Beaten: a local fades running home, a making bursts. */
  function foe(f, now, v) {
    const x = Math.round(f.x), y = Math.round(f.y);
    if (drawnAs(f) && !(DRESS.turning && f.boss && (f.leaving || (f.fin && (f.fin.worn != null || f.fin.up != null))))) { silat(f, now, v); return; } // (beaten or stunned she is herself again: her new pictures)
    if (f.hidden && RIG.eyesOnly(f, now, v)) return;
    if (f.hidden && dressOf(f)) return; // (under the water that is still coming in)
    if (f.hidden) { mound(f, now); return; } // (burrowed or still: only a hint of it shows)
    if (f.boss || dressOf(f)) { guardian(f, now, v); return; } // (the Nasnas's fog half is drawn as the other is)
    const info = FOES[f.kind] || {};
    const size = f.size || 32;
    const drawn = newArt(f), tall = drawn ? drawn.top : size; // (how high its picture reaches: its bar and marks go over that)
    const lift = (f.fly ? 10 + Math.round(Math.sin(now / 260 + f.id) * 2) : 0) + (f.hop || 0);
    // Beaten: a leave strip plays across the foe's last moment when it is drawn; without one, a making bursts into
    // letters and a local fades as it runs home.
    if (!f.leaving) askLeave(f);
    const leaveArt = f.leaving ? strip(`adventure/foes/${f.kind}/leave.png`) : null;
    if (f.leaving && f.fell && !RIG.has(f)) { // (prototype adv_finishers: struck down by a finishing blow, it is thrown)
      shadow(x, y, size * 0.32 * (1 - f.leaveT));
      const art = strip(`adventure/foes/${f.kind}/hurt.png`) || strip(`adventure/foes/${f.kind}/idle.png`);
      if (art) FIN.thrown(f, art, x, y - lift);
      else FIN.around(f, x, y - lift, () => { ctx.globalAlpha = 1 - f.leaveT; ctx.translate(x, y - lift); placeholder(f, info, size, now); });
      return;
    }
    if (f.leaving && f.making && !leaveArt) { burst(f, now); return; }
    if (f.engaged && !f.leaving && v && v.adv && v.adv.target) aimRing(x, y, Math.max(16, Math.round(size * 0.55)));
    if (RIG.has(f)) { if (f.leaving && f.fell) FIN.around(f, x, y, () => rigFoe(f, x, y, now, v)); else rigFoe(f, x, y, now, v); return; }
    ctx.save();
    if (f.leaving) ctx.globalAlpha = leaveArt ? Math.min(1, (1 - f.leaveT) / 0.3) : 1 - f.leaveT;
    else if (f.mark === "faded") ctx.globalAlpha = 0.35 + 0.1 * Math.sin(now / 160); // (a Dusk crown between its attacks)
    if (f.coat && !f.leaving) pool(x, y, size * 0.44, f.coat); // (prototype adv_combos)
    if (f.mark === "statue" && !f.leaving && !drawn) ctx.filter = "grayscale(1) brightness(0.8)"; // (a gargoyle keeping still)
    shadow(x, y, size * 0.32);
    const warnEnd = f.act ? f.act.warnEnd || 0.8 : 0;
    const warning = !!f.act && f.act.t < warnEnd;
    const anim = f.leaving ? "leave" : f.hurt ? "hurt" : f.act ? (warning ? "warn" : "attack") : f.moving ? "move" : "idle";
    const own = leaveArt || (drawn && !stripsOf(f.kind).includes(anim) ? null : strip(`adventure/foes/${f.kind}/${anim}.png`)); // its own strip, or idle in its place
    const art = own || (anim !== "idle" ? strip(`adventure/foes/${f.kind}/idle.png`) : null);
    const crouch = warning ? Math.round(Math.sin(now / 45) * 1) : 0;
    ctx.translate(x + crouch, y - lift);
    if (f.face > 0) ctx.scale(-1, 1);
    if (f.fin && f.fin.worn != null && !f.leaving) slump(now, f.id);
    if (art) {
      // idle and move loop; the others play once across their own moment: the warning, the strike after it, the
      // flinch, the leaving.
      const once = anim === "leave" ? f.leaveT : anim === "hurt" ? f.hurtT || 0 : anim === "warn" ? f.act.t / warnEnd
        : anim === "attack" ? (f.act.t - warnEnd) / Math.max(0.01, 1 - warnEnd) : null;
      const i = once === null || !own ? Math.floor(now / 150) % art.n : Math.min(art.n - 1, Math.max(0, Math.floor(once * art.n)));
      const rim = rimsOn && !f.leaving && warm(f.kind) ? rimmed(art) : null;
      if (foeRim && !rim && !f.leaving) { const a = ctx.globalAlpha; ctx.globalAlpha = a * foeRim; ctx.drawImage(outlineOf(art.img, art.n), i * (art.size + 2), 0, art.size + 2, art.size + 2, -Math.round(art.size / 2) - 1, -art.size + 1, art.size + 2, art.size + 2); ctx.globalAlpha = a; }
      const line = drawn && !rim && !f.leaving ? rimFor(f, now) : null;
      const pics = drawn && ALWAYS.has(f.kind) ? SWARM : ONE; // (the mites: three of them, as their name says, over the ground one's hit covers)
      if (line || pics !== ONE) {
        const row = line ? lined(art, line) : null;
        for (const [k, dx, dy] of pics) {
          const j = once === null || !own ? (i + k) % art.n : i;
          if (row) ctx.drawImage(row, j * (art.size + 2), 0, art.size + 2, art.size + 2, dx - Math.round(art.size / 2) - 1, dy - art.size + 1, art.size + 2, art.size + 2);
          else ctx.drawImage(art.img, j * art.size, 0, art.size, art.size, dx - Math.round(art.size / 2), dy - art.size + 2, art.size, art.size);
        }
      } else if (rim) ctx.drawImage(rim, i * (art.size + 2), 0, art.size + 2, art.size + 2, -Math.round(art.size / 2) - 1, -art.size + 1, art.size + 2, art.size + 2);
      else ctx.drawImage(art.img, i * art.size, 0, art.size, art.size, -Math.round(art.size / 2), -art.size + 2, art.size, art.size);
    } else placeholder(f, info, size, now);
    ctx.restore();
    if (f.hurt && !f.leaving) { ctx.fillStyle = "rgba(255, 255, 255, .35)"; ctx.beginPath(); ctx.arc(x, y - size / 2 - lift, size * 0.3, 0, Math.PI * 2); ctx.fill(); }
    if (f.dizzy) stars(x, y - tall - lift + 4, now);
    if (f.dazed && !f.leaving) dazzle(x, y - tall - lift - 2, now); // (the Lamplighter's wick: its next attack will miss)
    else if (f.confused) stars(x, y - tall - lift + 4, now, "confused"); // (muddled, prototype adv_status: the letter ring)
    if (f.burning) { ctx.fillStyle = Math.floor(now / 90) % 2 ? "#f9c22b" : "#fb6b1d"; ctx.fillRect(x - 2, y - tall - lift + 6, 3, 4); }
    heads.set(f.id, { x: x + 24, mid: x, y: y - tall - lift + 4, now }); // (where its head and bar are: the small cards keep clear of them)
    if (f.coat && !f.leaving) { drips(x, y - lift, size, f, now); foeCoat(x - 19, y - tall - lift - 1, f.coat, now, f, x + 14, y - tall - lift - 1); } // (prototype adv_combos)
    const over = f.fin && f.fin.worn != null && !f.leaving ? FIN.skull(x, y - tall - lift - 2, f, now) : 0; // (the skull; a crown sits on it, the arrow over both)
    const put = over ? FIN.late : (draw) => draw();
    if (f.elite && !f.leaving) put(() => crown(x, y - tall - lift - (over || (f.engaged ? 8 : 2)), now, f.tint));
    if (f.mark && !f.leaving) mark(f, x, y - lift, tall, now, drawn);
    if (!over && (f.engaged || (f.fin && f.hp < f.max)) && !f.leaving) bar(x, y - tall - lift - 2, f, info.family === "making" ? R64.violet : R64.mossHi);
    if (f.engaged && !f.leaving && v && v.adv && v.adv.target) put(() => aimArrow(x, y - tall - lift - (over ? over + (f.elite ? 10 : 3) : f.elite ? 20 : 10)));
  }
  /** The Si'lat in your shape, and her bush: the same marks over both, so only looking closely tells them apart. */
  function silat(f, now, v) {
    const x = Math.round(f.x), y = Math.round(f.y), aimed = f.engaged && !f.leaving && v && v.adv && v.adv.target, worn = !!f.fin && f.fin.worn != null;
    if (f.leaving) ctx.globalAlpha = Math.max(0, 1 - f.leaveT);
    if (aimed) aimRing(x, y, 20);
    const top = y - FIN.stunned(f, now, x, y, true, () => SILAT.foe(f, now, shadow));
    ctx.globalAlpha = 1;
    if (f.leaving || f.hidden) return;
    const over = worn ? FIN.skull(x, top - 2, f, now, { w: 32 }) : 0; if (!worn) bar(x, top - 6, f, R64.red, 40);
    if (aimed) { if (worn) FIN.late(() => aimArrow(x, top - 6 - over)); else aimArrow(x, top - 14); }
  }
  /** A foe built from parts (advboss-draw.js draws it), with the marks every foe wears over its head. */
  function rigFoe(f, x, y, now, v) {
    const worn = !!f.fin && f.fin.worn != null, size = f.size || 48;
    if (f.coat && !f.leaving) pool(x, y, size * 0.4, f.coat); // (prototype adv_combos)
    const stood = y - FIN.stunned(f, now, x, y, false, () => RIG.foe(f, now, v)), top = worn && LIES[f.kind] ? Math.max(stood, y - LIES[f.kind]) : stood; // (its marks over it as it lies there)
    if (f.leaving) return;
    heads.set(f.id, { x: x + 24, mid: x, y: top + 2, now });
    if (f.coat) { drips(x, y, size, f, now); foeCoat(x - 19, top - 3, f.coat, now, f, x + 14, top - 3); }
    if (!worn && (f.dizzy || f.confused)) stars(x, top - (LIES[f.kind] ? 14 : 2), now, f.confused && !f.dizzy ? "confused" : "stun", LIES[f.kind] ? 2 : 1); // (a big one's as big as a guardian's: they were lost over it)
    if (f.dazed && !worn) dazzle(x, top - 2, now); // (its next attack will miss)
    if (f.burning) { ctx.fillStyle = Math.floor(now / 90) % 2 ? "#f9c22b" : "#fb6b1d"; ctx.fillRect(x - 2, top, 3, 4); }
    const over = worn ? FIN.skull(x, top - 4, f, now, { w: size > 40 ? 32 : 24 }) + 2 : 0; // (prototype adv_finishers)
    const put = over ? FIN.late : (draw) => draw();
    if (f.elite) put(() => crown(x, top - (over || (f.engaged ? 8 : 2)), now, f.tint));
    if (!worn && (f.engaged || (f.fin && f.hp < f.max))) bar(x, top - 4, f, R64.mossHi);
    if (f.engaged && v && v.adv && v.adv.target) put(() => aimArrow(x, top - (over ? over + (f.elite ? 10 : 3) : f.elite ? 22 : 12)));
  }
  /** A hidden foe (burrowed, a statue asleep): a low mound that breathes now and then. */
  function mound(f, now) {
    const x = Math.round(f.x), y = Math.round(f.y), b = Math.floor(now / 600 + f.id) % 5 === 0 ? 1 : 0;
    ctx.fillStyle = R64.ink; ctx.beginPath(); ctx.ellipse(x, y - 2, 9, 4 + b, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = R64.greyDark; ctx.beginPath(); ctx.ellipse(x, y - 2, 8, 3 + b, 0, Math.PI, 0); ctx.fill();
  }
  /** A Fog-crowned (elite) foe: three violet points over its head, glowing. */
  function crown(x, y, now, tint = null) {
    const art = want("adventure/fx/elite_crown.png"); // (16x8 frames side by side, when drawn)
    if (art) { const nf = Math.max(1, Math.round(art.width / 16)); ctx.drawImage(art, (Math.floor(now / FRAME) % nf) * 16, 0, 16, 8, x - 8, y - 8, 16, 8); return; }
    const g = 0.6 + 0.4 * Math.sin(now / 200);
    ctx.fillStyle = R64.ink; ctx.fillRect(x - 6, y - 3, 13, 3);
    ctx.fillStyle = rgba(tint || R64.violet, g); // (the crown's element: ember gold, tide pale teal...)
    ctx.fillRect(x - 5, y - 2, 11, 1);
    for (const dx of [-5, 0, 5]) ctx.fillRect(x + dx, y - (dx ? 4 : 6), 1, dx ? 2 : 4);
  }
  /** What a foe shows of its state (advfoemoves.js api.mark): asleep, its shield, its banner. */
  function mark(f, x, y, size, now, drawn = null) {
    if (drawn && (f.mark === "shield" || f.mark === "banner")) return; // (its own picture has them)
    if (f.mark === "sleeping") {
      for (let k = 0; k < 2; k++) {
        const t = ((now / 900 + k * 0.5) % 1), zx = x + 6 + Math.round(t * 6), zy = Math.round(y - size + 4 - t * 12);
        ctx.fillStyle = rgba(R64.sand, 1 - t);
        ctx.fillRect(zx, zy, 4, 1); ctx.fillRect(zx + 2, zy + 1, 1, 1); ctx.fillRect(zx + 1, zy + 2, 1, 1); ctx.fillRect(zx, zy + 3, 4, 1);
      }
    } else if (f.mark === "shield") {
      const sx = x + (f.face > 0 ? 1 : -1) * Math.round(size * 0.42);
      ctx.fillStyle = R64.ink; ctx.fillRect(sx - 2, y - Math.round(size * 0.7), 4, Math.round(size * 0.55));
      ctx.fillStyle = R64.grey; ctx.fillRect(sx - 1, y - Math.round(size * 0.7) + 1, 2, Math.round(size * 0.55) - 2);
    } else if (f.mark === "guarded") { // (the Collector while a jar stands: a ring of ink round him)
      ctx.strokeStyle = rgba(R64.violet, 0.5 + 0.3 * Math.sin(now / 180)); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y - size * 0.45, size * 0.55, size * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (f.mark === "burrowed") {
      ctx.fillStyle = R64.inkPool; ctx.beginPath(); ctx.ellipse(x, y - 1, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    } else if (f.mark === "banner") {
      const bx = x - Math.round(size * 0.3), top = y - size - 6, wave = Math.round(Math.sin(now / 200));
      ctx.fillStyle = R64.ink; ctx.fillRect(bx, top, 1, size);
      ctx.fillStyle = R64.red; ctx.fillRect(bx + 1, top + wave, 7, 5);
      ctx.fillStyle = R64.gold; ctx.fillRect(bx + 3, top + 2 + wave, 2, 1);
    }
  }
  /** Until a foe's picture is drawn: a body in its zone colours with the fog's violet glaze in its eyes. */
  function placeholder(f, info, size, now) {
    const look = info.look || { fill: "#625565", hi: "#c7dcd0" };
    const w = Math.round(size * 0.42), h = Math.round(size * 0.34) + (f.moving ? Math.round(Math.sin(now / 90)) : 0);
    if (foeRim && !f.leaving) { ctx.fillStyle = `rgba(199, 220, 208, ${foeRim})`; ctx.beginPath(); ctx.ellipse(0, -h, w + 2, h + 2, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = R64.ink;
    ctx.beginPath(); ctx.ellipse(0, -h, w + 1, h + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = look.fill;
    ctx.beginPath(); ctx.ellipse(0, -h, w, h, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = look.hi;
    ctx.fillRect(-Math.round(w * 0.6), -h * 2 + 3, Math.round(w * 0.5), 2);
    ctx.fillStyle = R64.violet; // (the fog's glaze in its eyes)
    ctx.fillRect(-Math.round(w * 0.55), -h - 2, 2, 2);
    ctx.fillRect(-Math.round(w * 0.15), -h - 2, 2, 2);
  }
  function guardian(f, now, v) {
    if (RIG.has(f)) {
      if (f.engaged && !f.leaving && v && v.adv && v.adv.target) aimRing(Math.round(f.x), Math.round(f.y), 44);
      const x = Math.round(f.x), y = Math.round(f.y), worn = !!f.fin && f.fin.worn != null;
      if (f.coat && !f.leaving) pool(x, y, 40, f.coat); // (prototype adv_combos)
      const top = y - (f.leaving && f.fell ? FIN.around(f, x, y, () => RIG.foe(f, now, v), true) : FIN.stunned(f, now, x, y, false, () => RIG.foe(f, now, v))); // (struck white a moment; its own ending follows)
      if (f.leaving) return;
      const over = worn ? FIN.skull(x, top - 2, f, now, { w: 40 }) : 0; if (!worn) bar(x, top - 6, f, R64.red, 40); // (prototype adv_finishers)
      if (f.open && !worn) openSign(ctx, x, top - 6, want, now, v && v.adv ? v.adv.viewTop : null); // (prototype boss_hints)
      heads.set(f.id, { x: x + 33, mid: x, y: top, now });
      if (f.coat) { drips(x, y, 96, f, now); foeCoat(x - 28, top - 5, f.coat, now, f, x + 22, top - 5); }
      if (!worn && (f.dizzy || f.confused)) stars(x, top - 10, now, f.confused && !f.dizzy ? "confused" : "stun", 2);
      if (f.dazed && !worn) dazzle(x + 8, v && v.adv && v.adv.viewTop != null ? Math.max(top - 10, v.adv.viewTop + 24) : top - 10, now); // (its attack will miss)
      if (f.engaged && v && v.adv && v.adv.target) { if (worn) FIN.late(() => aimArrow(x, top - 6 - over)); else aimArrow(x, top - 14); }
      return;
    }
    if (f.leaving && DRESS.stays(f)) return;
    const fr = (f.leaving ? DRESS.falls(f, now) : DRESS.frame(f, now)) || actFrame(f, now) || (artWaits(f.boss) ? null : bossFrame({ id: f.boss, fainted: f.leaving, act: fleeAct(f) || f.act, hurt: f.hurt }, now));
    const at = (f.leaving && fr && fr.own && f.show && f.show.fell) || f, x = Math.round(at.x), y = Math.round(at.y); // (`fell`: advboss-moves.js restSleeper)
    const ringAt = f.engaged && !f.leaving && v && v.adv && v.adv.target ? DRESS.aim(f, x, y) : null;
    if (ringAt) aimRing(...ringAt); // (round its head, where one in the middle would cross what is written there)
    else if (f.engaged && !f.leaving && v && v.adv && v.adv.target) aimRing(x, y, 36);
    if (!DRESS.noShadow(f) || (f.leaving && !(fr && (fr.own || fr.name === "dive")))) shadow(x, y, 30, 8); // (none on the water it goes under in)
    const down = isDown(f), low = down || isUp(f) ? lowOf(f) : null, sinks = !low && !(fr && fr.lying); // (advstun.js: stunned, or getting up)
    const own = down || isUp(f) ? FIN.stunned(f, now, x, y, sinks, () => (fr ? DRESS.picture(f, now, fr, x, y) : DRESS.body(f, now, x, y))) : !fr ? DRESS.body(f, now, x, y) : f.leaving && !fr.own && (!fr.parts || (f.fell && f.leaveT < 0.07)) ? null : DRESS.picture(f, now, fr, x, y); // (drawn its own way; how tall it stands. The leviathan goes under part by part, as it swam: none of it over sand)
    if (fr && own == null) FIN.stunned(f, now, x, y, true, () => {
      ctx.save();
      ctx.translate(x, y + (f.leaving ? 0 : Math.round(Math.sin(now / 420) * 1.5)));
      if (f.face > 0) ctx.scale(-1, 1);
      if (f.leaving) ctx.globalAlpha = 1 - f.leaveT * 0.6;
      const struck = f.leaving && f.fell && f.leaveT < 0.07 && !stillOn() ? FIN.white(f, fr) : null; // (the finishing blow)
      const cell = fr.sx / fr.size;
      if (foeRim && !f.leaving && Number.isInteger(cell)) { ctx.globalAlpha = foeRim; ctx.drawImage(outlineOf(fr.img, Math.max(1, Math.round(fr.img.width / fr.size))), cell * (fr.size + 2), 0, fr.size + 2, fr.size + 2, -Math.round(fr.size / 2) - 1, -fr.size + 5, fr.size + 2, fr.size + 2); ctx.globalAlpha = 1; } // (the same faint line as a foe's)
      const wide = fr.wide || fr.size, mid = fr.mid ?? Math.round(wide / 2), row = fr.row ?? fr.size - 6; // (the leviathan on its back is wider than it is tall; its place on the ground: advboss-art.js)
      if (struck) ctx.drawImage(struck, -mid, -row);
      else ctx.drawImage(fr.img, fr.sx, 0, wide, fr.size, -mid, -row, wide, fr.size);
      ctx.restore();
    });
    if (f.under) return; // (on its way round its island, under the water: no bar, no marks; prototype adv_leviathan_island)
    let tall = own != null ? own + 6 : fr ? fr.size : standInGuardian(f, now); let hx = x + ((fr && fr.own && fr.mid) || 0); // (the Marid's head is beside his place)
    if (fr && fr.own && v && v.adv && v.adv.viewTop != null && y - v.adv.viewTop > 60) tall = Math.min(tall, y - v.adv.viewTop - BAR_IN); // (one that is taller than the picture has room for: its health stays in sight)
    if (down && low) { hx = x + (f.face > 0 ? 1 : -1) * low.head[0]; tall = low.head[1]; }
    if (down && v && v.adv && v.adv.viewTop != null) tall = Math.min(tall, Math.max(24, y - v.adv.viewTop - STUN_IN)); // (stars, ring and arrow stay in the picture)
    const over = down ? FIN.skull(hx, y - tall + 2, f, now, { w: 40 }) : 0;
    if (!down && !f.leaving && DRESS.bar(f)) bar(hx, y - tall + 2, f, R64.red, 40);
    if (f.open && !f.leaving && !down) openSign(ctx, hx, y - tall + 2, want, now, v && v.adv ? v.adv.viewTop : null); // (prototype boss_hints: open to attack, the same sign for every boss)
    heads.set(f.id, { x: x + 33, mid: x, y: y - tall + 8, now });
    if (f.coat && !f.leaving) { drips(x, y, tall, f, now); foeCoat(x - 28, y - tall + 3, f.coat, now, f, hx + 22, y - tall + 3); } // (prototype adv_combos)
    if (f.dazed && !f.leaving) dazzle(hx + 8, v && v.adv && v.adv.viewTop != null ? Math.max(y - tall - 4, v.adv.viewTop + 24) : y - tall - 4, now); // (its attack will miss)
    if (!f.leaving && (f.dizzy || f.confused)) stars(hx, y - tall - 4, now, f.confused && !f.dizzy ? "confused" : "stun", 2); // (a guardian stunned or muddled, prototype adv_status; the foes team's line)
    if (f.engaged && !f.leaving && v && v.adv && v.adv.target) { if (down) FIN.late(() => aimArrow(hx, y - tall - 2 - over)); else aimArrow(hx, y - tall - 6); }
  }
  /** A guardian's own look for the act it is in (prototype adv_collector_look; game/ADVENTURE-COLLECTOR-LOOK.md; the
   * owner, 2026-12-13: "he must transform and look evil and magical" once the fight begins). Before its first move
   * (`stage` -1) its usual, calm picture; as the fight begins `boss/<id>/change1.png` plays once (the transform) and
   * then `act1/<anim>.png`; each later act the same with change<n> and act<n>/. Fleeing: `act<n>/faint.png` when drawn.
   * An act not drawn yet keeps the last drawn act's look (the Word Collector's act 1 strips, 2026-12-16, until acts 2
   * and 3 are drawn); before the fight, with no calm picture of his own, the change strip's first frame (his calm look).
   * Null (the usual picture) with the flag off, or until an act is drawn. */
  function actFrame(f, now) {
    if (!LOOK || !f.boss || artWaits(f.boss)) return null;
    const n = Number.isInteger(f.stage) && f.stage >= 0 ? f.stage + 1 : 0; // (0: not fighting yet)
    const seen = actSeen.get(f.id);
    if (!seen || seen.n !== n) actSeen.set(f.id, { n, at: seen ? now : -1e9 }); // (no change strip for the act it was first seen in)
    if (n < 1) {
      const calm = bossFrame({ id: f.boss, fainted: false, act: null, hurt: false }, now), first = calm ? null : strip(`boss/${f.boss}/change1.png`);
      return calm || (first && { img: first.img, sx: 0, size: first.size });
    }
    const flee = fleeAct(f); // (its flee strip plays through the leaving moment, not only its last frame)
    if (f.leaving) return bossFrame({ id: `${f.boss}/act${n}`, fainted: true, act: flee, hurt: false }, now) || bossFrame({ id: f.boss, fainted: true, act: flee, hurt: false }, now);
    const at = actSeen.get(f.id).at;
    const change = now - at < 2000 ? strip(`boss/${f.boss}/change${n}.png`) : null; // (each strip's frames, 120 ms each)
    if (change && now - at < change.n * FRAME) {
      return { img: change.img, sx: Math.min(change.n - 1, Math.floor((now - at) / FRAME)) * change.size, size: change.size };
    }
    for (let k = n; k >= 1; k--) { // (this act's look, else the last one drawn before it)
      const fr = bossFrame({ id: `${f.boss}/act${k}`, fainted: false, act: f.act, hurt: f.hurt }, now);
      if (fr) return fr;
    }
    return null;
  }
  /** A leaving guardian's flee, as an act its picture plays through (`leaveT` 0 to 1 over its last moment). */
  const fleeAct = (f) => (f.leaving ? { kind: "faint", t: Math.min(1, Math.max(0, f.leaveT || 0)) } : null);
  /** A guardian with no picture yet (the Word Collector, the Geode warden; any while its picture loads): a tall robed
   * shape in its element's colours with the fog's violet eyes, so the boss is never only a shadow and a health bar.
   * Returns how tall it is drawn. */
  function standInGuardian(f, now) {
    const g = Object.values(GUARDIANS).find((r) => r.boss === f.boss) || {};
    const size = f.size || g.size || 96, x = Math.round(f.x), y = Math.round(f.y);
    const fill = ELEMENT[g.element] || R64.greyDark, h = Math.round(size * 0.72), w = Math.round(size * 0.24);
    const bob = f.leaving ? 0 : Math.round(Math.sin(now / 420) * 1.5);
    ctx.save();
    ctx.translate(x, y + bob);
    if (f.leaving) ctx.globalAlpha = 1 - f.leaveT;
    const robe = (grow, colour) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(-w - grow, 0); ctx.lineTo(-Math.round(w * 0.55) - grow, -h - grow); ctx.lineTo(Math.round(w * 0.55) + grow, -h - grow);
      ctx.lineTo(w + grow, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -h - grow, Math.round(w * 0.55) + grow, Math.PI, 0); ctx.fill();
    };
    if (foeRim && !f.leaving) robe(2, `rgba(199, 220, 208, ${foeRim})`);
    robe(1, R64.ink);
    robe(0, R64.plum);
    ctx.fillStyle = fill; // (its element, down the front)
    ctx.fillRect(-Math.round(w * 0.2), -h + 4, Math.max(2, Math.round(w * 0.4)), h - 6);
    ctx.fillStyle = R64.violet; // (the fog's glaze in its eyes)
    ctx.fillRect(-Math.round(w * 0.3), -h - 2, 3, 2);
    ctx.fillRect(Math.round(w * 0.3) - 3, -h - 2, 3, 2);
    ctx.restore();
    return h + Math.round(w * 0.55) + 4;
  }
  /** A making comes apart: its letters fly off, a scatter of violet glyph flecks. */
  function burst(f, now) {
    const k = f.leaveT, x = f.x, y = f.y - 10;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + f.id, r = 4 + k * 26;
      ctx.fillStyle = rgba(i % 2 ? R64.violet : R64.sand, 1 - k);
      ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r - k * 8), 2, 3);
    }
    void now;
  }
  function bar(x, y, f, colour, w = 24) {
    if (f.unnamed) return; // (prototype adv_boss_places: its name hasn't been called yet)
    const pct = Math.max(0, Math.min(1, f.hp / Math.max(1, f.max)));
    ctx.fillStyle = "rgba(27, 20, 32, .85)"; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 4);
    ctx.fillStyle = colour; ctx.fillRect(x - w / 2, y, Math.round(w * pct), 2);
    if (f.fin && f.fin.line > 0.01) { ctx.fillStyle = R64.gold; ctx.fillRect(Math.round(x - w / 2 + w * f.fin.line) - 1, y - 1, 1, 4); } // (prototype adv_finishers: the gold notch it is worn down at)
  }
  // (prototype adv_combos) What a coat looks like: a small mark by the foe's bar (a shape as well as a colour, so it
  // never rests on colour alone), a few drips of it on the body, the same mark in the middle of a patch on the ground,
  // and a drifting cloud for the steam. Stand-ins drawn by code: the real strips are the art chat's.
  const COAT_SHAPE = { // 5 × 5, one row a string
    fire: ["..#..", ".##..", ".###.", "#####", ".###."], wet: ["..#..", "..#..", ".###.", "#####", ".###."],
    roots: ["#...#", ".#.#.", "..#..", ".###.", "#.#.#"], charge: ["..##.", ".##..", "####.", "..##.", ".##.."],
    dust: [".#.#.", "#...#", "..#..", "#...#", ".#.#."], oil: [".###.", "#####", "#####", "#####", ".###."],
  };
  function coatMark(x, y, id) {
    const C = COATS[id], cx = Math.round(x) - 4, cy = Math.round(y) - 4;
    if (!C) return;
    ctx.fillStyle = R64.ink; ctx.fillRect(cx, cy, 9, 9);
    ctx.fillStyle = C.hi; ctx.fillRect(cx, cy, 9, 1); ctx.fillRect(cx, cy + 8, 9, 1); ctx.fillRect(cx, cy, 1, 9); ctx.fillRect(cx + 8, cy, 1, 9);
    COAT_SHAPE[id].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === "#") { ctx.fillStyle = id === "oil" || j < 3 ? C.hi : C.colour; ctx.fillRect(cx + 2 + i, cy + 2 + j, 1, 1); } });
  }
  /** The seal of its element, as in the corner of the move cards, going in four steps as it wears off. */
  function coin(x, y, id, left) {
    const pic = COATS[id] && part(`seal_${COATS[id].element}`);
    if (!pic) { coatMark(x + 5, y, id); return; }
    const k = cardSet.fine ? 1 : smallSize(), w = Math.round(pic.width * k), h = Math.round(pic.height * k);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, Math.ceil(left * 4) / 4 + 0.15);
    ctx.drawImage(pic, Math.round(x), Math.round(y - h / 2), w, h);
    ctx.restore();
  }
  /** The coat's mark by a foe's bar; with cards_join on the half card that waits there for its other half. */
  const foeCoat = (x, y, id, now, f, cx, cy) => (COIN ? (f.fin && f.fin.worn != null ? null : coin(cx, cy, id, f.coatLeft ?? 1)) : JOIN ? waitingHalf(ctx, x, y + 5, id, now, stillOn(), (mx, my) => coatMark(mx, my, id)) : coatMark(x, y, id));
  /** At its feet, in the coat's colour: what a player sees first, at phone size. */
  function pool(x, y, r, id) {
    const C = COATS[id];
    ctx.save();
    ctx.fillStyle = rgba(id === "oil" ? R64.ink : C.colour, 0.6); ctx.strokeStyle = C.hi; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function drips(x, y, size, f, now) {
    const C = COATS[f.coat], up = f.coat === "fire" || f.coat === "charge";
    if (stillOn()) now = 300;
    for (let i = 0; i < 7; i++) {
      const k = (now / 900 + i * 0.37 + f.id * 0.13) % 1, dx = (((i * 53 + f.id * 17) % 100) / 100 - 0.5) * size * 0.6;
      const h0 = size * (0.25 + ((i * 29) % 40) / 100);
      ctx.fillStyle = rgba(i % 2 ? C.hi : C.colour, 1 - k);
      ctx.fillRect(Math.round(x + dx), Math.round(y - h0 + (up ? -k : k) * 9), i % 3 ? 2 : 3, 3);
    }
  }
  function coatPatch(p, now) {
    const C = COATS[p.id];
    if (!C) return;
    if (stillOn()) now = 0;
    ctx.fillStyle = rgba(p.id === "oil" ? R64.ink : C.colour, 0.42 * p.k);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(C.hi, 0.75 * p.k); ctx.lineWidth = 1; ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + p.n, rr = p.r * (0.4 + ((i * 31) % 10) / 25), tw = Math.floor(now / 240 + i) % 3;
      ctx.fillStyle = rgba(C.hi, (tw ? 0.7 : 0.3) * p.k);
      ctx.fillRect(Math.round(p.x + Math.cos(ang) * rr), Math.round(p.y + Math.sin(ang) * rr * 0.6), tw === 2 ? 3 : 2, 1);
    }
    if (p.k > 0.6) coatMark(p.x, p.y, p.id);
  }
  /** (prototype adv_finishers) A worn-down foe sags and sways where it stands. A stand-in: its own strip is the art chat's. */
  function slump(now, id) {
    const sway = stillOn() ? 0 : Math.sin(now / 420 + id);
    ctx.transform(1.08, 0, sway * 0.1, 0.8, 0, 0);
  }
  /** Over a head at x, y: a stunned foe's gold stars, or a muddled foe's letter ring (`kind` "confused", prototype
   * adv_status), from the asset chat's strips (fx/stun.png 4 frames of 14 × 7, fx/confused.png 4 of 12 × 8, each
   * centred 3 px down; the ring already turns the other way); dots while they load. `k` scales it by whole pixels (2
   * over a guardian, so it isn't lost over a big head). */
  /** A dazzled foe's mark (the Lamplighter's wick): a gold star blinking over its head. */
  function dazzle(x, y, now) { // (the game's own star, blinking: since 2026-12-30, nobody saw the few dots)
    const img = want("icon/star.png"); if (!img || !img.width) return;
    ctx.save(); ctx.globalAlpha *= 0.7 + 0.3 * Math.sin(now / 130); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(x) + 14, Math.round(y) - 20, 32, 32); ctx.restore();
  }
  function stars(x, y, now, kind = "stun", k = 1) {
    const muddled = kind === "confused";
    const img = want(`adventure/fx/${muddled ? "confused" : "stun"}.png`);
    if (img) {
      const w = muddled ? 12 : 14, hh = muddled ? 8 : 7, i = Math.floor(now / (muddled ? 150 : 120)) % 4;
      ctx.drawImage(img, i * w, 0, w, hh, Math.round(x) - (w * k) / 2, Math.round(y) - 3 * k, w * k, hh * k);
      return;
    }
    const colours = muddled ? ["#a884f3", "#e4d2aa"] : ["#fbff86", "#f9c22b"];
    for (let j = 0; j < 3; j++) { // (j: k is the scale)
      const a = (muddled ? -now : now) / 260 + (j * Math.PI * 2) / 3;
      ctx.fillStyle = j ? colours[1] : colours[0];
      ctx.fillRect(Math.round(x + Math.cos(a) * 9 * k) - k, Math.round(y + Math.sin(a) * 3 * k) - k, 2 * k, 2 * k);
    }
  }

  /** A satchel (closed, open) or the Waystone (dormant; its runes lighting card by card; awake). */
  function thing(t, now, v) {
    if (t.kind === "canyon_shrine" || t.kind === "canyon_arch" || t.kind === "canyon_monument" || t.kind === "canyon_door" || t.kind === "canyon_leg") { cn().thing(t, now, calmNow(), v); return; }
    if (crew && crew.draw(t, now, v, calmNow)) return;
    if (DRESS.thing(t, now)) return;
    if (/^study_/.test(t.kind) && studyThing(ctx, t, want)) return;
    const sd = secretDraw(t);
    if (sd) { sd.draw(ctx, t, now, want, { adv: v.adv, me: v.me, zones: v.zones, d: v.me ? Math.hypot(v.me.x - t.x, v.me.y - t.y) : 1e9 }); return; }
    const x = Math.round(t.x), y = Math.round(t.y);
    const near = v.adv.near && v.adv.near.thing === t.id;
    if (t.kind === "waystone") {
      if (want("adventure/things/waystone_base.png")) { // a soft shadow across its slab
        ctx.fillStyle = "rgba(20, 10, 38, .22)";
        ctx.beginPath(); ctx.ellipse(x + 3, y + 2, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      } else shadow(x, y, 12, 4);
      const art = strip("adventure/things/waystone.png");
      if (art) {
        const i = t.awake ? art.n - 1 : Math.min(art.n - 2, Math.floor((t.got / Math.max(1, t.need)) * (art.n - 1)));
        ctx.drawImage(art.img, Math.max(0, i) * art.size, 0, art.size, art.size, x - art.size / 2, y - art.size + 3, art.size, art.size);
      } else {
        ctx.fillStyle = R64.ink; ctx.fillRect(x - 8, y - 36, 16, 37);
        ctx.fillStyle = "#7f708a"; ctx.fillRect(x - 7, y - 35, 14, 35);
        ctx.fillStyle = "#9babb2"; ctx.fillRect(x - 7, y - 35, 3, 35);
        for (let i = 0; i < t.need; i++) { ctx.fillStyle = i < t.got || t.awake ? R64.tealHi : "#3e3546"; ctx.fillRect(x - 2, y - 31 + i * 6, 4, 3); }
      }
      if (t.awake) { // its beam of light, rising from the stone's top (fx/waystone_beam.png: 4 frames of 16x96, a loop)
        const beam = want("adventure/fx/waystone_beam.png");
        if (beam) ctx.drawImage(beam, (Math.floor(now / 140) % 4) * 16, 0, 16, 96, x - 8, y - 38 - 96, 16, 96);
        else { ctx.fillStyle = rgba(R64.tealPale, 0.18 + 0.08 * Math.sin(now / 200)); ctx.fillRect(x - 3, y - 140, 6, 104); }
      }
    } else if (t.kind === "tunnel") { // the bramble arch; withered heaps with the path open once its Thornhogs are beaten
      const img = want("battle/terrain/prop_bramble_tunnel.png");
      if (img) ctx.drawImage(img, t.open ? 48 : 0, 0, 48, 32, x - 24, y - 29, 48, 32); // (its foot: row 29)
      else { ctx.fillStyle = t.open ? "#676633" : R64.bramble; ctx.fillRect(x - 20, y - (t.open ? 6 : 24), 40, t.open ? 6 : 24); }
    } else {
      shadow(x, y, 9, 3);
      const art = strip("adventure/things/satchel.png");
      if (t.open && !openedAt.has(t.id)) openedAt.set(t.id, now);
      // closed, then the opening frames 120 ms each, then open (the last frame)
      const fi = !art || !t.open ? 0 : Math.min(art.n - 1, 1 + Math.floor((now - openedAt.get(t.id)) / 120));
      if (art) ctx.drawImage(art.img, fi * art.size, 0, art.size, art.size, x - art.size / 2, y - art.size + 2, art.size, art.size);
      else {
        ctx.fillStyle = R64.ink; ctx.fillRect(x - 8, y - 12, 16, 12);
        ctx.fillStyle = t.open ? "#694f62" : "#966c6c"; ctx.fillRect(x - 7, y - 11, 14, 10);
        ctx.fillStyle = t.open ? "#45293f" : "#ab947a"; ctx.fillRect(x - 7, y - 11, 14, 3);
        if (!t.open) { ctx.fillStyle = R64.gold; ctx.fillRect(x - 1, y - 9, 2, 3); }
      }
    }
    if (near) { // a soft ring: this can be used now
      ctx.strokeStyle = rgba(R64.gold, 0.6 + 0.3 * Math.sin(now / 140));
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y + 1, 16, 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  /** Loose letters on the ground, bobbing and glinting; an item dropped by a foe. */
  function drop(d, now) {
    const x = Math.round(d.x), y = Math.round(d.y) - 4 - Math.round(Math.abs(Math.sin(now / 240 + d.id)) * 2);
    if (d.kind === "item") {
      const icon = want(`adventure/items/${iconOf(d.item)}.png`); // its own 16 x 16 icon (or the one standing in for it), a soft glint under it
      if (icon) {
        ctx.fillStyle = rgba(R64.gold, 0.25 + 0.15 * Math.sin(now / 200 + d.id));
        ctx.beginPath(); ctx.ellipse(x, y + 7, 7, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.drawImage(icon, x - 8, y - 8, 16, 16);
      } else { ctx.fillStyle = R64.ink; ctx.fillRect(x - 5, y - 5, 10, 10); ctx.fillStyle = R64.sand; ctx.fillRect(x - 4, y - 4, 8, 8); }
      return;
    }
    const art = strip("adventure/letters.png");
    const rim = art && rimsOn ? rimmed(art) : null;
    if (rim) ctx.drawImage(rim, (d.shape % art.n) * (art.size + 2), 0, art.size + 2, art.size + 2, x - art.size / 2 - 1, y - art.size / 2 - 1, art.size + 2, art.size + 2);
    else if (art) ctx.drawImage(art.img, (d.shape % art.n) * art.size, 0, art.size, art.size, x - art.size / 2, y - art.size / 2, art.size, art.size);
    else {
      ctx.fillStyle = R64.ink; ctx.fillRect(x - 3, y - 4, 6, 8);
      ctx.fillStyle = Math.floor(now / 200 + d.id) % 4 ? R64.violet : "#eaaded";
      ctx.fillRect(x - 2, y - 3, 4, 2); ctx.fillRect(x - 1, y - 1, 2, 4);
    }
  }

  /** Over the world: the energy shield round the player's creature while real cards are open (the owner, 2026-12-10:
   * "invincible while answering flashcards ... represented visually by a energy shield"): a teal bubble with glyphs
   * slowly circling its rim, popping as the cards close. */
  function over(v, now, calm = false) {
    const adv = v.adv;
    if (adv && adv.floors && (adv.floors.fade > 0 || adv.floors.dark > 0) && v.me) { // (prototype adv_floors: just come to another floor, the picture fades in from the dark)
      ctx.fillStyle = `rgba(27, 20, 32, ${Math.min(1, Math.max(adv.floors.fade, adv.floors.dark || 0)).toFixed(2)})`;
      ctx.fillRect(v.me.x - 700, v.me.y - 700, 1400, 1400);
    }
    if (spot) lay = adv && adv.seal && ctx.getTransform ? ctx.getTransform() : null;
    if (adv && adv.hazard) hz().over(DRESS.clearFog(adv), now, { me: v.me, shine: adv.shine }); // (the dark, fog banks, a bolt: over the world)
    if (adv && adv.fork) forkOver(ctx, adv, v, now, want);
    if (adv && adv.ride) rideWagon(ctx, adv.ride, now, want, true);
    if (adv && adv.place) placeOver(ctx, v, now, calm, want, twin); // (prototype adv_boss_places: the floor gives, and he is seen below)
    if (!adv || !v.me || v.me.fainted || MAGIC) return; // (prototype magic_shield: the dome is drawn with the creature, livebattle-ui.js domes)
    // (the focus shield, prototype pve_focus: the same bubble while a move's card is open, fading in its last moments)
    const focusOnly = !adv.shield && adv.focus > 0;
    const on = adv.shield || focusOnly, pop = adv.pop, shell = adv.shell;
    if (!on && !pop && !shell) return;
    const x = Math.round(v.me.x), y = Math.round(v.me.y) - 14;
    const r = on ? 22 + (calm ? 0 : Math.sin(now / 300)) : shell ? 20 : 22 + (1 - pop) * 10;
    const a = focusOnly ? Math.min(1, adv.focus / 0.6) : on ? 1 : shell ? 0.5 : pop;
    ctx.save();
    ctx.globalAlpha = a;
    const art = strip("adventure/shield.png");
    if (on) { if (shieldSince === null) shieldSince = now; } else shieldSince = null;
    const cell = (s, i, flip = false) => { // one 48 x 48 frame of a shield strip, centred on the creature
      ctx.save();
      if (flip) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); }
      ctx.drawImage(s.img, i * s.size, 0, s.size, s.size, x - s.size / 2, y - s.size / 2, s.size, s.size);
      ctx.restore();
    };
    const rise = on && !calm ? strip("adventure/shield_rise.png") : null;
    const riseI = rise ? Math.floor((now - shieldSince) / 80) : -1; // (the ring grows, 80 ms a frame, then the loop)
    const popArt = !on && pop && !shell ? strip("adventure/shield_pop.png") : null;
    const popI = popArt ? Math.floor(((1 - pop) * POP_S) / 0.12) : -1; // (flash, pieces, sparks: 120 ms a frame)
    if (rise && riseI < rise.n) cell(rise, riseI);
    else if (art && on) {
      const i = calm ? 0 : Math.floor(now / 120) % art.n;
      cell(art, i);
      const rip = adv.ripple && strip("adventure/shield_ripple.png");
      if (rip) cell(rip, Math.min(rip.n - 1, Math.floor(adv.ripple.t * rip.n)), adv.ripple.right); // (drawn on the left: mirrored for a hit from the right)
    } else if (popArt) {
      ctx.globalAlpha = 1;
      if (popI < popArt.n - (calm ? 1 : 0)) cell(popArt, popI); // (calm: no flying sparks)
    } else {
      ctx.fillStyle = rgba(R64.teal, 0.16);
      ctx.strokeStyle = rgba(R64.tealHi, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = rgba(R64.tealPale, 0.6); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x - 4, y - 5, r - 6, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke(); // (its shine, top left)
      if (on) for (let k = 0; k < 5; k++) { // glyphs circling the rim
        const ang = (calm ? 0 : now / 1400) + (k * Math.PI * 2) / 5;
        ctx.fillStyle = R64.tealPale;
        const gx = Math.round(x + Math.cos(ang) * r), gy = Math.round(y + Math.sin(ang) * r);
        ctx.fillRect(gx - 1, gy - 2, 1, 4); ctx.fillRect(gx, gy - 2, 2, 1);
      }
    }
    ctx.restore();
  }

  /** The minimap's dots: the Waystone always, satchels with a Trail map, every foe with two. */
  function mapDots(v) {
    const adv = v.adv;
    if (!adv) return [];
    const out = [];
    for (const t of adv.things) {
      if (t.kind === "waystone" && adv.sign && adv.sign.map) { out.push({ x: t.x, y: t.y, sign: adv.sign }); continue; } // (prototype way_arrow: its own sign, wayarrow-draw.js)
      if (t.kind === "waystone" && adv.world && !adv.world.shown) continue; // (prototype adv_big_areas: not on the map until it has been seen)
      if (t.kind === "waystone") out.push({ x: t.x, y: t.y, c: t.awake ? R64.tealPale : R64.tealHi });
      else if (adv.map >= 1 && chestSeen(t) && !t.open && !t.hidden) out.push({ x: t.x, y: t.y, c: R64.gold }); // (a satchel or any chest; a cloaked one once found)
      else if (t.lit && !t.open && !t.ready && !t.found && !t.done) out.push({ x: t.x, y: t.y, c: "#fbff86" }); // (seen by Siraj's light, prototype muffle_ways)
      else if (t.moment && t.on && !t.open) out.push({ x: t.x, y: t.y, c: Math.floor(Date.now() / 400) % 2 ? R64.gold : "#ffffff" }); // (a moment going on, advmoments.js: a blinking dot, so the player knows where)
    }
    if (WORLD) out.push(...WDRAW.dots(adv, v.me));
    if (adv.place) out.push(...placeDots(adv)); // (prototype adv_boss_places)
    for (const f of adv.foes) if (!f.leaving && (f.boss || f.engaged || adv.map >= 2)) out.push({ x: f.x, y: f.y, c: f.boss ? R64.red : "#ff5a5a" });
    if (adv.floors) for (const l of adv.floors.links) { // (prototype adv_floors: the ways to the other floor; a drop only where it starts)
      if (l.kind === "stairs") out.push({ ...(adv.floors.at === 0 ? l.up : l.down), c: "#ffffff" });
      else if (FL.linkLook(l, adv.floors.at, adv.floors.up) === "hole") out.push({ ...(adv.floors.at === 0 ? l.up : l.down), c: "#905ea9" });
    }
    return out;
  }

  /** Where the world's point (x, y) was in that picture, as shares of its width and height ({x, y}: 0 its left or
   * top edge, 1 its right or foot; k: the share of its width one px of the world took); null when no picture with the
   * cards open has been drawn. */
  const at = (x, y) => (lay && ctx.canvas && ctx.canvas.width && ctx.canvas.height
    ? { x: (lay.a * x + lay.e) / ctx.canvas.width, y: (lay.d * y + lay.f) / ctx.canvas.height, k: lay.a / ctx.canvas.width } : null);

  /** The area's own warnings (advhazards-draw.js), drawn with the foes' marks; and whether its dark or fog lies over them. */
  const warnings = (v, now) => { if (v.adv && v.adv.hazard) hz().warnings(v.adv.hazard, now); RIG.marks(v, now); }; // (and a new boss's: the Dokkaebi's prints and its hat)
  const covered = (v) => !!(v.adv && v.adv.hazard && hz().covers(v.adv.hazard));
  return { ground, bright: (v, now, view) => { RIG.bright(v, now); if (view && v.adv && v.adv.home) homeOver(ctx, v.adv.home, now, { want, ink: DRESS.ink, view }); if (view && v.adv && v.adv.study) studyGlow(ctx, v, now); if (view && v.adv && v.adv.ending) drawEnding(ctx, v, now, { want, ink: DRESS.ink, twin, view }); }, marks: (v, now) => DRESS.marks(v, now), slabs, things, drawThing, fx, over, warnings, covered, mapDots, mapSteps: HG.stepMarks, at, finish: FIN,
    headOf: (f, now) => { const h = heads.get(f.id); return h && now - h.now < 500 ? h : null; } };
}
