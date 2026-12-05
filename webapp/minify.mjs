// The published web app's code and styles made smaller (the performance pass, 2026-12-05; the owner chose it knowing
// error reports get harder to read). Only the web build (docs/app, build-web.mjs) is touched: the source, the desktop
// app and the phones' apps stay as written. Gzipped, the code is about a third smaller (3.2 MB -> 2.0 MB over all
// files) and the styles 154 -> 91 KB: less to download on a phone network the first time, and less to unpack each time.
//
// Each file is shrunk on its own (no bundling): the same files, the same addresses, the same imports, so the service
// worker's fingerprints (taken after this step, sw.js "__CODE__") and the preload plan (modgraph.mjs, taken before it)
// are unchanged in kind. Next to each file is its source map (app.js.map), and the file names it at its end: the
// browser fetches a map only when its developer tools are open, so a learner never downloads one, and our own
// debugging maps an error's line and column back to the code as written. The maps are served with the files, not kept
// back: they hold nothing that isn't already public (the repo is public, and these files were served unshrunk before).
import { createRequire } from "node:module";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** Files read as text at run time and run elsewhere, or read by a pattern (each is listed in tests/js/minify.test.mjs's
 * check of every `fetch(new URL("….js"))`): kept exactly as written. */
export const AS_WRITTEN = [
  "js/version.js",          // the update check reads APP_VERSION from it (webupdate.js), and publish-site.mjs too
  "js/extract.js",          // pageimport.js strips its "export {…}" line and runs it inside a page
  "js/youtube-browser.js",  // run inside YouTube's pages (app.js youtubeBrowserScript)
  "js/instagram-phone.js",  // run inside Instagram's pages (reels-phone.js)
];
const SHRINK = /\.(m?js|css)$/;
const ALREADY = /\.min\.m?js$/; // (made small by their makers: pdf.js, tesseract)

/** esbuild, from the phone app's tools (mobile/node_modules, a development tool only: nothing of it is published). */
function esbuild(root) {
  try { return createRequire(join(root, "mobile", "package.json"))("esbuild"); } catch {
    throw new Error("esbuild is missing: run `npm install` in mobile/ (it shrinks the web app's code, webapp/minify.mjs).");
  }
}

/** Shrink every .js/.mjs/.css under `out`'s js/ and css/ (but AS_WRITTEN and *.min.js), writing a .map beside each.
 * Returns { files, before, after } in bytes. */
export function minifyBuild(out, root) {
  const { transformSync } = esbuild(root);
  const stats = { files: 0, before: 0, after: 0 };
  const walk = (dir) => {
    let names;
    try { names = readdirSync(dir); } catch { return; }
    for (const name of names) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      const rel = relative(out, p).split(sep).join("/");
      if (!SHRINK.test(name) || ALREADY.test(name) || AS_WRITTEN.includes(rel)) continue;
      const text = readFileSync(p, "utf8");
      const css = name.endsWith(".css");
      // (sourcefile: how the map names the file as written, shown under "tamkeen" in the developer tools' sources)
      const r = transformSync(text, { loader: css ? "css" : "js", minify: true, sourcemap: "external", sourcefile: `tamkeen:///${rel}`, charset: "utf8" });
      const map = `${name}.map`;
      const code = `${r.code}${css ? `/*# sourceMappingURL=${map} */` : `//# sourceMappingURL=${map}`}\n`;
      writeFileSync(p, code);
      writeFileSync(join(dir, map), r.map);
      stats.files++; stats.before += Buffer.byteLength(text); stats.after += Buffer.byteLength(code);
    }
  };
  for (const d of ["js", "css"]) walk(join(out, d));
  return stats;
}
