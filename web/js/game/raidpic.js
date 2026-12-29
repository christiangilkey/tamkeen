// A raid boss's picture outside the battle (the Battle screen, the Raid block, invitations, the gathering): always the
// version you will fight (raid.js raidVersion), never the normal boss (the owner, 2026-12-19).
import { loadImage } from "./render.js";
import { raidSheets } from "./raidvariants.js";
import { RAID_STAND, standOf } from "./raidstrips-draw.js";
import { feature } from "../prototype.js";

/** Blank Page is no raid boss any more, but an older raid can still name it: then the papyrus serpent stands there (prototype raid_boss_art). */
const ALONE = { blank_page: "boss/papyrus_serpent/stand.png" };

/** Put `boss` in its `version` into `el` (a .boss, .bt-kind-art or .gm-boss), standing and breathing, or lying beaten
 * (`down`: the last picture of its fall). Until the picture is in, and if it never comes, `el` shows a plain dark
 * shape. Returns `el`. */
export function bossPicture(el, boss, version, down = false) {
  const alone = feature("raid_boss_art") && Object.hasOwn(ALONE, boss) ? ALONE[boss] : null, sheets = raidSheets(boss, version), stand = !alone && sheets.length && feature("raid_boss_art") && Object.hasOwn(RAID_STAND, boss) ? RAID_STAND[boss] : null, sheet = alone || (stand ? (down ? stand.down[0] : stand.file) : sheets[down ? 3 : 0]); // (the new pictures, in its version's colours: raidstrips-draw.js)
  el.classList.add("boss-version", "waiting");
  el.classList.toggle("down", down && !alone && !stand);
  el.classList.toggle("alone", !!(alone || stand));
  el.dataset.boss = `${boss}/${version}`;
  if (sheet) loadImage(sheet).then((img) => {
    if (!img || el.dataset.boss !== `${boss}/${version}`) return;
    el.style.backgroundImage = `url("${stand ? standOf(img, boss, version, down ? stand.down[1] : 0).toDataURL() : img.src}")`;
    el.classList.remove("waiting");
  });
  return el;
}
