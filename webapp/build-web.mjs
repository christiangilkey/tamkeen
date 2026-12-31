// Build the web app: the phone app's screens (mobile/www) as a website, into docs/app, which
// GitHub Pages serves at https://christiangilkey.github.io/tamkeen/app/
//   node webapp/build-web.mjs
// The web app reads other websites through the go-between server (webapp/worker.js); its address
// is in webapp/proxy-url.txt (or TAMKEEN_PROXY). The page itself works the same way as on a
// phone: the library lives in the browser and syncs through the learner's own Google Drive.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { artList, codeList } from "./artlist.mjs";
import { minifyBuild } from "./minify.mjs";
import { lateGame, preloadPlan } from "./modgraph.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const www = join(root, "mobile", "www");
const out = join(root, "docs", "app");

const proxyFile = join(here, "proxy-url.txt");
const proxy = (process.env.TAMKEEN_PROXY || (existsSync(proxyFile) ? readFileSync(proxyFile, "utf8") : "")).trim();
if (proxy && !/^(https:\/\/[\w.-]+|http:\/\/localhost:\d+)\/?$/.test(proxy)) throw new Error(`The go-between server's address doesn't look right: ${proxy}`);
// The latest release's number (its git tag), unless one is given.
let version = process.env.APP_VERSION || "";
if (!version) {
  try { version = execFileSync("git", ["describe", "--tags", "--abbrev=0"], { cwd: root, encoding: "utf8" }).trim().replace(/^v/, ""); } catch { /* no tags here */ }
}
version = version || "0.0.0-web";

// 1. The phone bundle, freshly built.
execFileSync(process.execPath, [join(root, "mobile", "scripts", "build-www.mjs")], { stdio: "inherit", env: { ...process.env, APP_VERSION: version } });

// 2. Copied into docs/app, leaving out what only a development preview uses.
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(www, out, { recursive: true, filter: (src) => !/dev-reel-\d+\.mp4$|dev-seed\.js$/.test(src) });

// 3. The page: say it is the web app (and where the go-between server is) before anything loads,
//    and make it installable (a home-screen icon that opens like an app, also offline).
// A start that never finishes (the owner and several students on iPhones, 2026-12-14: "Opening Tamkeen…" for good,
// the bottom bar unstyled, so the page itself arrived but none of its files did). Whatever stuck the files (most
// likely the service worker or its copies on that phone), the page lets go of them after 20 s: the worker is taken
// off and this build's copies of the code thrown away (the pictures, course audio and the learner's own data stay),
// then the page loads again from the network. Once per tab; a second stuck start shows a "Try again" button.
// The first opening after a release (found on the way to v1.0.0, 2026-12-30): the page is the new one, but the last
// release's service worker still hands out its kept copies of the code. A new file that needs something new from a kept
// old one can't start (a SyntaxError about the import), and the page stood still for those 20 s. Such an error now has
// the page load again as soon as this release's worker has taken charge (it does so by itself, sw.js); if it hasn't
// after 8 s, the rescue comes then instead of at 20 s.
const BOOT_RESCUE = `(function () {
  var KEY = "tk-boot-rescue", sw = navigator.serviceWorker, taken = false, mixed = false, left = false;
  var booting = function () { var v = document.getElementById("view"); return !v || !!v.querySelector(".boot-mark"); };
  var again = function () {
    if (left || !booting()) return;
    left = true;
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    location.reload();
  };
  if (sw && sw.addEventListener) sw.addEventListener("controllerchange", function () { taken = true; if (mixed) again(); });
  addEventListener("error", function (e) {
    if (mixed || !/SyntaxError/.test(String(e.message) + (e.error && e.error.name)) || !booting()) return;
    try { if (sessionStorage.getItem(KEY) === "1") return; } catch (x) { return; }
    mixed = true;
    if (taken) again(); else setTimeout(rescue, 8000);
  });
  setTimeout(rescue, 20000);
  function rescue() {
    if (left) return;
    // (no #view yet: the page itself is still held up, by a style file that never arrives, which is stuck too)
    var view = document.getElementById("view");
    var mark = view ? view.querySelector(".boot-mark") : document.body;
    if (view && !mark) { try { sessionStorage.removeItem(KEY); } catch (e) {} return; }
    var tried = false;
    try { tried = sessionStorage.getItem(KEY) === "1"; sessionStorage.setItem(KEY, "1"); } catch (e) {}
    if (tried) {
      var p = document.createElement("p");
      p.textContent = "Tamkeen is taking a long time to open. Check your connection, then ";
      var b = document.createElement("button");
      b.type = "button"; b.textContent = "Try again";
      b.onclick = function () { try { sessionStorage.removeItem(KEY); } catch (e) {} location.reload(); };
      p.appendChild(b); if (mark) mark.appendChild(p);
      return;
    }
    var jobs = [];
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations()
        .then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
      if (window.caches) jobs.push(caches.keys().then(function (ks) {
        return Promise.all(ks.filter(function (k) { return /^tamkeen-/.test(k) && !/^tamkeen-keep-(art|course-packs)/.test(k); })
          .map(function (k) { return caches.delete(k); }));
      }));
    } catch (e) {}
    var gone = false;
    left = true;
    var go = function () { if (!gone) { gone = true; location.reload(); } };
    Promise.all(jobs).then(go, go);
    setTimeout(go, 4000);
  }
})();`;
const index = join(out, "index.html");
let html = readFileSync(index, "utf8");
// A screen's files asked for all at once (modgraph.mjs), not one import level at a time: app.js's own files as
// links here, and each page's list for app.js to add when the page is first opened (window.__tkPages).
const plan = preloadPlan(out);
const head = `
  <script>window.TAMKEEN_WEB = true; window.TAMKEEN_PROXY = ${JSON.stringify(proxy)}; document.documentElement.dataset.theme = "dark";</script>
  <script>window.__tkPages = ${JSON.stringify(plan.pages)};</script>
  ${plan.start.map((f) => `<link rel="modulepreload" href="${f}">`).join(" ")}
  <link rel="manifest" href="manifest.webmanifest">
  <meta name="theme-color" content="#111318">
  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
  <link rel="apple-touch-icon" sizes="152x152" href="icons/apple-touch-icon-152.png">
  <link rel="apple-touch-icon" sizes="167x167" href="icons/apple-touch-icon-167.png">
  <script>if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));</script>
`;
if (!html.includes("</head>")) throw new Error("index.html has no </head>");
html = html.replace("</head>", `${head}</head>`);
// The rescue goes first in <head>: a script after a style link waits for that file, and a stuck one is what it rescues.
if (!/<head>/.test(html)) throw new Error("index.html has no <head>");
html = html.replace("<head>", `<head>\n  <script>${BOOT_RESCUE}</script>`);
// The web app is always dark (the owner's choice; app.js applySettings): the browser's own parts too.
html = html.replace('<meta name="color-scheme" content="light dark">', '<meta name="color-scheme" content="dark">');
writeFileSync(index, html);

// The code and styles made smaller, here only (the source, the desktop and the phones' apps stay as written), each with
// its source map (minify.mjs): after the plan above (read from the files as written) and before the service worker's
// fingerprints below (which must be of the files as served).
// Two switches (the owner's choice, 2026-12-06, after v0.88.4). From v0.88.1, the first build with both, the owner's phone
// could not open the Content tab; v0.88.3 turned both off. The cause was an ad and tracker blocker stopping a file by its
// name (components/pageview.js, renamed in v0.88.4), not either of these. So:
// - SMALLER_CODE (minify) stays off for now: the code goes out as written, as up to v0.88.0, until it is checked again.
// - KEPT_CODE is on: the service worker gets the list of this build's code with fingerprints ("__CODE__" below), so it
//   keeps copies of the code and serves them on return visits with no round trip (sw.js; with no list it lets them go).
const SMALLER_CODE = false;
const KEPT_CODE = true;
const shrunk = SMALLER_CODE ? minifyBuild(out, root) : { files: 0, before: 0, after: 0 };
console.log(`Shrank ${shrunk.files} code and style files: ${Math.round(shrunk.before / 1024)} KB -> ${Math.round(shrunk.after / 1024)} KB`);

// The home-screen icons (made by packaging/make_icons.py): "any" ones, shown as they are (rounded corners, for
// computers), and "maskable" ones, where the gradient fills the whole square and the wordmark sits inside the middle
// 80% circle, so a phone cuts them to its own shape (circle, squircle, teardrop, rounded square) and they fill it.
const icons = [["icon-64.png", "any"], ["icon-192.png", "any"], ["icon-256.png", "any"], ["icon-512.png", "any"],
  ["maskable-192.png", "maskable"], ["maskable-512.png", "maskable"]].filter(([f]) => existsSync(join(out, "icons", f)));
writeFileSync(join(out, "manifest.webmanifest"), JSON.stringify({
  name: "Tamkeen",
  short_name: "Tamkeen",
  description: "Learn a language from podcasts, videos and pages you choose.",
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: "#111318",
  theme_color: "#111318",
  icons: (icons.length ? icons : [["icon-64.png", "any"]]).map(([f, purpose]) => {
    const n = f.match(/(\d+)/)[1];
    return { src: `icons/${f}`, sizes: `${n}x${n}`, type: "image/png", purpose };
  }),
  // "Share → Tamkeen": once installed (Android, Chrome), the web app is in the phone's Share menu.
  // Sharing a page opens ./?share_url=…&share_text=…&share_title=…, which mobile/src/js/web-import.js
  // imports. (iPhones and computers don't offer web apps in their Share menus.)
  share_target: { action: "./", method: "GET", params: { title: "share_title", text: "share_text", url: "share_url" } },
}, null, 2));

// 4. The service worker: the page's own files come from the network when it is reachable
//    (so a new build shows at once) and from the browser's copy when it isn't; pictures and fonts also when
//    the network is slow to bring them, from a copy kept across builds.
const build = `${version}-${Date.now().toString(36)}`;
// (its code is webapp/sw.js; __BUILD__ there becomes this build's name, so each build is a new service worker, and
// "__ART__" the list of this build's pictures and fonts with their fingerprints, artlist.mjs: a kept copy that is this
// build's picture is shown straight away, with no wait for the network; "__CODE__" the same for its code, styles and words;
// "__WARM__" the code files the first visit loads anyway, from the preload plan, and the game's
// files opened later (modgraph.mjs lateGame), which the worker keeps once the game shows)
const warm = new Set(["js/app.js", ...plan.start, ...Object.values(plan.pages).flat()]);
writeFileSync(join(out, "sw.js"), readFileSync(join(here, "sw.js"), "utf8").replaceAll("__BUILD__", build)
  .replace('"__ART__"', () => JSON.stringify(artList(out))).replace('"__CODE__"', () => JSON.stringify(KEPT_CODE ? codeList(out) : ""))
  .replace('"__WARM__"', () => JSON.stringify([...warm, ...lateGame(out, warm)])));
console.log(`Built the web app in ${out} (version ${version}, go-between server ${proxy || "NOT SET YET"})`);

// 5. The browser extension "Tamkeen for Netflix" (extension/), which the web app's Netflix section links
//    to on a computer: its zip, the page that explains how to add it and its privacy policy (made from
//    extension/privacy.html: edit that one, not the copy), in docs/extension (served at
//    https://christiangilkey.github.io/tamkeen/extension/). Commit them with docs/app at each release.
//    Also the zip to upload to the Chrome Web Store with each release (extension/store/HOW-TO-PUBLISH.md),
//    kept out of git in extension/store/upload/.
const extensionDocs = join(root, "docs", "extension");
rmSync(extensionDocs, { recursive: true, force: true });
execFileSync(process.execPath, [join(root, "extension", "scripts", "build.mjs"), "--version", version,
  "--zip", join(extensionDocs, "tamkeen-netflix.zip"), "--page", extensionDocs,
  "--store-zip", join(root, "extension", "store", "upload", "tamkeen-chrome-web-store.zip")], { stdio: "inherit" });
