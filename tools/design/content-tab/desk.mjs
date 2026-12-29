// The browser half of desk.py: opens the computer app's page and photographs the doors, a list and a row's menu.
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { openBrowser, sleep } from "./browser.mjs";
const [out, port] = [resolve(process.argv[2]), process.argv[3]];
mkdirSync(out, { recursive: true });
const home = `http://127.0.0.1:${port}`;
const b = await openBrowser([], home);
const go = async (hash) => { await b.js(`location.hash = "#/about"; return 1;`); await sleep(300); await b.js(`location.hash = ${JSON.stringify(hash)}; return 1;`); await sleep(1800); await b.js(`document.querySelectorAll(".modal-back, .tour, .toast, .whatsnew").forEach((x) => x.remove()); return 1;`); };
const see = () => b.js(`return { h1: document.querySelector("#door-band h1")?.textContent, doors: [...document.querySelectorAll(".door-name")].map((x) => x.textContent), states: [...document.querySelectorAll(".dr-state")].map((x) => x.dataset.state + ": " + x.innerText.replace(/\\s+/g, " ") + " " + Math.round(x.getBoundingClientRect().height)), rows: [...new Set([...document.querySelectorAll(".yt-card")].map((x) => Math.round(x.getBoundingClientRect().height)))], wide: document.documentElement.scrollWidth - innerWidth, acts: [...document.querySelectorAll(".is-act")].map((x) => x.textContent.trim()) };`);
try {
  await b.size(1280, 820, false, 1.5);
  await b.send("Page.navigate", { url: `${home}/#/welcome` }); await sleep(4000);
  // (prototype mode, as this copy may still have the switch off; Movies/TV is then there too, so no picture of it is shown to anyone)
  await b.js(`const app = await import("/js/app.js"); await app.saveSettings({ native_language: "en", study_language: "es", ui_language: "en", welcome_seen: 1, theme: "light" }); if (${!process.argv.includes("released")}) localStorage.setItem("tamkeenPrototype", "1"); return 1;`);
  await b.send("Page.reload", { ignoreCache: true }); await sleep(3500);
  await go("#/library"); console.log("doors", JSON.stringify(await see())); await b.shot(join(out, "desk-doors.png"));
  await b.js(`document.querySelector(".top-more").click(); return 1;`); await sleep(500); console.log("the ⋯", JSON.stringify((await see()).acts));
  await go("#/library?show=podcasts"); console.log("podcasts", JSON.stringify(await see())); await b.shot(join(out, "desk-podcasts.png"));
  await go("#/library?show=watch"); console.log("watch", JSON.stringify(await see())); await b.shot(join(out, "desk-watch.png"));
} catch (e) { console.error(e); process.exitCode = 1; } finally { console.log("page errors:", b.logs.slice(0, 5)); await b.close(); }
