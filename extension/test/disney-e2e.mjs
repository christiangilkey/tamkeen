// End-to-end check of the extension's Disney+ part (prototype "disney_plus", the light way) in a real Microsoft
// Edge, against the local stand-in for Disney+'s player (fake-disney.mjs). No Disney, no account, no sign-in: a
// fresh, empty browser profile in a temporary folder. The test build grants the stand-in's address at install, as
// pressing Allow on disney-setup.html does for disneyplus.com.
//   node extension/test/disney-e2e.mjs [--shots DIR] [--headed]
// It checks: the page that allows Disney+ and the web app's link to it; the panel's scripts added only once
// allowed; the panel shows the line on screen as words to tap and the lines watched, with the title's name; a
// word's meaning and Save (marked as from Disney+); and Tamkeen never touches Disney's player (no play, pause,
// seek or speed change) and downloads nothing from it.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LINES, PORT as DPORT, TITLE, start } from "./fake-disney.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : ""; };
const EDGE = process.env.EDGE || ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const shots = arg("shots") || mkdtempSync(join(tmpdir(), "tamkeen-disney-shots-"));
mkdirSync(shots, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "tamkeen-disney-e2e-"));
const extDir = join(work, "extension");
const profile = join(work, "profile");
const PORT = 9337;
const DISNEY = `http://localhost:${DPORT}`;
const WEBAPP = `http://127.0.0.1:${DPORT}/app/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

// ---------- a small DevTools Protocol client (as in e2e.mjs) ----------
class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Set();
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(`${m.error.message} ${m.error.data || ""}`)); else resolve(m.result);
      } else for (const fn of this.listeners) fn(m);
    };
    this.open = new Promise((resolve, reject) => { this.ws.onopen = resolve; this.ws.onerror = reject; });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}
let cdp;
async function evaluate(session, expression) {
  const r = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, session);
  if (r.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text)}`);
  return r.result.value;
}
async function until(what, fn, timeout = 20000, every = 300) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try { last = await fn(); if (last) return last; } catch (e) { last = e.message; }
    await sleep(every);
  }
  throw new Error(`Timed out waiting for ${what} (last: ${JSON.stringify(last)})`);
}
async function targets() { return (await cdp.send("Target.getTargets")).targetInfos; }
const logs = [];
async function attach(targetId) {
  const session = (await cdp.send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
  await cdp.send("Runtime.enable", {}, session).catch(() => {});
  return session;
}
async function shot(session, name) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" }, session);
  const file = join(shots, `${name}.png`);
  writeFileSync(file, Buffer.from(data, "base64"));
  console.log(`      screenshot ${file}`);
  return file;
}
async function click(session, x, y) {
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
    await cdp.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: type === "mouseMoved" ? 0 : 1 }, session);
  }
}
const centre = (session, selector) => evaluate(session, `(() => { const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return null; el.scrollIntoView({ block: "nearest" }); const r = el.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`);
async function page(url, w = 1400, h = 860) {
  const id = (await cdp.send("Target.createTarget", { url })).targetId;
  const s = await attach(id);
  await cdp.send("Page.enable", {}, s);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false }, s);
  return s;
}

// ---------- run ----------
let edge, servers;
try {
  if (!EDGE) throw new Error("Microsoft Edge isn't installed where expected (set EDGE=path to msedge.exe).");
  execFileSync(process.execPath, [join(root, "extension/scripts/build.mjs"), "--out", extDir, "--test-disney", DISNEY,
    "--test-webapp", WEBAPP], { stdio: "inherit" });
  servers = start();
  const flags = [`--user-data-dir=${profile}`, `--load-extension=${extDir}`, `--disable-extensions-except=${extDir}`,
    `--remote-debugging-port=${PORT}`, "--no-first-run", "--no-default-browser-check", "--window-size=1400,900",
    "--disable-features=DisableLoadExtensionCommandLineSwitch", "--autoplay-policy=no-user-gesture-required",
    "--disable-sync", "--no-service-autorun", "--password-store=basic"];
  if (!process.argv.includes("--headed")) flags.push("--headless=new");
  edge = spawn(EDGE, [...flags, "about:blank"], { stdio: "ignore" });
  const version = await until("Edge's DevTools", async () => (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(), 20000);
  cdp = new CDP(version.webSocketDebuggerUrl);
  await cdp.open;
  console.log(`Edge ${version.Browser}`);
  cdp.listeners.add((m) => {
    if (m.method === "Runtime.exceptionThrown") logs.push(`[${m.sessionId?.slice(0, 6)}] ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`);
    else if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) {
      logs.push(`[${m.sessionId?.slice(0, 6)}] ${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`);
    }
  });

  // 1. The extension; the settings the web app would hand it (Arabic, the dictionary first).
  let swSession = null;
  const sw = await until("the extension's background part", async () => {
    for (const t of (await targets()).filter((x) => x.type === "service_worker" && /background\.js$/.test(x.url))) {
      const s = await attach(t.targetId);
      const name = await evaluate(s, `chrome.runtime.getManifest().name`).catch(() => "");
      if (/^Tamkeen for Netflix/.test(name)) { swSession = s; return { ...t, name }; }
      await cdp.send("Target.detachFromTarget", { sessionId: s }).catch(() => {});
    }
    return null;
  }, 15000);
  const extId = new URL(sw.url).host;
  await evaluate(swSession, `chrome.storage.local.set({ settings: { study_language: "ar", learning_languages: ["ar"], ui_language: "en",
    definer_mode: "dictionary_first", lexicon_declined: ["ar"] }, device: { lookup_mode: "detailed", word_pause: true }, settings_at: Date.now() })`);

  // 2. The web app's page learns where the extension's Disney+ page is (its Movies/TV notes link there).
  const appTarget = await until("the web app tab the extension opens", async () => (await targets()).find((t) => t.type === "page" && t.url.startsWith(WEBAPP)), 15000);
  const app = await attach(appTarget.targetId);
  const link = await until("the page marked by the extension", () => evaluate(app, `document.documentElement.dataset.tamkeenDisney || ""`), 10000);
  check("the web app's page is given the extension's Disney+ page", link === `chrome-extension://${extId}/disney-setup.html`, link);

  // 3. That page: allowed (the test build is granted the stand-in at install), the panel's scripts added.
  const setup = await page(link, 900, 640);
  const say = await until("the Disney+ page's words", () => evaluate(setup, `document.querySelector("#say")?.innerText || ""`), 8000);
  check("the Disney+ page says Tamkeen works there once allowed, with Open Disney+", /works on Disney\+/.test(say)
    && /Open Disney\+/.test(await evaluate(setup, `document.querySelector("#row").innerText`)), say.slice(0, 120));
  await shot(setup, "1-disney-setup-allowed");
  const registered = await until("the panel's scripts added to Disney+", () => evaluate(swSession,
    `chrome.scripting.getRegisteredContentScripts({ ids: ["disney"] }).then((r) => r[0] ? r[0].js.join(",") + " @ " + r[0].matches.join(",") : "")`), 8000);
  check("allowed: the panel's scripts are added to Disney+'s pages (only there)", /content\/prime\.js/.test(registered) && /localhost/.test(registered) && !/netflix|amazon|primevideo/.test(registered), registered);

  // 4. A page of titles: no panel.
  const dp = await page(`${DISNEY}/home`);
  await cdp.send("Network.enable", {}, dp);
  const requests = [];
  cdp.listeners.add((m) => { if (m.sessionId === dp && m.method === "Network.requestWillBeSent") requests.push(m.params.request.url); });
  await until("the page of titles", () => evaluate(dp, `!!document.querySelector(".hero")`));
  await sleep(1200);
  check("a page of titles: no panel", !(await evaluate(dp, `!!document.querySelector("tamkeen-prime")`)));

  // 5. The player: the panel comes beside it, with the line on screen, the title's name and the lines watched.
  await cdp.send("Page.navigate", { url: `${DISNEY}/play/${TITLE}` }, dp);
  await until("Tamkeen's panel on the page", () => evaluate(dp, `!!document.querySelector("tamkeen-prime")`), 10000);
  const panelTarget = await until("the panel's page", async () => (await targets()).find((t) => t.url.startsWith(`chrome-extension://${extId}/disney.html`)), 15000);
  const panel = await attach(panelTarget.targetId);
  await until("a line on screen in the panel", () => evaluate(panel, `document.querySelectorAll("#now .w").length`), 15000);
  const nowText = await evaluate(panel, `document.querySelector("#now").innerText`);
  const shownText = await evaluate(dp, `[...document.querySelectorAll(".hive-subtitle-renderer-line")].map((x) => x.innerText).join(" ")`);
  check("the line Disney+ shows is in the panel, as words to tap", !!nowText.trim() && nowText.replace(/\s+/g, " ").trim() === shownText.replace(/^- /, "").replace(/\s+/g, " ").trim(),
    `${nowText} | ${shownText}`);
  const name = await evaluate(panel, `document.querySelector(".nf-name").innerText + " | " + document.querySelector(".nf-sub").innerText`);
  check("the title's name, from the player's top bar", /بيت الأحلام/.test(name) && /S1:E3/.test(name), name);
  await until("three lines watched", () => evaluate(panel, `document.querySelectorAll("#lines .ln").length >= 3`), 15000);
  const watched = await evaluate(panel, `[...document.querySelectorAll("#lines .ln .ln-x")].map((x) => x.innerText)`);
  const want = LINES.map((l) => l.join(" ").replace(/^- /, ""));
  const at = want.indexOf(watched[0]);
  check("the lines watched are listed, in order (a two-line subtitle as one)", at >= 0 && watched[1] === want[(at + 1) % want.length], JSON.stringify(watched.slice(0, 3)));
  const frame = await evaluate(panel, `({ w: innerWidth, h: innerHeight })`);
  const pageSize = await evaluate(dp, `({ w: innerWidth, h: innerHeight })`);
  check("the panel sits at the right edge, clear of the player's top and bottom buttons", frame.w > 300 && frame.w < 420 && pageSize.h - frame.h === 84 + 128, `${JSON.stringify(frame)} in ${JSON.stringify(pageSize)}`);
  check("Disney's page is left as it is (no classes or styles added)", !(await evaluate(dp, `document.documentElement.className + (document.documentElement.getAttribute("style") || "") + (document.querySelector("video").getAttribute("style") || "")`)));
  await sleep(400);
  await shot(dp, "2-disney-player-with-panel");

  // 6. A word tapped: its meaning in the panel, the player playing on.
  await evaluate(panel, `localStorage.setItem("wordPause", "1")`); // (even with "pause on a tapped word" on: the light way never pauses Disney's player)
  await evaluate(dp, `__videoLog.length = 0`);
  const off = { x: pageSize.w - frame.w, y: 84 };
  const word = await until("a word in the first watched line", () => centre(panel, '#lines .ln[data-s="0"] .w'));
  await click(dp, off.x + word.x, off.y + word.y);
  await until("the word popup in the panel", () => evaluate(panel, `!!document.querySelector("#side-pop .word-bubble:not([hidden])")`), 8000);
  const state = await until("a meaning, or the offer to download the dictionary", () => evaluate(panel,
    `document.querySelector("#side-pop .wb-meaning")?.innerText || (document.querySelector('#side-pop [data-act="getmeanings"]') ? "download" : "")`), 20000);
  if (state === "download") {
    const b = await centre(panel, '#side-pop [data-act="getmeanings"]');
    await click(dp, off.x + b.x, off.y + b.y);
  }
  const meaning = await until("the word's meaning", () => evaluate(panel, `document.querySelector("#side-pop .wb-meaning")?.innerText`), 120000, 1000);
  check("tapping a word shows its meaning", !!meaning, meaning);
  const playButtons = await evaluate(panel, `document.querySelectorAll('#side-pop [data-act="word"], #side-pop [data-act="sentence"], #side-pop [data-act="from"]').length`);
  check("the popup has no play buttons (nothing of Disney's sound is played or kept)", playButtons === 0, `${playButtons}`);
  await shot(dp, "3-disney-word-popup");

  // 7. Save: the word waits in the extension, marked as from Disney+ with where it came from.
  const save = await centre(panel, '#side-pop [data-act="save"]');
  await click(dp, off.x + save.x, off.y + save.y);
  const waiting = await until("the saved word waiting in the extension", async () => {
    const all = await evaluate(swSession, `chrome.storage.local.get(null)`);
    return Object.entries(all).find(([k]) => k.startsWith("w:"))?.[1] || null;
  }, 10000).catch(() => null);
  check("Save keeps the word in the extension, from Disney+, with the title's name", waiting && waiting.service === "disney" && waiting.title_id === TITLE
    && /^Disney\+ · بيت الأحلام · S1:E3 · العودة$/.test(waiting.source) && waiting.language === "ar", JSON.stringify(waiting));
  const seen = await evaluate(swSession, `chrome.storage.local.get(null).then((a) => Object.keys(a).filter((k) => k.startsWith("s:")).length)`);
  check("the word looked up is kept as seen (for the web app's list)", seen >= 1, `${seen}`);
  const log = await evaluate(dp, `__videoLog.join(",")`);
  const video = await evaluate(dp, `(() => { const v = document.querySelector("video"); return { rate: v.playbackRate }; })()`);
  check("Tamkeen never controlled Disney's player (no pause, play, seek or speed change)", !log && video.rate === 1, `log "${log}", ${JSON.stringify(video)}`);

  // 8. Subtitles off in Disney+'s menu: the panel says how to turn them on (it never turns them on itself).
  await evaluate(dp, `window.__subsOn = false`);
  await cdp.send("Page.reload", {}, dp);
  await evaluate(dp, `window.__subsOn = false`).catch(() => {});
  const panel2Target = await until("the panel again", async () =>
    (await targets()).find((t) => t.url.startsWith(`chrome-extension://${extId}/disney.html`) && t.targetId !== panelTarget.targetId), 15000);
  const panel2 = await attach(panel2Target.targetId);
  await evaluate(dp, `window.__subsOn = false`).catch(() => {});
  const note = await until("the note to turn subtitles on", () => evaluate(panel2, `document.querySelector("#notes")?.innerText || ""`).then((s) => /Disney\+'s subtitle menu/.test(s) && s), 10000).catch(() => "");
  check("no subtitles on: it says to turn them on in Disney+'s menu", !!note, note);

  // 9. Nothing was downloaded from Disney+ by Tamkeen: the page's own requests are only its pages and its video.
  const extra = requests.filter((u) => !/\/home|\/play\/|\/sample\.webm|favicon/.test(u) && !u.startsWith("chrome-extension://") && !u.startsWith("data:"));
  check("Tamkeen fetched nothing from Disney+ (no subtitle or video files)", !extra.length, extra.slice(0, 5).join(" "));
} catch (e) {
  check("the run finished", false, e.message);
} finally {
  try { if (cdp) await cdp.send("Browser.close"); } catch { /* closed */ }
  if (edge) { try { edge.kill(); } catch { /* gone */ } }
  if (servers) servers.close();
  await sleep(800);
  try { rmSync(work, { recursive: true, force: true }); } catch { /* Edge still letting go of its profile */ }
}
const failed = results.filter((r) => !r.ok);
if (failed.length && logs.length) console.log(`\nErrors and warnings in the pages:\n${logs.slice(-30).join("\n")}`);
console.log(`\n${results.length - failed.length}/${results.length} checks passed. Screenshots: ${shots}`);
process.exit(failed.length ? 1 : 0);
