// The real app with content_doors on, photographed with made-up test data:
//   node tools/design/content-tab/doors.mjs OUT_FOLDER [CASE ...]       (after APP_VERSION=... node mobile/scripts/build-www.mjs)
// CASE = name:hash[:WIDTHxHEIGHT][:dark][:rtl][:empty][:tools][:foot][:off]. Prints what overflows the screen and any page error.
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { freemem, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ART } from "./art.mjs";
import { openBrowser, sleep } from "./browser.mjs";
import { SEED } from "./seed.mjs";

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const repo = resolve(import.meta.dirname, "../../..");
const extra = mkdtempSync(join(tmpdir(), "tk-content-art-"));
mkdirSync(join(extra, "test-art"));
for (const [k, v] of Object.entries(ART)) writeFileSync(join(extra, "test-art", `${k}.svg`), v);
cpSync(join(repo, "docs/app/index.html"), join(extra, "index.html"));
const free = () => Math.round(freemem() / 1048576);
const cases = process.argv.slice(3).map((c) => { const [name, hash, ...o] = c.split(":"); const size = o.find((x) => /^\d+x\d+$/.test(x)) || "390x844"; return { name, hash, o, size: size.split("x").map(Number) }; });
if (free() < 2355) { console.log(`only ${free()} MB free`); process.exit(3); }
const b = await openBrowser([extra, join(repo, "mobile/www"), join(repo, "docs/app")]);
const watch = setInterval(() => { if (free() < 1843) { console.log(`stopping: only ${free()} MB free`); b.close().then(() => process.exit(5)); } }, 500);
const tidy = () => b.js(`document.querySelectorAll(".lex-offer, .tour, .whatsnew").forEach((x) => x.remove());
  for (const x of document.querySelectorAll("button")) if (/^(Not now|Skip|Skip tour|Got it)$/.test(x.textContent.trim())) x.click(); return document.body.innerText.slice(0, 300);`);
const reload = async () => { await b.send("Page.reload", { ignoreCache: true }); await sleep(3500); await tidy(); };
const theme = (dark, rtl) => b.js(`const s = await import("/js/store.js"); await s.saveSettingsPatch({ theme: "${dark ? "dark" : "light"}" }); document.documentElement.dataset.theme = "${dark ? "dark" : "light"}"; document.documentElement.dir = "${rtl ? "rtl" : "ltr"}"; return 1;`);
const measure = `const W = document.documentElement.clientWidth, bad = [];
  if (document.documentElement.scrollWidth > W) bad.push("page wider by " + (document.documentElement.scrollWidth - W));
  for (const e of document.querySelectorAll("#view *")) { if (!e.offsetParent || e.closest(".door-chips, svg")) continue; const r = e.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1)) bad.push("off the side: " + e.className + " " + (e.textContent || "").trim().slice(0, 30));
    if (!e.children.length && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) bad.push("cut: " + e.className + " " + e.textContent.slice(0, 40)); }
  const small = [...document.querySelectorAll("#view button, #view a")].filter((e) => e.offsetParent && e.tabIndex >= 0 && !e.closest(".title") && e.getBoundingClientRect().height < 36).map((e) => (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 30));
  return { bad: bad.slice(0, 8), small: small.slice(0, 6), errors: document.querySelector(".toast.error")?.textContent || "" };`;
let seeded = false;
const seed = async () => { if (seeded) return; seeded = true; console.log("things:", await b.js(SEED)); await reload(); };
try {
  await b.size(390, 844);
  await b.go("#/welcome"); await sleep(3500);
  await b.js(`localStorage.setItem("tamkeenPrototype", "1"); const s = await import("/js/store.js"); const p = await import("/js/prototype.js"); p.setPrototype?.(true);
    await s.saveSettingsPatch({ native_language: "en", study_language: "es", welcome_seen: 1, theme: "light" }); await new Promise((r) => setTimeout(r, 2500)); return 1;`);
  await b.go("#/library"); await sleep(300); await reload();
  console.log(JSON.stringify((await tidy()).slice(0, 160)));
  for (const c of [...cases.filter((x) => x.o.includes("empty")), ...cases.filter((x) => !x.o.includes("empty"))]) {
    if (!c.o.includes("empty")) await seed();
    await b.size(c.size[0], c.size[1], c.size[0] < 900);
    await b.js(`location.hash = "#/about"; return 1;`); await sleep(400);
    await theme(c.o.includes("dark"), c.o.includes("rtl")); await sleep(200);
    await b.js(`location.hash = ${JSON.stringify(c.hash)}; return 1;`); await sleep(2600); await tidy(); await sleep(200);
    if (c.o.includes("tools")) { await b.js(`document.querySelector("#door-tools").click(); return 1;`); await sleep(300); }
    if (c.o.includes("add")) { await b.js(`document.querySelector("#add-fab").click(); return 1;`); await sleep(700); }
    if (c.o.includes("more")) { await b.js(`document.querySelector(".top-more").click(); return 1;`); await sleep(500); }
    if (c.o.includes("row")) { await b.js(`document.querySelector(".yt-more").click(); return 1;`); await sleep(500); }
    if (c.o.includes("foot")) { await b.js(`for (const e of document.querySelectorAll("*")) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 1e5; scrollTo(0, 1e5); return 1;`); await sleep(400); }
    console.log(c.name, JSON.stringify(await b.js(measure)), `${free()} MB free`);
    await b.shot(join(out, `${c.name}.png`));
  }
} catch (e) { console.error(e); process.exitCode = 1; } finally { clearInterval(watch); console.log("page errors:", b.logs.slice(0, 6)); await b.close(); }
