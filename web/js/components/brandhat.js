// The Santa hat on the Muffle of the logo in the top bar, in the Christmas days only (game/theme.js; prototype
// "winter_theme"). A picture laid over the logo's, the same square; the installed app's own icon is never touched.
import { DECOR_EVENT, PIECES, themeNow } from "../game/theme.js";

const HAT = (px) => `festival/santa_hat_icon_${px}.png`;

/** Put the hat on `brand` (the top bar's logo and name) or take it off, as the day and the switch say. */
export function dressBrand(brand) {
  if (!brand) return;
  const theme = themeNow(), on = !!(theme && theme.christmas && PIECES.has(HAT(64)));
  const hat = brand.querySelector(".brand-hat");
  if (!on) { if (hat) hat.remove(); return; }
  if (hat) return;
  const logo = brand.querySelector("img"), img = document.createElement("img");
  img.className = "brand-hat"; img.alt = "";
  img.onerror = () => img.remove(); // (offline, or not there: the plain logo)
  img.src = `game-art/${HAT(window.devicePixelRatio > 2 ? 128 : 64)}`;
  img.width = logo.width; img.height = logo.height;
  logo.after(img);
}

/** Keep it so: now, whenever the page changes (a day may turn while the app stays open) and as the switch is moved. */
export function startBrandHat(brand) {
  dressBrand(brand);
  window.addEventListener("hashchange", () => dressBrand(brand));
  window.addEventListener(DECOR_EVENT, () => dressBrand(brand));
}
