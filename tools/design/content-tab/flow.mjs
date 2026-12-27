// Walks the doors in the real app (content_doors on), made-up data: node tools/design/content-tab/flow.mjs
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
cpSync(join(repo, "docs/app/index.html"), join(extra, "index.html"));
const b = await openBrowser([extra, join(repo, "mobile/www"), join(repo, "docs/app")]);
const now = () => b.js(`document.querySelectorAll(".tour").forEach((x) => x.remove()); return { at: location.hash, h1: document.querySelector("#door-band:not([hidden]) h1")?.textContent || "", chip: document.querySelector(".door-chips .on")?.textContent || "", doors: document.querySelectorAll("#lib-home:not([hidden]) .door").length, rows: document.querySelectorAll(".yt-card").length, focus: document.activeElement?.getAttribute("aria-label") || document.activeElement?.className || "" };`);
const check = (what, ok, x) => { console.log(ok ? "ok  " : "BAD ", what, ok ? "" : JSON.stringify(x)); if (!ok) process.exitCode = 1; };
const key = async (k, code) => { for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, ...(k === "Enter" && type === "keyDown" ? { text: "\r" } : {}) }); await sleep(900); };
const go = async (hash) => { await b.js(`location.hash = ${JSON.stringify(hash)}; return 1;`); await sleep(1300); return now(); };
try {
  await b.size(390, 844); await b.go("#/welcome"); await sleep(3000);
  await b.js(`localStorage.setItem("tamkeenPrototype", "1"); const s = await import("/js/store.js"); await s.saveSettingsPatch({ native_language: "en", study_language: "es", welcome_seen: 1, theme: "light" }); await new Promise((r) => setTimeout(r, 1500)); return 1;`);
  await b.js(SEED); await b.go("#/library"); await sleep(600); await b.send("Page.reload", { ignoreCache: true }); await sleep(3500);
  let x = await now(); check("Content opens on the doors", x.doors === 7 && !x.h1, x);
  await b.js(`document.querySelector('[data-door="watch"]').focus(); return 1;`); await key("Enter", 13); await sleep(600);
  x = await now(); check("Enter on a door opens it, on All", x.h1 === "Watch" && x.chip === "All" && x.rows === 5, x);
  await b.js(`[...document.querySelectorAll(".door-chips a")].find((a) => a.textContent === "YouTube").click(); return 1;`); await sleep(1300);
  x = await now(); check("a chip narrows it", x.chip === "YouTube" && x.rows === 4, x);
  await b.js(`history.back(); return 1;`); await sleep(1300); x = await now(); check("back: All again", x.chip === "All", x);
  await b.js(`history.back(); return 1;`); await sleep(1300); x = await now(); check("back: the doors", x.doors === 7, x);
  x = await go("#/library?show=podcasts"); check("old link: podcasts", x.h1 === "Listen" && x.chip === "Podcasts" && x.rows > 0, x);
  const feed = await b.js(`return document.querySelector("#podcast-list a[href^='#/feed/']").getAttribute("href");`);
  x = await go(feed); check("old link: one podcast", x.h1 === "Listen" && x.chip === "Podcasts" && x.rows > 0, x);
  for (const [k, h] of [["audiobooks", "Listen"], ["audio", "Listen"], ["videos", "Watch"], ["reels", "Watch"], ["books", "Read"], ["pages", "Read"], ["courses", "Learn"], ["grammar", "Learn"], ["conversation", "Speak"], ["lessons", "My files"], ["favourites", "Favourites"]]) { x = await go(`#/library?show=${k}`); check(`old link: ${k}`, x.h1 === h && x.at.includes(k), x); }
  await go("#/library?show=watch");
  await b.js(`document.querySelector(".yt-more").focus(); document.querySelector(".yt-more").click(); return 1;`); await sleep(600);
  const open = await b.js(`return document.querySelectorAll(".is-act").length;`); await key("Escape", 27);
  check("a row's menu opens, and Escape closes it", open >= 4 && !(await b.js(`return document.querySelectorAll(".is-act").length;`)), open);
  x = await now(); check("Escape stays on the page", x.h1 === "Watch", x);
  await b.js(`document.querySelector(".top-more").click(); return 1;`); await sleep(400);
  check("the top menu has the three", (await b.js(`return document.querySelectorAll(".is-act").length;`)) >= 2, 0); await key("Escape", 27);
  await go("#/settings"); check("elsewhere the top bar is as before", await b.js(`return document.querySelector(".top-more").offsetParent === null && document.querySelector(".top-help").offsetParent !== null;`), 0);
  x = await go("#/library"); check("Content again: the doors", x.doors === 7, x);
} catch (e) { console.error(e); process.exitCode = 1; } finally { console.log("page errors:", b.logs.slice(0, 4)); await b.close(); }
