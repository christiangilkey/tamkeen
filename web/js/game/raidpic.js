// A raid boss's picture outside the battle (the Battle screen, the Raid block, invitations, the gathering): always the
// version you will fight (raid.js raidVersion), never the normal boss (the owner, 2026-12-19).
import { loadImage } from "./render.js";
import { raidSheets } from "./raidvariants.js";

/** Put `boss` in its `version` into `el` (a .boss, .bt-kind-art or .gm-boss), standing and breathing. Until the picture
 * is in, and if it never comes, `el` shows a plain dark shape. Returns `el`. */
export function bossPicture(el, boss, version) {
  const idle = raidSheets(boss, version)[0];
  el.classList.add("boss-version", "waiting");
  el.dataset.boss = `${boss}/${version}`;
  if (idle) loadImage(idle).then((img) => {
    if (!img || el.dataset.boss !== `${boss}/${version}`) return;
    el.style.backgroundImage = `url("${img.src}")`;
    el.classList.remove("waiting");
  });
  return el;
}
