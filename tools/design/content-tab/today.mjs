// Today's Content tab photographed with made-up test data: node tools/design/content-tab/today.mjs OUT_FOLDER
// It runs the built web app (docs/app) in a hidden browser with a fresh profile: no account, no real data.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { ART } from "./art.mjs";
import { openBrowser, sleep } from "./browser.mjs";
import { SEED } from "./seed.mjs";

const out = resolve(process.argv[2] || ".");
mkdirSync(out, { recursive: true });
const extra = mkdtempSync(join(tmpdir(), "tk-content-art-"));
mkdirSync(join(extra, "test-art"));
for (const [k, v] of Object.entries(ART)) writeFileSync(join(extra, "test-art", `${k}.svg`), v);
const app = resolve(import.meta.dirname, "../../../docs/app");
const b = await openBrowser([app, extra]);
const tidy = () => b.js(`document.querySelectorAll(".lex-offer, .tour, .whatsnew").forEach((x) => x.remove());
  for (const x of document.querySelectorAll("button")) if (/^(Not now|Skip|Skip tour|Got it|Close)$/.test(x.textContent.trim())) x.click(); return document.body.innerText.slice(0, 200);`);
const open = async (hash, wait = 1800) => { await b.js(`location.hash = "#/about"; return 1;`); await sleep(300); await b.js(`location.hash = ${JSON.stringify(hash)}; return 1;`); await sleep(wait); await tidy(); await sleep(300); };
try {
  await b.size(390, 844);
  await b.go("#/welcome"); await sleep(3000);
  await b.js(`const s = await import("/js/store.js");
    await s.saveSettingsPatch({ native_language: "en", study_language: "es", welcome_seen: 1, theme: "light" });
    await new Promise((r) => setTimeout(r, 3000)); return 1;`);
  await b.go("#/library"); await sleep(300);
  await b.send("Page.reload", { ignoreCache: true }); await sleep(4000);
  console.log(JSON.stringify(await tidy())); await sleep(400);
  await open("#/library?show=home", 3500);
  await b.shot(join(out, "new-home.png"));
  await open("#/library?show=youtube"); await b.shot(join(out, "new-youtube.png"));
  const made = await b.js(SEED);
  console.log("episodes", made);
  await b.send("Page.reload", { ignoreCache: true }); await sleep(3500);
  await open("#/library?show=home", 4000); await b.shot(join(out, "home.png"));
  console.log("kinds", await b.js(`return [...document.querySelectorAll("#feed-list .t")].map((x) => x.textContent).join(" | ");`));
  for (const k of ["podcasts", "youtube", "courses", "grammar", "conversation", "reels", "lessons", "favourites", "audiobooks"]) {
    await open(`#/library?show=${k}`); await b.shot(join(out, `${k}.png`));
    console.log(k, "| buttons and links on the page:", await b.js(`return [...document.querySelectorAll("#view button, #view a, #view input, #view select")].filter((x) => x.offsetParent).length;`));
  }
  await open("#/library?show=home"); await b.js(`document.querySelector("#add-fab").click(); return 1;`).catch(() => {}); await sleep(600);
  await open("#/library?show=favourites"); await open("#/library?show=courses"); await b.js(`const f = document.querySelector("#add-fab"); f.click(); return f.offsetParent !== null;`).then((x) => console.log("plus button showing on Words:", x)); await sleep(600);
  await b.shot(join(out, "add.png"));
  await b.size(1280, 800, false);
  await b.send("Page.reload", { ignoreCache: true }); await sleep(3500);
  await open("#/library?show=home", 4000); await b.shot(join(out, "desk-home.png"));
  await open("#/library?show=podcasts"); await b.shot(join(out, "desk-podcasts.png"));
} catch (e) { console.error(e); } finally { console.log(b.logs.slice(0, 6)); await b.close(); }
