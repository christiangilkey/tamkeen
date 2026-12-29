// With content_doors off, is Content exactly as it was? The released web app (docs/app) and this branch's build are each
// opened with the same made-up library, and the page's HTML and pictures are compared: node tools/design/content-tab/same.mjs
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ART } from "./art.mjs";
import { openBrowser, sleep } from "./browser.mjs";
import { SEED } from "./seed.mjs";
const repo = resolve(import.meta.dirname, "../../..");
const extra = mkdtempSync(join(tmpdir(), "tk-content-art-"));
mkdirSync(join(extra, "test-art"));
for (const [k, v] of Object.entries(ART)) writeFileSync(join(extra, "test-art", `${k}.svg`), v);
const own = mkdtempSync(join(tmpdir(), "tk-content-index-"));
cpSync(join(repo, "docs/app/index.html"), join(own, "index.html"));
async function read(roots) {
  const b = await openBrowser(roots), seen = {};
  try {
    await b.size(390, 844); await b.go("#/welcome"); await sleep(3000);
    await b.js(`const s = await import("/js/store.js"); await s.saveSettingsPatch({ native_language: "en", study_language: "es", welcome_seen: 1, theme: "light" }); await new Promise((r) => setTimeout(r, 1500)); return 1;`);
    await b.js(SEED); await b.go("#/library?show=podcasts"); await b.send("Page.reload", { ignoreCache: true }); await sleep(3500);
    for (const [w, k] of [[390, "podcasts"], [390, "youtube"], [390, "home"], [1280, "podcasts"], [1280, "lessons"]]) {
      await b.size(w, 844, w < 900); await b.js(`location.hash = "#/about"; return 1;`); await sleep(300);
      await b.js(`location.hash = "#/library?show=${k}"; return 1;`); await sleep(1500);
      seen[`${w} ${k}`] = await b.js(`document.querySelectorAll(".tour").forEach((x) => x.remove()); const boxes = [...document.querySelectorAll("${k === "home" ? ".topbar *, .lib-bar *, #feed-list *" : ".topbar *, #view *"}")].map((e) => { const r = e.getBoundingClientRect(); return e.tagName + "." + e.getAttribute("class") + [r.x, r.y, r.width, r.height].map(Math.round) + getComputedStyle(e).color + (e.children.length ? "" : e.textContent); }); return boxes;`);
    }
    if (b.logs.length) console.log("page errors:", b.logs.slice(0, 3));
  } finally { await b.close(); }
  return seen;
}
const before = await read([extra, join(repo, "docs/app")]), after = await read([own, extra, join(repo, "mobile/www"), join(repo, "docs/app")]);
for (const k of Object.keys(before)) {
  const diff = before[k].map((x, i) => (x === after[k][i] ? "" : `${x}  =>  ${after[k][i]}`)).filter(Boolean);
  console.log(k, before[k].length, after[k].length, before[k].length === after[k].length && !diff.length ? "the same" : `DIFFERENT ${diff.slice(0, 2).join("\n   ")}`);
}
