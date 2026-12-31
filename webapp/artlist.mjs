// The web app's pictures and fonts, each with a short fingerprint of its bytes, for the service worker (webapp/sw.js
// "__ART__"): a picture it has kept whose fingerprint is this build's is shown straight from the copy, with no wait
// for the network; one that has changed, or that it hasn't got, comes from the network. build-web.mjs writes it in.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const ART_DIRS = ["game-art", "screenshots", "icons", "fonts"];

/** SHA-1 of `bytes`, its first 12 hex digits (the service worker works out the same: sw.js fingerprint()). */
export const fingerprint = (bytes) => createHash("sha1").update(bytes).digest("hex").slice(0, 12);

/** The page's own code, styles and words (sw.js "__CODE__": served from a copy that is this build's, no round trip). */
export const CODE_DIRS = ["js", "css", "i18n"];

/** {"game-art/egg/spark.png": "<fingerprint>", ...} for every file under `root`'s game-art/, screenshots/, icons/ and fonts/
 * (or under `dirs`). */
export function artList(root, dirs = ART_DIRS) {
  const out = {};
  const walk = (dir) => {
    let names;
    try { names = readdirSync(dir); } catch { return; }
    for (const name of names.sort()) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else out[relative(root, p).split(sep).join("/")] = fingerprint(readFileSync(p));
    }
  };
  for (const d of dirs) walk(join(root, d));
  return out;
}

/** The same for the code, styles and words: {"js/app.js": "<fingerprint>", ...}. Not the source maps beside the
 * shrunk files (minify.mjs): the browser asks for one only when its developer tools are open, so the service worker
 * doesn't keep them. */
export const codeList = (root) => Object.fromEntries(Object.entries(artList(root, CODE_DIRS)).filter(([rel]) => !rel.endsWith(".map")));
