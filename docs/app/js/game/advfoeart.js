// The pictures of the 22 Adventure enemies that code used to draw as round stand-ins (prototype adv_foe_art; the owner,
// 2026-12-27: "all the sprites and their animations that I saw look great", "Go ahead with the sprites too"). Only facts
// about the files, no screen code: artgate.js holds them back until the switch is on, adventure-draw.js draws them.
//
// Files: game-art/adventure/foes/<kind>/<strip>.png, square frames side by side, facing left, feet on the frame's third
// row from the bottom (a flier's lie higher). A strip may be bigger than the enemy's own `size` (advfoes.js), which stays
// the rules' number: who is hit, and from where, never follows the picture. The frames of a strip are spread over the time
// the rules give that moment (a warning, a strike), however many there are. Sources: game/art-src/adventure/foes_pixellab/.
//
// `strips`: what is drawn. One left out is never needed: a turret, a planted banner and a jar don't walk, and the last two
// don't attack. `top`: how far the standing picture reaches above its feet, px: its health bar and marks go over that.
export const FOE_ART = {
  quill_knight: { top: 55 }, collector_jar: { top: 38, strips: ["idle", "hurt", "leave"] }, // (makings)
  static_sprite: { top: 38 }, storm_ram: { top: 36 }, tower_rook: { top: 37 }, // Stormwatch tarn
  geode_beetle: { top: 44 }, crystal_lurker: { top: 50, strips: ["idle", "warn", "attack", "hurt", "leave"] }, // Crystal grotto
  lure_wisp: { top: 36 }, bog_maw: { top: 56 }, moon_moth: { top: 52 }, // Mistmere
  empty_helm: { top: 54 }, grate_rats: { top: 29 }, gargoyle: { top: 51 }, // the Sunken dungeon
  banner_bearer: { top: 38 }, banner: { top: 26, strips: ["idle", "hurt", "leave"] }, // the Old fort
  crossbow_scarecrow: { top: 56, strips: ["idle", "warn", "attack", "hurt", "leave"] }, shield_guard: { top: 50 },
  echo_bat: { top: 56 }, cave_grub: { top: 41 }, ore_slinger: { top: 54 }, // the Echo mines
  index_mites: { top: 14 }, shelf_golem: { top: 54 }, // the Archive
};
const ALL = ["idle", "move", "warn", "attack", "hurt", "leave"];
/** The strips drawn for `kind` (none for a kind that is not one of these). */
export const stripsOf = (kind) => (FOE_ART[kind] ? FOE_ART[kind].strips || ALL : []);
/** Every file, by its name under game-art/. */
export const foeArtFiles = () => Object.keys(FOE_ART).flatMap((k) => stripsOf(k).map((s) => `adventure/foes/${k}/${s}.png`));
