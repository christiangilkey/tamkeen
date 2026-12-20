// End-to-end check of the extension's YouTube part (prototype "extension_youtube") in a real Microsoft Edge, against a
// local stand-in for YouTube's video page and the real web app (fake-youtube.mjs). No YouTube, no account: a fresh,
// empty browser profile in a temporary folder. The test build grants the stand-in's address at install, as pressing
// Allow on youtube-setup.html does for youtube.com.
//   node extension/test/youtube-e2e.mjs [--shots DIR] [--headed] [--store-picture PNG]
// It checks: nothing shows while the prototype is off; the study language's own captions become a lesson (after an
// advert, never the advert's words); automatic captions are called that; a video without them says so; the messages for
// a sign-in, a live video and an empty file; the web app's refused video sent to YouTube and back; and that only the
// player itself asks for captions.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PORT as YPORT, WORDS, start } from "./fake-youtube.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : ""; };
const EDGE = process.env.EDGE || ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const shots = arg("shots") || mkdtempSync(join(tmpdir(), "tamkeen-youtube-shots-"));
mkdirSync(shots, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "tamkeen-youtube-e2e-"));
const extDir = join(work, "extension");
const profile = join(work, "profile");
const PORT = 9338;
const YOUTUBE = `http://localhost:${YPORT}`;
const WEBAPP = `http://127.0.0.1:${YPORT}/app/`;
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
/** The store's picture of the button (1280 x 800): the stand-in page dressed as a plain video page round PICTURE, a frame
 *  of the sample video (make_store_images.py). No YouTube logo or real video; the button and its box are the real ones. */
async function storeShot(session, picture) {
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, session);
  await evaluate(session, `(() => {
    const css = document.createElement("style");
    css.textContent = "body{overflow:hidden;font-family:'Segoe UI',sans-serif}#movie_player{width:912px;height:513px;margin:32px 0 0 32px;border-radius:12px;background:url(data:image/png;base64,${picture}) center/cover}"
      + "#movie_player video{display:none}h1{margin:20px 32px 4px!important;font-size:22px;font-weight:600}.by{margin:0 32px;color:#aaa}.next{position:absolute;left:976px;top:32px;width:272px}"
      + ".next div{height:84px;margin-bottom:16px;border-radius:8px;background:#1c1c1c}";
    document.head.append(css);
    document.querySelector("h1").textContent = "Sample video: an evening in the city";
    document.querySelector("h1").insertAdjacentHTML("afterend", '<div class="by">Captions: Arabic</div><div class="next">' + "<div></div>".repeat(6) + "</div>");
  })(); true`);
  await sleep(600);
  await shot(session, "store-youtube");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1400, height: 860, deviceScaleFactor: 1, mobile: false }, session);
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
  execFileSync(process.execPath, [join(root, "extension/scripts/build.mjs"), "--out", extDir, "--test-youtube", YOUTUBE,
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

  // 1. The extension.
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

  /** The box's words and buttons on a video page (its shadow root is closed: read through DevTools). */
  async function box(session) {
    const { root: doc } = await cdp.send("DOM.getDocument", { depth: -1, pierce: true }, session);
    const find = (n, test) => { if (test(n)) return n;
      for (const c of [...(n.children || []), ...(n.shadowRoots || [])]) { const f = find(c, test); if (f) return f; } return null; };
    const host = find(doc, (n) => n.nodeName === "TAMKEEN-YOUTUBE");
    if (!host) return null;
    const words = [], buttons = [];
    const walk = (n) => { if (n.nodeName === "#text") words.push(n.nodeValue);
      if (n.nodeName === "BUTTON") buttons.push({ id: n.nodeId, text: (n.children || []).map((c) => c.nodeValue || "").join("") });
      for (const c of [...(n.children || []), ...(n.shadowRoots || [])]) walk(c); };
    walk(host);
    return { text: words.join(" "), buttons };
  }
  const says = (session, words, ms = 15000) => until(`"${words}"`, async () => { const b = await box(session); return b && b.text.includes(words) ? b : null; }, ms, 150);
  async function press(session, label) {
    const b = (await says(session, label)).buttons.find((x) => x.text === label);
    const { model } = await cdp.send("DOM.getBoxModel", { nodeId: b.id }, session);
    const q = model.border;
    await click(session, (q[0] + q[4]) / 2, (q[1] + q[5]) / 2);
    return { w: q[4] - q[0], h: q[5] - q[1] };
  }
  const watch = (id) => page(`${YOUTUBE}/watch?v=${id}`);
  const lessons = (s) => evaluate(s, `import("/app/js/backend.js").then((m) => m.handle("/episodes", "GET")).then(async (l) => {
    const m = await import("/app/js/backend.js"); const out = [];
    for (const e of l.items) { const t = await m.handle("/episodes/" + e.id + "/transcript", "GET").catch(() => null);
      out.push({ id: e.id, title: e.title, text: JSON.stringify(t || "") }); } return out; })`);

  // 2. The web app as a learner of Arabic, prototype mode off: nothing on YouTube's pages.
  const appTarget = await until("the web app tab the extension opens", async () => (await targets()).find((t) => t.type === "page" && t.url.startsWith(WEBAPP)), 15000);
  const app = await attach(appTarget.targetId);
  await cdp.send("Page.enable", {}, app);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false }, app);
  await until("the web app", () => evaluate(app, `!!document.querySelector("#view") && document.readyState === "complete"`));
  for (let go = 0; go < 4; go++) {
    await evaluate(app, `new Promise((resolve, reject) => { const r = indexedDB.open("aps", 1);
      r.onupgradeneeded = () => { for (const n of ["kv", "transcripts", "audio"]) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); };
      r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); const s = tx.objectStore("kv");
        const g = s.get("settings"); g.onsuccess = () => { s.put({ ...(g.result || {}), welcome_seen: true, onboarded: true, study_language: "ar",
          learning_languages: ["ar"], ui_language: "en", definer_mode: "dictionary_first", lexicon_declined: ["ar"] }, "settings"); };
        tx.oncomplete = () => resolve(true); tx.onerror = () => reject(tx.error); }; r.onerror = () => reject(r.error); })`);
    await cdp.send("Page.reload", {}, app);
    await sleep(500);
    const learns = await until("the web app again", () => evaluate(app, `document.readyState === "complete" && import("/app/js/backend.js").then((m) => m.handle("/settings", "GET")).then((s) => s.study_language || "none")`));
    if (learns === "ar") break;
  }
  const handed = (on) => until(`the settings with youtube_captions ${on}`, () => evaluate(swSession,
    `chrome.storage.local.get("settings").then((x) => !!x.settings && x.settings.study_language === "ar" && x.settings.youtube_captions === ${on})`));
  await handed(false);
  const scripts = () => evaluate(swSession, `chrome.scripting.getRegisteredContentScripts().then((r) => r.map((x) => x.id).filter((x) => /^youtube/.test(x)).sort().join(","))`);
  const off = await watch("arabicVid01");
  await sleep(2500);
  check("prototype off: no Tamkeen on YouTube's page, no scripts added there", !(await box(off)) && !(await scripts()), await scripts());

  // 3. Prototype mode on.
  await evaluate(app, `localStorage.tamkeenPrototype = "1"`);
  await cdp.send("Page.reload", {}, app);
  await handed(true);
  const marks = await until("the page told about YouTube", () => evaluate(app, `document.documentElement.dataset.tamkeenYoutubeOn !== undefined && ({ ...document.documentElement.dataset })`));
  check("prototype on: the web app's page knows the extension can read YouTube", /youtube-setup\.html$/.test(marks.tamkeenYoutube || ""), marks.tamkeenYoutube);
  check("the scripts are added to YouTube's pages", await until("the scripts", scripts) === "youtube,youtube-main", await scripts());

  // 4. A video with uploaded Arabic captions, behind an advert that has captions of its own.
  const ar = await watch("arabicVid01");
  await says(ar, "Add to Tamkeen");
  await shot(ar, "1-add");
  if (arg("store-picture")) await storeShot(ar, readFileSync(arg("store-picture")).toString("base64"));
  await sleep(1000);
  check("nothing is read before the button is pressed", !(await evaluate(ar, `window.__asked.length`)));
  const size = await press(ar, "Add to Tamkeen");
  check("the button is 44px tall", size.h >= 44, `${size.w}x${size.h}`);
  const ad = await says(ar, "Waiting for the advert to end…", 6000).catch(() => null);
  check("it waits for the advert, and says so", !!ad);
  const added = await says(ar, "Added to Tamkeen", 20000);
  check("the uploaded captions were taken (not called automatic)", !/automatic/.test(added.text), added.text);
  await shot(ar, "2-added");
  const first = await until("the lesson in the web app", async () => (await lessons(app)).find((l) => WORDS.ar.every((w) => l.text.includes(w))), 15000);
  check("the lesson has the video's own Arabic lines, none of the advert's", !WORDS.ad.some((w) => first.text.includes(w)), first.title);
  check("the waiting copy was forgotten once kept", await until("no copy left", () => evaluate(swSession, `chrome.storage.local.get(null).then((x) => !Object.keys(x).some((k) => k.startsWith("y:")))`), 8000));

  // 5. Moving to another video without a new page: only automatic Arabic captions, and they're called that.
  await evaluate(ar, `window.__go("arabicAuto1")`);
  await press(ar, "Add to Tamkeen");
  const auto = await says(ar, "automatic captions");
  check("automatic captions are called automatic", /YouTube's automatic captions/.test(auto.text), auto.text);
  check("they became a lesson too", !!await until("the second lesson", async () => (await lessons(app)).find((l) => WORDS.auto.every((w) => l.text.includes(w))), 15000));

  // 6. What can't be added says why.
  for (const [id, words] of [["englishOnly", "This video has no Arabic captions."], ["dubbedVideo", "This video has no Arabic captions."], ["signInFirst", "YouTube wants you to sign in to watch this video."],
    ["liveStream1", "A live video can't be added."], ["emptyFile01", "YouTube didn't hand over the captions."],
    ["tooManyReq1", "YouTube is turning down caption requests from your connection for now."]]) {
    await evaluate(ar, `window.__go("${id}")`);
    await press(ar, "Add to Tamkeen");
    const b = await says(ar, words, 30000).catch(() => box(ar));
    check(`${id}: says "${words}"`, b && b.text.includes(words), b && b.text);
    if (id === "englishOnly") {
      await shot(ar, "3-none");
      const asked = await evaluate(ar, `JSON.stringify(window.__asked)`);
      check("no English captions, and no translation, taken for Arabic ones", (await lessons(app)).length === 2, asked);
    }
    if (id === "tooManyReq1") {
      const times = servers.requests.filter((r) => /timedtext.*tooManyReq1.*lang=ar/.test(r.url || r)).length;
      check("turned down once, it isn't asked again", times === 1, `${times} requests`);
    }
  }

  // 6b. An advert that starts just after the captions were picked, which loses their download: picked again after it.
  await evaluate(ar, `window.__go("arabicLate1")`);
  await press(ar, "Add to Tamkeen");
  const late = await says(ar, "Added to Tamkeen", 30000).catch(() => box(ar));
  check("an advert just after the press doesn't lose the captions", /Added to Tamkeen/.test(late.text), late.text);

  // 7. The web app refused a video's captions: one button opens it on YouTube, and the lesson comes back by itself.
  const VIDEO = "arabicVid02";
  await evaluate(app, `window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; };
    import("/app/js/youtube.js").then((m) => { m.watchVideo("https://www.youtube.com/watch?v=${VIDEO}"); }); true`);
  const go = await until("the popup", () => centre(app, ".fix-go"), 30000);
  await shot(app, "4-popup");
  await click(app, go.x, go.y);
  const opened = await until("the press", () => evaluate(app, `window.__opened[0]`));
  check("its button opens that video on YouTube", opened === `https://www.youtube.com/watch?v=${VIDEO}`, opened);
  const yt = await watch(VIDEO);
  await says(yt, "Added to Tamkeen", 20000).catch(async (e) => { throw new Error(`${e.message}; the box says: ${JSON.stringify(await box(yt))}`); });
  check("on YouTube the captions are added without a press", true);
  await until("the lesson opened", () => evaluate(app, `!document.querySelector(".fix-go") && /episode|listen|read|play|watch/.test(location.hash) && location.hash`), 15000)
    .then((x) => check("the lesson opens in the web app, the popup gone", true, x), (e) => check("the lesson opens in the web app, the popup gone", false, e.message));
  await sleep(1000);
  await shot(app, "5-lesson");

  // 8. Only YouTube's own player asked YouTube for captions.
  const files = servers.requests.filter((r) => /timedtext/.test(r.url || r));
  check("only the player's own caption requests were made", files.length > 0 && files.every((r) => /pot=made-up/.test(r.url || r)), `${files.length} requests`);

  // 9. Prototype mode off again: gone from new pages.
  await evaluate(app, `localStorage.removeItem("tamkeenPrototype")`);
  await cdp.send("Page.reload", {}, app);
  await handed(false);
  await until("the scripts taken away", async () => (await scripts()) === "");
  const last = await watch("arabicVid01");
  await sleep(2000);
  check("prototype off again: nothing on YouTube's pages", !(await box(last)));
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
