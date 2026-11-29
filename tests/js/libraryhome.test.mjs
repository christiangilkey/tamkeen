// The Library's Home as a bubble map (prototype "library_home"): which kinds need a key, how use becomes size, and a
// layout with no overlaps that mirrors for right-to-left. The drawing (components/homemap.js) needs a browser; its
// wiring is read from the source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FRESH_BELOW, arrange, bubbleSizes, layoutBubbles, overlaps, primeUse, ringOf, usage } from "../../web/js/libraryhome.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const KINDS = ["courses", "conversation", "podcasts", "youtube", "netflix", "pages", "books", "audiobooks", "reels", "videos", "audio", "lessons"]
  .map((key) => ({ key, label: key, icon: "x", href: `#/library?show=${key}` }));

test("the plum ring shows only while something is missing on this device (the owner: it goes once the key is added)", () => {
  // Conversation: the learner's AI key, on every version.
  assert.deepEqual(ringOf("conversation", { platform: "desktop", aiKey: false }), { why: "ai" });
  assert.equal(ringOf("conversation", { platform: "android", aiKey: true }), null);
  // Things with no words to read: a transcription key, on the phones and the web app only.
  for (const k of ["podcasts", "audiobooks", "reels", "videos", "audio"]) {
    assert.deepEqual(ringOf(k, { platform: "android", stt: { on: false } }), { why: "stt" }, k);
    assert.equal(ringOf(k, { platform: "android", stt: { on: true } }), null, `${k}: key added`);
    assert.equal(ringOf(k, { platform: "android", stt: { on: false, blocked: true } }), null, `${k}: only the computer can, a key wouldn't help`);
    assert.equal(ringOf(k, { platform: "desktop", stt: { on: false } }), null, `${k}: the computer transcribes for free`);
  }
  // Netflix: where it can't play (a phone: the computer app; the web app on a computer: the extension), never on the computer app.
  assert.deepEqual(ringOf("netflix", { platform: "android", netflix: { ok: false, reason: "android" } }), { why: "netflix", reason: "android" });
  assert.deepEqual(ringOf("netflix", { platform: "android", netflix: { ok: false, reason: "web-computer" } }), { why: "netflix", reason: "web-computer" });
  assert.equal(ringOf("netflix", { platform: "android", netflix: { ok: true, reason: "" } }), null, "the web app with the extension");
  assert.equal(ringOf("netflix", { platform: "desktop", netflix: { ok: false, reason: "desktop-os" } }), null);
  for (const k of ["youtube", "books", "pages", "courses", "lessons", "dli", "classroom"]) assert.equal(ringOf(k, { platform: "android" }), null, k);
});

test("use: something opened lately counts three times something only kept", () => {
  assert.deepEqual(usage({ podcasts: 10, books: 2 }, { books: 4, conversation: 1 }), { podcasts: 10, books: 14, conversation: 3 });
});

test("size follows use; a new learner gets every bubble the same size", () => {
  const fresh = bubbleSizes(KINDS, { podcasts: FRESH_BELOW - 1 });
  assert.equal(new Set(fresh.map((b) => b.r)).size, 1, "equal sizes");
  const used = bubbleSizes(KINDS, { podcasts: 40, youtube: 10, books: 1 });
  const r = Object.fromEntries(used.map((b) => [b.key, b.r]));
  assert.ok(r.podcasts > r.youtube && r.youtube > r.books && r.books > r.netflix);
  assert.ok(r.podcasts / r.youtube < 4, "the area, not the radius, follows use");
  assert.ok(used.find((b) => b.key === "netflix").below, "a small bubble's name sits under it");
});

test("the layout: inside the stage, no two bubbles overlap, none sits on the hub, and it mirrors for right to left", () => {
  for (const [W, H, phone] of [[358, 558, true], [980, 705, false]]) {
    const sizes = bubbleSizes(KINDS, { podcasts: 40, youtube: 22, books: 11, reels: 8, courses: 6 }, { phone });
    const { nodes, cx, cy, hub } = layoutBubbles(sizes, W, H, { phone });
    for (const n of nodes) {
      assert.ok(n.x - n.r >= -1 && n.x + n.r <= W + 1 && n.y - n.r >= -1 && n.y + n.r <= H + 1, `${n.key} inside ${W}`);
      assert.ok(Math.hypot(n.x - cx, n.y - cy) >= hub + n.r - 1, `${n.key} clear of the hub`);
      for (const m of nodes) if (m !== n) assert.ok(Math.hypot(n.x - m.x, n.y - m.y) >= n.r + m.r - 1, `${n.key} / ${m.key}`);
    }
    const rtl = layoutBubbles(sizes, W, H, { phone, rtl: true });
    nodes.forEach((n, i) => assert.equal(rtl.nodes[i].x, Math.round((W - n.x) * 10) / 10));
    assert.deepEqual(layoutBubbles(sizes, W, H, { phone }), { nodes, cx, cy, hub }, "the same input, the same picture");
  }
});

test("the Library's Home entry: first, only with the prototype, and the Library still reopens on the kind used last", async () => {
  const library = read("web/js/pages/library.js");
  assert.ok(library.includes('{ key: "home", label: "Home", icon: "home", href: "#/library?show=home", when: () => feature("library_home") },'));
  assert.ok(library.indexOf('key: "home"') < library.indexOf('key: "courses"'), "Home is the first entry");
  assert.ok(library.includes('const firstKind = () => (isKind("home") ? "home" : isKind("courses") ? "courses" : "podcasts");'));
  assert.match(library, /return isKind\(k\) \? k : firstKind\(\);/, "the kind chosen last time comes first");
  assert.ok(library.includes('if (kind === "home") { showHome(); return; }'));
  for (const f of ["web/index.html", "mobile/src/index.html", "mobile/scripts/build-www.mjs"]) assert.match(read(f), /css\/libraryhome\.css/, f);
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.equal(PROTOTYPES.library_home.released, true, "released for everybody in v0.78.0");
});

test("the map follows DESIGN.md: circles, no tinted backing, the dark stage only on the map", () => {
  const css = read("web/css/libraryhome.css");
  assert.match(css, /\.lh-b \{[^}]*border-radius: 50%; corner-shape: round;/);
  assert.match(css, /\.lh-b\.ring \{ border: 2px solid var\(--plum-600\); \}/);
  assert.doesNotMatch(css, /lh-legend/, "no legend (the owner)");
  assert.match(css, /\.lh-stage \{\s*--paper: var\(--media-1\);/, "the always-dark --media-* tokens, on the stage only");
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, "no colour typed in (DESIGN.md 3)");
  assert.doesNotMatch(css, /box-shadow/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("a link to one of Basics' old tabs opens its own kind with Home first: ?tab=basics Words, ?tab=grammar Grammar", () => {
  const library = read("web/js/pages/library.js");
  assert.ok(library.includes(`if ((!query.get("show") || query.get("show") === "courses") && query.get("tab") === "grammar" && isKind("grammar")) query.set("show", "grammar");`));
  assert.ok(library.includes(`if (!query.get("show") && query.get("tab") === "basics" && isKind("courses")) query.set("show", "courses");`));
  assert.ok(library.indexOf(`query.get("tab") === "basics"`) < library.indexOf("let kind = isKind(query.get(\"show\"))"));
});

// Movies/TV (the owner, 2026-11-28: "Then change the Netflix tab to movies/TV"): Netflix and Prime Video, one section.
test("Prime Video counts towards Movies/TV: the titles words were saved from, those with a word in the last 30 days as recent", () => {
  const now = Date.UTC(2026, 10, 28), day = 86400;
  const cards = [
    { episode_title: "Prime Video · Fallout · S1:E3", created_at: now / 1000 - 2 * day },
    { episode_title: "Prime Video · Fallout · S1:E4", created_at: now / 1000 - 3 * day },
    { episode_title: "Prime Video · The Boys", created_at: now / 1000 - 90 * day },
    { source: "Prime Video", created_at: now / 1000 - 1 * day },
    { episode_title: "Netflix · Elite", created_at: now / 1000 },
    { episode_title: "Prime Videos are fun" },
  ];
  assert.deepEqual(primeUse(cards, now), { items: 3, recent: 2 });
  assert.deepEqual(primeUse(null), { items: 0, recent: 0 });
});

test("Movies/TV: one name everywhere the section is meant, its old links still work, its two services side by side", () => {
  const library = read("web/js/pages/library.js"), map = read("web/js/components/homemap.js"), sheet = read("web/js/components/addsheet.js");
  assert.ok(library.includes('{ key: "netflix", label: "Movies/TV", icon: "film", feed: NETFLIX_FEED,'), "the kind keeps its key");
  assert.ok(library.includes('if (query.get("show") === "movies") query.set("show", "netflix");'));
  assert.match(library, /<h1>Movies\/TV<\/h1>/);
  assert.match(library, /class="mtv-svc mtv-netflix"/);
  assert.match(library, /class="mtv-svc mtv-prime"/);
  assert.match(library, /add\(items, "netflix", prime\.items\); add\(recent, "netflix", prime\.recent\);/, "Prime Video's use is Movies/TV's");
  assert.doesNotMatch(library, /key: "prime"/, "no bubble of its own");
  assert.match(map, /return ring && ring\.why === "netflix" \? t\("Needs the browser extension"\) : "";/);
  assert.match(map, /prime\.textContent = primeNote\(/);
  assert.match(sheet, /\? "Movies\/TV" : w\.label/);
  assert.match(read("web/css/media.css"), /\.mtv-services \{ display: flex; flex-wrap: wrap;/);
  assert.match(read("web/js/icons.js"), /^  tv: `/m);
});

test("Movies/TV's bubble, with its two-line note, leaves nothing overlapping on the arranged map, phone and computer", () => {
  const kinds = KINDS.map((k) => (k.key === "netflix" ? { ...k, note: true } : k));
  for (const [W, H, phone] of [[358, 640, true], [980, 705, false]]) {
    const sizes = bubbleSizes(kinds, { podcasts: 40, youtube: 22, netflix: 9, books: 11, reels: 8, courses: 6 }, { phone });
    const { nodes, cx, cy } = layoutBubbles(sizes, W, H, { phone });
    const bodies = [{ key: "hub", hub: true, x: cx, y: cy, w: phone ? 90 : 150, h: phone ? 40 : 60 },
      ...nodes.map((n) => ({ key: n.key, x: n.x, y: n.y, r: n.r, ...(n.below ? { lw: n.note ? 128 : 80, lh: n.note ? 52 : 18 } : {}) }))];
    assert.deepEqual(overlaps(arrange(bodies, { W, H }), W, H), [], `${W}`);
  }
});
