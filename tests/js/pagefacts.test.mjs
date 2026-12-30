// A rule on <body> or <html> that looks inside the page (body:has(...)) makes the browser check the whole page at every change
// anywhere: some 10 ms each at a phone's speed, in a fight many times a second (measured 2026-12-29). What the page holds is
// said by classes instead (web/js/pagefacts.js).
import { askLess } from "../../web/js/game/askless.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { watchPage } from "../../web/js/pagefacts.js";

const root = new URL("../../", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8");
const css = [...readdirSync(new URL("web/css/", root)).filter((f) => f.endsWith(".css")).map((f) => `web/css/${f}`), ...readdirSync(new URL("mobile/src/css/", root)).filter((f) => f.endsWith(".css")).map((f) => `mobile/src/css/${f}`)];
const plain = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, "");

test("no rule on the page itself looks inside it", () => {
  for (const f of css) for (const m of plain(f).matchAll(/[^{};]*\{/g)) assert.doesNotMatch(m[0], /(^|[\s,>])(html|body|:root)[^\s,>{]*:has\(/, `${f}: ${m[0].trim().slice(0, 120)}`);
});

test("nor does one on the whole of a fight, or the box all its attacks lie in", () => {
  for (const f of css) for (const m of plain(f).matchAll(/[^{};]*\{/g)) for (const one of m[0].split(/,(?![^(]*\))/)) {
    if (/\.(stone|lb-side|lb-dockside)[^\s,>{]*:has\(/.test(one)) assert.fail(`${f}: ${one.trim().slice(0, 140)}`);
  }
});

test("nor does one on the cards beside a game: each change on a card would have the whole reviewer styled anew", () => {
  const js = ["game/calmfinds.js", "game/railtask.js", "game/adventure-ui.js", "game/papyruscard.js", "game/reviewplay.js"].map((f) => read(`web/js/${f}`));
  for (const f of [...css.map(plain), ...js]) for (const m of f.matchAll(/[^{};]*\{/g)) assert.doesNotMatch(m[0], /\.(live-wrap|rv-docked|rp-dock|rv-stage|rv-panel|stone)[^\s,>{]*:has\(/, m[0].trim().slice(0, 140));
});

test("a size is asked for again when something changed, for the frames it takes to settle, and otherwise now and then", () => {
  const ask = askLess({ settle: 2, every: 4 }), said = (k, n) => Array.from({ length: n }, () => (ask(k) ? 1 : 0)).join("");
  assert.equal(said("a", 10), "1100010001");
  assert.equal(said("b", 3), "110");
});

test("the classes follow what the page holds, and a box over it", () => {
  const body = { cls: new Set(), classList: null }, holds = new Set(); let over = false; const watchers = [];
  body.classList = { contains: (c) => body.cls.has(c), toggle: (c, on) => (on ? body.cls.add(c) : body.cls.delete(c)) };
  const view = { querySelector: (q) => (holds.has(q) ? {} : null) }, doc = { body, getElementById: () => view, querySelector: () => (over ? {} : null) };
  watchPage(doc, class { constructor(f) { this.f = f; } observe(at) { watchers.push([at, this.f]); } });
  const page = watchers.find(([at]) => at === view)[1], boxes = watchers.find(([at]) => at === body)[1];
  assert.deepEqual([...body.cls], []);
  holds.add(".add-fab"); page(); assert.deepEqual([...body.cls], ["page-fab"]);
  holds.clear(); holds.add(".reelplay, .player.video"); holds.add(".reelplay"); page(); assert.deepEqual([...body.cls].sort(), ["page-reel", "page-video"]);
  over = true; boxes(); assert.ok(body.cls.has("page-over")); over = false; boxes(); assert.ok(!body.cls.has("page-over"));
});

test("both apps watch the page, and the attacks' place says by class that a question covers it", () => {
  for (const f of ["web/js/app.js", "mobile/src/js/app.js"]) assert.match(read(f), /import "\.\/pagefacts\.js";/, f);
  const ui = read("web/js/game/livebattle-ui.js"); assert.match(ui, /classList\.add\("asking"\)/); assert.match(ui, /classList\.remove\("asking"\)/); assert.match(ui, /el\.classList\.add\("over"\)/);
});

test("the phone's build has every file its app.js asks for at the start (a missing one, and the app never opens)", () => {
  const build = read("mobile/scripts/build-www.mjs"), shared = [...build.slice(build.indexOf("const SHARED"), build.indexOf("];", build.indexOf("const SHARED"))).matchAll(/^\s*"([^"]+)"/gm)].map((m) => m[1]);
  const asks = [...read("mobile/src/js/app.js").matchAll(/^import\s[^"]*"\.\/([^"]+\.js)"/gm)].map((m) => m[1]); assert.ok(asks.length > 40); assert.ok(asks.includes("pagefacts.js"), "the bare ones too");
  for (const f of asks) assert.ok(existsSync(new URL(`mobile/src/js/${f}`, root)) || shared.some((q) => `js/${f}` === q || `js/${f}`.startsWith(`${q.replace(/\/$/, "")}/`)), f);
});
