// The seasonal festival in the market square (prototype "seasons_festival", festival.js): on a festival day the square
// dresses up for the week's season (the owner's picks, 2026-11-28: the bunting recoloured and a table for each season),
// with paper lanterns hanging where the bunting's strips meet (lit at night), the season's table where the west path
// comes into the square, and a Muffle behind it with the festival's order (its note bobbing over it, as the market's
// orders have). Every picture is hand-drawn in Aseprite (game/art-src/festival/); the code only places them.

import { t } from "../i18n.js";
import { itemById } from "./data.js";
import { cropIcon } from "./farm-ui.js";
import { festivalOf, festivalOrder, fillFestival } from "./festival.js";
import { getGame, saveGame } from "./game.js";
import { openOrderCard } from "./ordercard.js";

const DECOR = new URL("../../game-art/", import.meta.url).href;
/** The bunting: four strips (48 x 12 each) from the tree's crown over the stalls, its top at y 6. */
export const BUNTING = { x0: 344, top: 6, w: 48, strips: 4 };
/** Where its strips meet (and both its ends): a lantern hangs from each. */
export const JOINS = Array.from({ length: BUNTING.strips + 1 }, (_, k) => BUNTING.x0 + BUNTING.w * k);
/** The season's table: the middle of its foot and the row its foot stands on (game-art/festival/<season>_table.png). */
export const TABLE = { x: 337, foot: 84 };
/** The Muffle who keeps the table (it stays there on a festival day instead of walking about the square). */
export const FEST_HOST = { id: "villager1", x: 337, y: 72 };

/** The table and the bunting with its lanterns for today's festival (`out`: habitat.js's standing things, sorted by
 * their feet). Nothing on other days. */
export function festivalScene(out, { ctx, img, now = new Date() }) {
  const fest = festivalOf(now);
  if (!fest) return;
  const table = img(`festival/${fest.table}.png`);
  if (table) out.push({ y: TABLE.foot - 1, draw: () => ctx.drawImage(table, Math.round(TABLE.x - table.width / 2), TABLE.foot - table.height) });
  const bunting = img(`festival/${fest.bunting}.png`), lantern = img("festival/lantern.png");
  // (overhead: after everything standing, the creature too)
  out.push({ y: 9999, draw: () => {
    if (bunting) for (let k = 0; k < BUNTING.strips; k++) ctx.drawImage(bunting, BUNTING.x0 + BUNTING.w * k, BUNTING.top);
    if (lantern) for (const jx of JOINS) ctx.drawImage(lantern, jx - 4, BUNTING.top + 1);
  } });
}

/** The lanterns' warm glow after dark: [x, y, radius, strength] (habitat.js nightLights). */
export const festivalLights = (now = new Date()) => (festivalOf(now) ? JOINS.map((jx) => [jx + 1, BUNTING.top + 8, 26, 0.6]) : []);

/** Is a tap at (x, y) on the festival's table (or the Muffle behind it)? */
export const festivalTap = (x, y, now = new Date()) => !!festivalOf(now) && Math.abs(x - TABLE.x) <= 19 && y >= TABLE.foot - 40 && y <= TABLE.foot + 2;

/** The festival's order card (ordercard.js): the season's three crops, 25 coins, and the season's lantern the first
 * time. `changed()`: after it's filled (the coins counter, the scene). */
export function openFestival({ changed = () => {} } = {}) {
  const game = getGame();
  const o = festivalOrder(game);
  if (!o) return null;
  const item = itemById(o.decor);
  const name = item ? t(item.name) : "";
  return openOrderCard({
    title: t(o.name),
    folk: FEST_HOST.id,
    wants: o.wants.map((w) => ({ key: w.crop.id, pic: (px) => cropIcon(w.crop, px), name: t(w.crop.name), n: w.n, have: w.have })),
    coins: o.coins,
    gift: o.gift && item ? { pic: `<img alt="" width="32" height="32" src="${DECOR}${o.decor}.png">`, name } : null,
    done: o.done,
    doneText: t("Filled. The next festival is next Sunday."),
    thanks: o.gift && item ? t("Thank you! The {0} is yours: it stands in your cottage.", name) : t("Thank you!"),
    give: () => {
      const r = fillFestival(game);
      if (typeof r === "string") return r;
      saveGame();
      changed();
      return r;
    },
  });
}
