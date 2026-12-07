// The trophy fish at the pier, drawn and tapped (prototype "trophy_fish"; what the server's answer means: trophy.js;
// where the post stands: yard.js TROPHY_POST). habitat.js calls trophyScene() while it draws the village, trophyAt()
// for a tap, and openTrophy() when the creature reaches the post. The fish on the hook and the card's picture are the
// sprite of the very fish caught: its kind and its tier (fishart.js fishSprite), never a stand-in.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { onlineStatus } from "../onlineage.js";
import { getGame, sfx } from "./game.js";
import { weekNumber } from "./rules.js";
import { TROPHY_POST } from "./yard.js";
import { hangAt, readTrophy, trophyFromBoard } from "./trophy.js";
import { SPRITE, fishPicture, fishSprite } from "./fishart.js";
import { fishById } from "./fishdata.js";
import { TIERS } from "./loot.js";
import { details } from "./screenparts.js";

export const trophyOn = () => feature("trophy_fish");
const cm = (n) => [Number(n).toLocaleString(), "cm"].join(" "); // (a unit's symbol: the same in every language)

// ---------- this week's catch (asked when the village is drawn, again after two minutes) ----------
const FRESH_MS = 120000;
/** {kind: "loading" | "none" | "unknown" | "trophy" | "away", trophy}: "unknown" when the catch is a kind this device
 * doesn't have (an older app: the empty hook, never another fish), "away" when it can't be asked (offline, signed out,
 * under 16). */
let state = { kind: "loading", trophy: null };
let askedAt = 0, asking = null, hanging = null; // (hanging: {key, canvas}, the fish turned head up for the hook)
const listeners = new Set();
/** What is known now; asks the server when it is old (`changed` runs when the answer arrives). */
export function trophyNow(changed) {
  if (changed) listeners.add(changed);
  if (!asking && Date.now() - askedAt > FRESH_MS) asking = ask().finally(() => { asking = null; askedAt = Date.now(); for (const f of listeners) f(state); if (lineWatch) lineWatch(); });
  return state;
}
/**
 * The week's catch in words, for the Games screen's Aquarium card (the owner, 2026-11-30: "It doesn't look like the
 * weekly fish got added ... nothing's showing there": he looked for it by the aquarium, and it was only at the pier):
 * {who, what, long} (who caught it, "You" for me; its kind; its length), {none: true} when nobody has caught a fish this
 * week, null when there is nothing to say (not asked yet, offline, signed out, a kind this app doesn't know).
 * `changed` runs when the server's answer arrives (one watcher: the card on screen now).
 */
let lineWatch = null;
export function trophyLine(changed) {
  if (changed) lineWatch = changed;
  const s = trophyNow();
  if (s.kind === "none") return { none: true };
  if (s.kind !== "trophy") return null;
  const tr = s.trophy;
  return { who: tr.me ? t("You") : tr.username, me: tr.me, what: t(fishById(tr.fish.sp).name), long: cm(tr.fish.cm) };
}
/** What is known is out of date (my own catch has just been sent): the next look asks the server again. */
export function trophyStale() { askedAt = 0; }
const missing = (e) => !!e && (e.code === "PGRST202" || e.code === "42883" || /could not find the function/i.test(e.message || ""));
async function ask() {
  if ((await onlineStatus()) !== "ok") { state = { kind: "away", trophy: null }; return; }
  const social = await import("../social.js");
  if (!(await social.currentUser().catch(() => null))) { state = { kind: "away", trophy: null }; return; }
  try {
    const { data, error } = await (await social.sb()).rpc("trophy_fish", { p_week: weekNumber() });
    if (error) throw error;
    setTrophy(data ? readTrophy(data) : null, !!data);
  } catch (e) {
    if (!missing(e)) { state = { kind: "away", trophy: null }; return; }
    // before supabase/v21-trophy-fish.sql is run: the biggest catch among my friends and guild-mates (the fishing board)
    try {
      const { boardRows } = await import("./fishscreen.js");
      setTrophy(trophyFromBoard(await boardRows(getGame())), false);
    } catch { state = { kind: "away", trophy: null }; }
  }
}
/** Say what hangs on the post (a readTrophy / trophyFromBoard answer). `caught`: someone did catch a fish, so a null
 * answer is a kind this device doesn't know (the empty hook, and the card says so). Also for tests and the mockup. */
export function setTrophy(trophy, caught = false) {
  state = trophy ? { kind: "trophy", trophy } : { kind: caught ? "unknown" : "none", trophy: null };
  askedAt = Date.now();
  hanging = null;
  if (trophy) hang(trophy.fish);
}
/** The catch's own sprite (its kind, its tier's edge), turned a quarter so it hangs head up from the hook. */
function hang(fish) {
  const key = `${fish.sp}|${fish.t}`;
  fishSprite(fish.sp, fish.t).then((sprite) => {
    if (state.kind !== "trophy" || `${state.trophy.fish.sp}|${state.trophy.fish.t}` !== key) return;
    const c = document.createElement("canvas");
    c.width = SPRITE[1]; c.height = SPRITE[0];
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    x.translate(0, SPRITE[0]);
    x.rotate(-Math.PI / 2); // (its head, on the right, goes up)
    x.drawImage(sprite, 0, 0);
    hanging = { key, canvas: c };
  }, () => {});
}

// ---------- drawn in the village ----------
/** Add the post, and the week's fish on its hook, to the village's scene list `out` ([{y, draw}], sorted by y by the
 * caller). `ctx` the scene's canvas (scene pixels), `img(path)` the habitat's picture cache (null until loaded). */
export function trophyScene(out, { ctx, img }) {
  const s = trophyNow();
  const post = img("village/trophy_post.png");
  if (!post) return;
  out.push({ y: TROPHY_POST.foot, draw: () => {
    ctx.drawImage(post, TROPHY_POST.x, TROPHY_POST.y);
    if (s.kind === "trophy" && hanging && hanging.key === `${s.trophy.fish.sp}|${s.trophy.fish.t}`) {
      const at = hangAt(TROPHY_POST.hook, SPRITE[0], SPRITE[1]);
      ctx.drawImage(hanging.canvas, at.x, at.y);
    }
  } });
}
/** Whether a tap at (x, y) in the village is on the post or the fish hanging from it. */
export function trophyAt(x, y) {
  const p = TROPHY_POST;
  const fish = hangAt(p.hook, SPRITE[0], SPRITE[1]);
  return (x >= p.x - 2 && x <= p.x + p.w && y >= p.y - 2 && y <= p.foot + 4)
    || (x >= fish.x - 2 && x <= fish.x + fish.w + 2 && y >= fish.y && y <= fish.y + fish.h + 2);
}

// ---------- tapped: its card (shaped as the ranked champion's: champion-ui.js openChampion) ----------
/** The card: who caught this week's biggest fish, the fish itself (its own sprite, 4 times its size), how long, how rare,
 * and the pond; or the empty hook's words. */
export function openTrophy() {
  trophyNow();
  details((d) => {
    const s = state;
    const close = { word: "Close", primary: true, run: () => d.close() };
    if (s.kind === "trophy") {
      const tr = s.trophy;
      const tier = TIERS[tr.fish.t];
      const more = h(`<div class="champ-card trophy-card">
        <p class="champ-name" translate="no"></p>
        <p class="champ-best"></p>
        <p class="champ-rating"><b translate="no"></b><span class="trophy-tier"></span></p>
        <figure class="champ-one trophy-fish"><figcaption></figcaption></figure>
        <p class="champ-record"></p>
      </div>`);
      more.querySelector(".champ-name").textContent = tr.username;
      more.querySelector(".champ-best").textContent = tr.me ? t("That's you: the biggest catch this week")
        : tr.everyone ? t("Caught the biggest fish this week") : t("The biggest catch among your friends this week");
      more.querySelector(".champ-rating b").textContent = cm(tr.fish.cm);
      more.querySelector(".trophy-tier").textContent = t(tier.name); // (quiet, as the champion's tier: the fish's own edge shows its colour)
      const fig = more.querySelector(".trophy-fish");
      fig.prepend(fishPicture(tr.fish.sp, tr.fish.t, 4)); // (the very fish caught: its kind's picture, its tier's edge)
      fig.querySelector("figcaption").textContent = t(fishById(tr.fish.sp).name);
      more.querySelector(".champ-record").textContent = t("{0} · a new week's catch on Monday", t(tr.pond));
      return { title: "Biggest catch this week", more, buttons: [{ word: "Friends' board", run: () => { d.close(); openFriendsBoard(); } }, close] };
    }
    const empty = (head, line) => {
      const more = h(`<div class="champ-card trophy-card"><p class="champ-name"></p><p class="champ-best"></p></div>`);
      more.querySelector(".champ-name").textContent = head;
      more.querySelector(".champ-best").textContent = line;
      return more;
    };
    if (s.kind === "unknown") {
      return { title: "Biggest catch this week", buttons: [close],
        more: empty(t("A fish this app doesn't have yet"), t("This week's biggest catch is a kind of fish this version of Tamkeen doesn't know. Update the app to see it on the hook.")) };
    }
    if (s.kind === "away" || s.kind === "loading") {
      return { title: "Biggest catch this week", buttons: [close],
        more: empty(t("The trophy post"), t("The biggest fish anyone catches this week hangs here, for players who are online and signed in.")) };
    }
    return { title: "Biggest catch this week",
      more: empty(t("No catch this week yet"), t("The biggest fish anyone catches this week hangs here, with the name of whoever caught it.")),
      buttons: [{ word: "Go fishing", run: () => { d.close(); import("./fishing-ui.js").then((m) => m.openPond()).catch(() => {}); } }, close] };
  });
}

/** The friends' board (the fishing board): me, my friends and my guild-mates, this week. */
async function openFriendsBoard() {
  sfx("tick");
  const { boardRows, boardView } = await import("./fishscreen.js");
  const rows = await boardRows(getGame()).catch(() => null);
  details((d) => ({
    title: "Friends' board",
    more: rows ? boardView(rows) : h(`<p class="gs-state muted">${t("The board shows when you're online and signed in.")}</p>`),
    buttons: [{ word: "Close", primary: true, run: () => d.close() }],
  }));
}
