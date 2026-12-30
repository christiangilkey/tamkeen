// How the ways out of an area (roads, a road under fog, a fog portal, the sealed door) tell where they lead. Nothing floats over the
// picture (Chris, 2026-12-30, of the boxes that stood over each: "This 3 constant floating image thing for showing you where the
// portals are or where they're going to is just obnoxious"):
//   in the world      a wooden signpost with one small picture, the zone's (drawPost); fog, a portal and seals show by themselves
//   close to a way    the button under the window says the rest: its word and meaning, the place, its chests (wayWords)
//   away from them    nothing
//
//   sealFrame(since)  the sealed door's picture, `since` ms after its flashcard was answered
import { t as tr } from "../i18n.js";

/** Its three seals break one after the other, then it swings open: door_sealed.png's frames 1-3, 4, 5. */
export const SEAL_STEP = 130;
export const sealFrame = (since) => (since < 3 * SEAL_STEP ? 1 + Math.floor(Math.max(0, since) / SEAL_STEP) : since < 3 * SEAL_STEP + 260 ? 4 : 5);

/** The two lines at a way, from its label (advdoors-ui.js doorLabels): {word, first, second}. `word`: in the language being learned,
 * shown in its own direction and font before `first`. */
export function wayWords(L) {
  if (!L || !L.title) return null;
  const chests = L.chests ? (L.chests === 1 ? tr("1 chest") : tr("{0} chests", L.chests)) : "", list = (...x) => x.filter(Boolean).join(" · ");
  if (L.kind === "arch" && L.word) return { word: L.title, first: L.sub && L.sub !== L.title ? L.sub : "", second: list(L.name, chests) };
  return { word: "", first: L.title, second: list(L.sub !== L.title && L.sub, chests) };
}

const R = Math.round;
/** A signpost standing at x, y (its foot): a small board with the picture of `element`'s zone; no words. For any canvas:
 * `want(file)` gives a picture or null while it loads. (word_board_wood.png is 64 px wide: its two ends side by side.) */
export function drawPost(g, x, y, { element = null } = {}, want) {
  const post = want("adventure/things/signpost.png"), board = want("adventure/things/word_board_wood.png"), icon = element ? want(`icon/type_${element}.png`) : null;
  const X = R(x), Y = R(y);
  g.fillStyle = "rgba(46, 34, 47, 0.35)"; g.beginPath(); g.ellipse(X, Y + 2, 11, 3, 0, 0, Math.PI * 2); g.fill();
  if (post) g.drawImage(post, 0, 25, 32, 23, X - 16, Y - 18, 32, 23);
  if (board) { g.drawImage(board, 0, 0, 14, 28, X - 14, Y - 44, 14, 28); g.drawImage(board, 50, 0, 14, 28, X, Y - 44, 14, 28); }
  if (icon) g.drawImage(icon, X - 8, Y - 38, 16, 16);
}
