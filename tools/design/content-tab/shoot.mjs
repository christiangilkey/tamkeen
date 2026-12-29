// Photographs the boards, a new browser for each: node tools/design/content-tab/shoot.mjs OUT_FOLDER [FOLDER with today.html]
// Also measures them: anything cut off inside a screen is printed. It stops if the PC's free memory falls under 1.8 GB.
import { existsSync } from "node:fs";
import { freemem } from "node:os";
import { join, resolve } from "node:path";
import { openBrowser, sleep } from "./browser.mjs";

const out = resolve(process.argv[2]), today = process.argv[3] && resolve(process.argv[3]);
const free = () => Math.round(freemem() / 1048576);
const enough = (mb) => { if (free() < mb) throw new Error(`stopped: only ${free()} MB free`); };
const measure = `const cut = [];
  for (const s of document.querySelectorAll(".phone, .desk")) { const main = s.querySelector(".main"); if (main.scrollHeight > main.clientHeight + 1) cut.push("main too tall by " + (main.scrollHeight - main.clientHeight) + ": " + main.innerText.slice(0, 30));
    for (const e of main.querySelectorAll("*")) if (e.tagName !== "IMG" && e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) cut.push("wide: " + e.textContent);
    for (const e of main.querySelectorAll(".chips, .door, .btn")) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) cut.push("overflows: " + e.innerText); }
  return { h: Math.ceil(document.querySelector(".board").getBoundingClientRect().height), cut };`;
// ("rtl": the pick with its screens mirrored, as for someone using the app in Arabic; a check, not for the owner)
for (const n of ["A", "B", "C", ...(today && existsSync(join(today, "today.html")) ? ["today"] : []), "rtl"]) {
  enough(2355);
  const b = await openBrowser([import.meta.dirname, ...(today ? [today] : [])]);
  const watch = setInterval(() => { if (free() < 1843) { console.log(`stopping: only ${free()} MB free`); process.exitCode = 5; b.close().then(() => process.exit(5)); } }, 500);
  try {
    await b.size(880, 1200, false, 2);
    await b.go(`${n === "rtl" ? "B" : n}.html`); await sleep(900); await b.js("await document.fonts.ready; return 1;");
    if (n === "rtl") await b.js(`for (const s of document.querySelectorAll(".phone, .desk")) s.dir = "rtl"; return 1;`);
    const m = await b.js(measure);
    console.log(n, m.h, m.cut, `${free()} MB free`);
    await b.shot(join(out, `content-tab-${n}.png`), { x: 0, y: 0, width: 880, height: m.h });
  } finally { clearInterval(watch); await b.close(); }
}
