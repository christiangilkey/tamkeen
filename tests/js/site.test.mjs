// learntamkeen.com (2026-11-27): the front page at the top, the sign-in page the owner sends his students (/signin/),
// and the web app moved to /app/ (webapp/site, webapp/publish-site.mjs, mobile/src/js/app.js siteSignIn).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import vm from "node:vm";

const here = (p) => new URL(`../../${p}`, import.meta.url);
const read = (p) => readFileSync(here(p), "utf8");
const app = read("mobile/src/js/app.js");

/** Where forward.js sends a visit to the front page ("" when it stays there). */
function forwarded({ search = "", hash = "", standalone = false } = {}) {
  let to = "";
  const ctx = {
    location: { search, hash, replace: (u) => { to = u; } },
    navigator: {},
    matchMedia: (q) => ({ matches: standalone && q.includes("standalone") }),
  };
  vm.runInNewContext(read("webapp/site/forward.js"), ctx);
  return to;
}

test("the front page stays the front page for an ordinary visit", () => {
  assert.equal(forwarded(), "");
  assert.equal(forwarded({ hash: "#features" }), "");
  assert.equal(forwarded({ search: "?utm_source=class" }), "");
});

test("what still points at the old app address goes on to /app/, its ? and # kept", () => {
  assert.equal(forwarded({ hash: "#/library" }), "app/#/library");
  assert.equal(forwarded({ hash: "#/settings?s=words" }), "app/#/settings?s=words");
  assert.equal(forwarded({ standalone: true }), "app/");                      // installed on a home screen before the move
  assert.equal(forwarded({ search: "?share_url=https%3A%2F%2Fx.org" }), "app/?share_url=https%3A%2F%2Fx.org");
  assert.equal(forwarded({ hash: "#state=ab&id_token=x.y.z&access_token=t" }), "app/#state=ab&id_token=x.y.z&access_token=t");
  assert.equal(forwarded({ hash: "#error=access_denied&state=ab" }), "app/#error=access_denied&state=ab");
});

test("the sign-in page hands its age answer to the app under the same name, never in the address", () => {
  const page = read("webapp/site/signin/signin.js");
  const pageKey = /HANDOFF_KEY = "([^"]+)"/.exec(page)[1];
  const appKey = /SITE_SIGNIN_KEY = "([^"]+)"/.exec(app)[1];
  assert.equal(pageKey, appKey);
  assert.match(page, /location\.href = "\.\.\/app\/#\/signin";/);
  assert.match(page, /from "\.\.\/app\/js\/onlineage\.js"/); // the app's own age rules, not a copy
  // Reading the app's saved answer must never create the app's database on a device that never opened the app.
  assert.match(page, /onupgradeneeded = \(\) => \{ try \{ req\.transaction\.abort\(\); \}/);
});

test("the app keeps a fresh, well-formed age answer only", () => {
  const at = app.indexOf("export function siteAgeAnswer(");
  const src = app.slice(at, app.indexOf("\n}\n", at) + 2).replace("export ", "");
  const siteAgeAnswer = vm.runInNewContext(`${src}; siteAgeAnswer`);
  const now = Date.UTC(2026, 10, 27);
  const left = (age, ago = 0) => JSON.stringify({ age, at: now - ago });
  assert.equal(siteAgeAnswer(left("ok"), now), "ok");
  assert.equal(siteAgeAnswer(left("2028-06"), now), "2028-06");
  assert.equal(siteAgeAnswer(left("ok", 16 * 60 * 1000), now), "");          // left too long ago
  assert.equal(siteAgeAnswer(left("2028-13"), now), "");
  assert.equal(siteAgeAnswer(left("yes"), now), "");
  assert.equal(siteAgeAnswer("not json", now), "");
  assert.equal(siteAgeAnswer(null, now), "");
});

test("the app goes from #/signin to Google before the first-run screens, keeping an age it already has", () => {
  const boot = app.slice(app.indexOf("async function boot()"));
  const signin = boot.indexOf("await siteSignIn(); return;");
  const welcome = boot.indexOf('location.hash = "#/welcome"');
  assert.ok(signin > 0 && signin < welcome);
  const fn = app.slice(app.indexOf("async function siteSignIn()"), app.indexOf("// ---------- the refresh button"));
  assert.match(fn, /localStorage\.removeItem\(SITE_SIGNIN_KEY\)/); // used once
  assert.match(fn, /if \(age && onlineAge\(settings\.online_from\) === "ask"\)/);
  assert.match(fn, /await goToGoogleSignIn\(\);/); // the app's one sign-in
});

/** Lay the site out in `site` (publish-site.mjs --no-push). docs/app is the build committed at each release: between a
 * renamed file and the next build it lacks the new name (agegate.js became onlineage.js, 2026-12-06), and publishing
 * must then refuse rather than leave the sign-in page a missing file. False when it refused so (the checks wait for
 * the release's build). */
function publishTo(site) {
  const run = () => execFileSync(process.execPath, [new URL(here("webapp/publish-site.mjs")).pathname.replace(/^\/([A-Z]:)/, "$1"), site, "--no-push"], { stdio: "pipe" });
  if (existsSync(here("docs/app/js/onlineage.js"))) { run(); return true; }
  assert.throws(run, /signin\/signin\.js needs app\/js\/onlineage\.js, which docs\/app doesn't have: run webapp\/build-web\.mjs first\./);
  return false;
}

test("publishing lays out the front page at the top and the app in /app/, every link in place", () => {
  const site = mkdtempSync(join(tmpdir(), "tk-site-"));
  try {
    if (!publishTo(site)) return;
    for (const f of ["index.html", "site.css", "forward.js", "sw.js", "signin/index.html", "signin/signin.js", "dli/index.html", "dli/dli.js",
      "app/index.html", "app/sw.js", "app/js/onlineage.js", "app/manifest.webmanifest", "privacy.html", "terms.html", "CNAME", ".nojekyll"]) {
      assert.ok(existsSync(join(site, f)), f);
    }
    assert.match(readFileSync(join(site, "sw.js"), "utf8"), /registration\.unregister\(\)/); // the old app's worker retired
    assert.match(readFileSync(join(site, "app", "sw.js"), "utf8"), /const CACHE = "tamkeen-/);    // the app's own worker
    for (const page of ["index.html", "signin/index.html", "dli/index.html"]) {
      const html = readFileSync(join(site, page), "utf8");
      const css = readFileSync(join(site, "site.css"), "utf8");
      const links = [...html.matchAll(/(?:href|src)="([^"#:]+)"/g), ...html.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);
      for (const link of links) {
        const file = join(site, dirname(page), link.endsWith("/") ? `${link}index.html` : link);
        assert.ok(existsSync(file), `${page} → ${link}`);
      }
      for (const [, link] of css.matchAll(/url\("([^"]+)"\)/g)) if (!link.startsWith("data:")) assert.ok(existsSync(join(site, link)), `site.css → ${link}`);
    }
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});

test("the app's Arabic font is found wherever the app is served from", () => {
  assert.match(read("web/css/app.css"), /url\("\.\.\/fonts\/NotoNaskhArabic\.woff2"\)/);
});

test("the front page names the 17 languages and keeps its live word and card working without the network", () => {
  const html = read("webapp/site/index.html");
  const langs = [...html.matchAll(/<li lang="([a-z]+)">/g)].map((m) => m[1]);
  assert.equal(langs.length, 17);
  assert.equal(new Set(langs).size, 17);
  assert.match(html, /17 languages/);
  assert.match(html, /Books, podcasts, videos <span>and much more<\/span>/); // above the tappable word (the owner's ask)
  for (const w of html.matchAll(/class="n[^"]*" role="button" tabindex="0" data-hw="([^"]+)" data-mn="([^"]+)"/g)) assert.ok(w[1] && w[2]);
  assert.match(html, /<script src="site\.js" defer><\/script>/);
  const js = read("webapp/site/site.js");
  assert.doesNotMatch(js, /fetch\(|import\(|https?:/); // nothing loaded from elsewhere
});

test("the old app's worker at the top retires and loads its still-open pages again, the app's on to /app/", async () => {
  // The owner, 2026-12-04: a page of the app from before its move to /app/, never reloaded, still ran that old build.
  const handlers = {};
  const navigated = [];
  let unregistered = false;
  const page = (url) => ({ url, navigate: async (to) => { navigated.push(to); } });
  const self = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    skipWaiting: () => {},
    registration: { unregister: async () => { unregistered = true; } },
    clients: { matchAll: async () => [page("https://learntamkeen.com/"), page("https://learntamkeen.com/?share_url=x"),
      page("https://learntamkeen.com/index.html"), page("https://learntamkeen.com/signin/")] },
  };
  vm.runInNewContext(read("webapp/site/sw.js"), { self, URL });
  let done;
  handlers.activate({ waitUntil: (p) => { done = p; } });
  await done;
  assert.ok(unregistered);
  assert.deepEqual(navigated, ["https://learntamkeen.com/app/", "https://learntamkeen.com/app/?share_url=x",
    "https://learntamkeen.com/app/", "https://learntamkeen.com/signin/"]);
});

test("where the old app's scripts were, a never-reloaded old page is sent on to the current app", () => {
  // The owner's Mac, 2026-12-04: a Chrome tab at learntamkeen.com/#/ still ran the app from before its move to /app/.
  const stub = read("webapp/old-app-stub.js");
  const run = (pathname, hash) => {
    let to = null;
    vm.runInNewContext(stub, { location: { pathname, hash, replace: (u) => { to = u; } } });
    return to;
  };
  assert.equal(run("/", "#/vocab"), "/app/#/vocab");
  assert.equal(run("/", ""), "/app/");
  assert.equal(run("/app/", "#/vocab"), null); // never from the current app
  const site = mkdtempSync(join(tmpdir(), "tk-site-"));
  try {
    if (!publishTo(site)) return;
    for (const rel of ["app.js", "youtube.js", "pages/review.js", "game/game.js", "version.js"]) {
      assert.ok(existsSync(join(site, "app", "js", rel)), `app/js/${rel}`);
      assert.equal(readFileSync(join(site, "js", rel), "utf8"), stub, `js/${rel}`);
    }
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});

test("the front page promises only what every visitor can use", () => {
  const html = read("webapp/site/index.html");
  assert.match(html, /<meta name="description" content="Read books, web pages and podcasts in the language you're learning\. Tap any word for its meaning, save it, and review it before you forget\.">/);
  for (const page of ["index.html", "signin/index.html", "dli/index.html", "404.html"]) {
    // (Movies & TV shows only to people who were given it; YouTube can't be counted on in a browser)
    assert.doesNotMatch(read(`webapp/site/${page}`), /netflix|prime video|movies|youtube/i, page);
  }
});
