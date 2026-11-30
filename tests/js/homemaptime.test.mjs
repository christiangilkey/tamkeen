// Content's Home map sized by what is done in each section lately, not by how much is in it (the owner, 2026-11-29:
// "it should be what you interact with the most, not necessarily what has the most content. It should be a
// percentage, and it should be a weekly track thing, or at least the last 3 days that you've been active"). The
// counting and the window are web/js/libraryhome.js; the players and the Library page count; components/homemap.js
// shows the percentages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

class Storage {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
globalThis.localStorage = new Storage();

const H = await import("../../web/js/libraryhome.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const DAY = 20000;

test("time is kept per language, per day, per section; old days go; a day's time has a ceiling", () => {
  const log = {};
  H.addSectionTime(log, "reels", 5, "es", DAY);
  H.addSectionTime(log, "reels", 5, "es", DAY);
  H.addSectionTime(log, "podcasts", 30, "es", DAY - 1);
  H.addSectionTime(log, "books", 30, "fr", DAY);
  assert.deepEqual(log, { es: { [DAY]: { reels: 10 }, [DAY - 1]: { podcasts: 30 } }, fr: { [DAY]: { books: 30 } } });
  H.addSectionTime(log, "", 5, "es", DAY); H.addSectionTime(log, "reels", 0, "es", DAY); H.addSectionTime(log, "reels", 5, "", DAY);
  assert.equal(log.es[DAY].reels, 10, "nothing without a section, seconds or a language");
  H.addSectionTime(log, "reels", 5, "es", DAY + H.KEEP_DAYS);
  assert.deepEqual(Object.keys(log.es), [String(DAY + H.KEEP_DAYS)], "days KEEP_DAYS back are dropped");
  assert.equal(log.fr, undefined);
  for (let i = 0; i < 200; i++) H.addSectionTime(log, "youtube", 600, "es", DAY + H.KEEP_DAYS);
  assert.equal(log.es[DAY + H.KEEP_DAYS].youtube, 16 * 3600, "a player left on all night isn't use");
});

test("the window: the last week; stretched back when the week had fewer than three days with use", () => {
  const T = DAY;
  // A steady week: only its seven days count, not older ones.
  const steady = { es: { [T]: { reels: 600 }, [T - 2]: { podcasts: 300 }, [T - 5]: { reels: 120 }, [T - 9]: { books: 9000 } } };
  const w = H.recentTime(steady, "es", T);
  assert.deepEqual(w.seconds, { reels: 720, podcasts: 300 });
  assert.equal(w.days, 3);
  assert.equal(w.from, T - 6, "seven days");
  // A week away: back to the last three days with use (a minute or more each), however far back (up to KEEP_DAYS).
  const away = { es: { [T]: { reels: 90 }, [T - 10]: { podcasts: 300 }, [T - 12]: { podcasts: 30 }, [T - 15]: { grammar: 200 }, [T - 20]: { books: 900 } } };
  const a = H.recentTime(away, "es", T);
  assert.deepEqual(a.seconds, { reels: 90, podcasts: 330, grammar: 200 }, "a day under a minute isn't one of the three, but its time counts");
  assert.equal(a.days, 3);
  assert.equal(a.from, T - 15);
  // Nothing in this language.
  assert.deepEqual(H.recentTime(away, "fr", T), { seconds: {}, total: 0, days: 0, from: T - H.KEEP_DAYS + 1 });
});

test("shares are whole percentages of the time", () => {
  assert.deepEqual(H.sharesOf({ reels: 600, podcasts: 300, books: 100, grammar: 0 }), { reels: 60, podcasts: 30, books: 10, grammar: 0 });
  assert.deepEqual(H.sharesOf({}), {});
});

test("which section a thing belongs to, from its feed", () => {
  assert.equal(H.sectionOfFeed("https://feeds.example.com/pod.xml"), "podcasts");
  assert.equal(H.sectionOfFeed("local:youtube"), "youtube");
  assert.equal(H.sectionOfFeed("local:netflix"), "netflix");
  assert.equal(H.sectionOfFeed("local:reels"), "reels");
  assert.equal(H.sectionOfFeed("local:lessons"), "lessons");
  assert.equal(H.sectionOfFeed("local:something-else"), "");
  assert.equal(H.sectionOfFeed(""), "");
});

test("bigger by time: the most used is the biggest, none vanishes, none passes the largest size", () => {
  const kinds = ["podcasts", "reels", "grammar", "books"].map((key) => ({ key, share: 0 }));
  const shares = H.sharesOf({ podcasts: 60, reels: 3000, grammar: 600 });
  const sized = H.bubbleSizes(kinds.map((k) => ({ ...k, share: shares[k.key] || 0 })), { podcasts: 60, reels: 3000, grammar: 600 }, { phone: true });
  const r = Object.fromEntries(sized.map((b) => [b.key, b.r]));
  assert.ok(r.reels > r.grammar && r.grammar > r.podcasts && r.podcasts > r.books);
  assert.equal(r.reels, 62, "the cap");
  assert.equal(r.books, 28, "the smallest size: it doesn't vanish");
  const small = sized.find((b) => b.key === "podcasts");
  assert.ok(small.below && small.under === 34, "a small bubble's name and its percentage sit under it");
});

test("counted on this device, in the language being learned, every 5 seconds of use", async () => {
  const { setStudyLanguage } = await import("../../web/js/languages.js");
  setStudyLanguage("");
  H.noteSectionTime("reels", 5);
  assert.deepEqual(H.sectionLog(), {}, "no language chosen yet: nothing kept");
  setStudyLanguage("es");
  H.noteSectionTime("reels", 5);
  H.noteSectionTime("reels", 5);
  assert.equal(H.sectionLog().es[H.localDay()].reels, 10);
});

test("the wiring: the players and the Library count, the map shows percentages, and nothing on it can be selected", () => {
  const lib = read("web/js/pages/library.js");
  assert.match(lib, /const stopSection = watchSection\(\(\) => kind, \(\) => kind !== "home" && root\.isConnected && Date\.now\(\) - touchedAt < 120000\);/);
  assert.match(lib, /const byTime = Object\.values\(spent\)\.reduce\(\(a, b\) => a \+ b, 0\) >= ENOUGH_TIME;/);
  assert.match(lib, /uses: byTime \? spent : homeUsage\(cards\), shares: byTime \? sharesOf\(spent\) : null/, "too little time yet: sized by content, as before");
  assert.match(read("web/js/pages/player.js"), /watchSection\(sectionOfFeed\(ep\.feed_url\), \(\) => !audio\.paused/);
  assert.match(read("web/js/pages/reels.js"), /watchSection\("reels", /);
  assert.match(read("web/js/pages/reader.js"), /watchSection\(sectionOfFeed\(ep\.feed_url\) \|\| "pages", /);
  assert.match(read("web/js/pages/book.js"), /watchSection\(sectionOfFeed\(ep\.feed_url\) \|\| "books", /);
  for (const p of ["web/js/pages/player.js", "web/js/pages/reels.js", "web/js/pages/reader.js", "web/js/pages/book.js"]) assert.match(read(p), /stopSection\(\);/, p);
  const map = read("web/js/components/homemap.js");
  assert.match(map, /const pct = n\.share \? `\$\{n\.share\}%` : "";/);
  assert.match(map, /t\("\{0\}% of your time in the last \{1\} days", n\.share, days\)/);
  assert.match(read("web/css/libraryhome.css"), /\.lh-stage \{[^}]*-webkit-user-select: none; user-select: none;/, "the owner's blue highlight");
});
