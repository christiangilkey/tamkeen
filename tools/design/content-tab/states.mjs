// Every door as an ordinary user has it (prototype mode off, content_doors on), made-up data, nothing leaves the computer:
//   node tools/design/content-tab/states.mjs OUT_FOLDER [CASE ...]        (after node mobile/scripts/build-www.mjs)
// CASE = name|hash[|WIDTHxHEIGHT][|dark][|ui=ar][|empty][|dli][|class][|lots][|long][|js=CODE][|full]. `js`: run in the page before
// the picture; what it returns is printed. Prints what goes off the screen, what is cut, small buttons and page errors.
import { mkdirSync } from "node:fs";
import { freemem } from "node:os";
import { join, resolve } from "node:path";
import { sleep } from "./browser.mjs";
import { MORE, openApp } from "./ready.mjs";
import { SEED } from "./seed.mjs";
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const free = () => Math.round(freemem() / 1048576);
const LONG = "Una conversación larguísima sobre la historia de los ferrocarriles, los pueblos que cruzaban y la gente que los esperaba cada mañana";
const cases = process.argv.slice(3).map((c) => { const [name, hash, ...o] = c.split("|"); const get = (k) => { const x = o.find((y) => y.startsWith(k + "=")); return x ? x.slice(k.length + 1) : ""; };
  return { name, hash, o, js: get("js"), ui: get("ui") || "en", lang: get("study") || "es", size: (o.find((x) => /^\d+x\d+$/.test(x)) || "390x844").split("x").map(Number) }; });
const b = await openApp();
const watch = setInterval(() => { if (free() < 2560) { console.log(`stopping: only ${free()} MB free`); b.close().then(() => process.exit(5)); } }, 1000);
const tidy = () => b.js(`document.querySelectorAll(".lex-offer, .tour, .whatsnew, .toast").forEach((x) => x.remove()); for (const x of document.querySelectorAll("button")) if (/^(Not now|Skip|Skip tour|Got it)$/.test(x.textContent.trim())) x.click(); return 1;`);
const MEASURE = `const W = document.documentElement.clientWidth, bad = [], vis = (e) => e.offsetParent !== null;
  if (document.documentElement.scrollWidth > W) bad.push("page wider by " + (document.documentElement.scrollWidth - W));
  for (const e of document.querySelectorAll("#view *, .modal-back *")) { if (!vis(e) || e.closest(".door-chips, svg, .sub-list, .vocab-tabs")) continue; const r = e.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1)) bad.push("off the side: " + e.className + " " + (e.textContent || "").trim().slice(0, 30));
    if (!e.children.length && !e.closest(".sub, small, .waiting, .title") && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) bad.push("cut: " + e.className + " " + e.textContent.slice(0, 40)); }
  const states = [...document.querySelectorAll(".dr-state")].filter(vis), over = states.filter((x) => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1).map((x) => x.dataset.state + " " + x.scrollHeight + "/" + x.clientHeight + " " + x.scrollWidth + "/" + x.clientWidth);
  const rows = [...new Set([...document.querySelectorAll(".yt-card")].filter(vis).map((x) => Math.round(x.getBoundingClientRect().height)))];
  return { h1: document.querySelector("#door-band:not([hidden]) h1")?.textContent || "", chip: document.querySelector(".door-chips .on")?.textContent || "", rows: document.querySelectorAll(".yt-card").length, heights: rows.slice(0, 6), over: over.slice(0, 5), bad: [...new Set(bad)].slice(0, 8),
    movies: /Movies|Netflix|Prime Video/.test(document.body.innerText), error: document.querySelector(".toast.error, .fixit")?.textContent || "" };`;
const groupOf = (c) => (c.o.includes("empty") ? 0 : c.o.includes("dli") || c.o.includes("class") ? 3 : c.o.includes("lots") || c.o.includes("long") ? 2 : 1);
let group = -1, set = "";
try {
  await b.size(390, 844); await b.go("#/welcome"); await sleep(3500);
  for (const c of cases.sort((x, y) => groupOf(x) - groupOf(y))) {
    const g = groupOf(c);
    if (g >= 1 && group < 1) { await b.js(SEED); }
    if (g >= 2 && group < 2) await b.js(`const s = await import("/js/store.js"); const e1 = s.lib.episodes.find((x) => x.uid === "e1"), y = s.lib.episodes.find((x) => x.uid === "y2");
      for (let i = 0; i < 260; i++) s.lib.episodes.push({ ...(i % 2 ? e1 : y), uid: "z" + i, guid: "z" + i, title: i % 7 ? "Episodio " + i : ${JSON.stringify(LONG)}, transcript_rev: i % 3 ? 1 : 0, created_at: Date.now() / 1000 - i * 9000 });
      s.lib.feeds.find((f) => f.uid === "f2").title = ${JSON.stringify(LONG.slice(0, 80))}; s.saveLibrary(); await s.flushLibrary(); return 1;`);
    const who = [c.ui, c.o.includes("dark"), c.lang, c.o.includes("dli"), c.o.includes("class")].join();
    if (who !== set || g !== group) {
      await b.js(`const s = await import("/js/store.js"); await s.saveSettingsPatch({ native_language: ${JSON.stringify(c.ui)}, ui_language: ${JSON.stringify(c.ui)}, study_language: ${JSON.stringify(c.lang)}, welcome_seen: 1, theme: "${c.o.includes("dark") ? "dark" : "light"}",
        dli_student: "${c.o.includes("dli") ? "on" : ""}", dli_language: "${c.o.includes("dli") ? c.lang : ""}", dli_key: "${c.o.includes("dli") ? "A".repeat(43) + "=" : ""}" }); for (const [k, v] of [["tamkeenDliShare", JSON.stringify({ user: "u1", language: "es" })], ["tamkeenDliService", "on"]]) { if (${c.o.includes("class")}) localStorage.setItem(k, v); else localStorage.removeItem(k); }
        await new Promise((r) => setTimeout(r, 900)); return 1;`);
      await b.send("Page.reload", { ignoreCache: true }); await sleep(3200); await tidy();
    }
    if (g >= 1) { await b.js(MORE); }
    set = who; group = g;
    await b.size(c.size[0], c.size[1], c.size[0] < 900);
    await b.js(`location.hash = "#/about"; return 1;`); await sleep(350);
    await b.js(`location.hash = ${JSON.stringify(c.hash)}; return 1;`); await sleep(2200); await tidy(); await sleep(150);
    await b.js(`document.documentElement.dataset.theme = "${c.o.includes("dark") ? "dark" : "light"}"; document.querySelectorAll(".modal-back").forEach((x) => x.remove()); return 1;`); await sleep(900);
    let said; if (c.js) { said = await b.js(c.js).catch((e) => `ERR ${e.message}`); await sleep(700); }
    console.log(c.name, JSON.stringify(await b.js(MEASURE)), said === undefined ? "" : JSON.stringify(said));
    await b.shot(join(out, `${c.name}.png`));
  }
} catch (e) { console.error(e); process.exitCode = 1; } finally { clearInterval(watch); console.log("page errors:", b.logs.slice(0, 6)); await b.close(); }
