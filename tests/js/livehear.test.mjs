// Words as you speak (web/js/livehear.js): the language tags, when live words are used, and the browser way with a
// stand-in SpeechRecognition (interim words shown as they grow, a pause ends it, problems sorted for the caller).
import { test } from "node:test";
import assert from "node:assert/strict";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.window ??= globalThis;
Object.defineProperty(globalThis, "navigator", { value: { userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537", platform: "Win32" }, configurable: true });
window.TAMKEEN_WEB = true;

/** A SpeechRecognition stand-in: `script` is what it does after start(), as [ms, fn(r)] steps. */
let script = [];
class FakeRecognition {
  start() { for (const [ms, fn] of script) setTimeout(() => fn(this), ms); }
  stop() { setTimeout(() => this.onend && this.onend(), 5); }
  abort() { setTimeout(() => this.onend && this.onend(), 5); }
}
const result = (r, items) => r.onresult({ resultIndex: 0, results: items.map(([text, isFinal]) => Object.assign([{ transcript: text }], { isFinal })) });
window.webkitSpeechRecognition = FakeRecognition;

const live = await import("../../web/js/livehear.js");

test("the language each kind of Arabic and Spanish is heard in", () => {
  assert.equal(live.liveTag("ar", ""), "ar-SA");
  assert.equal(live.liveTag("ar", "lev"), "ar-JO");
  assert.equal(live.liveTag("ar", "egy"), "ar-EG");
  assert.equal(live.liveTag("es", "es-ES"), "es-ES");
  assert.equal(live.liveTag("es", "es-419"), "es-MX");
  assert.equal(live.liveTag("fr"), "fr-FR");
});

test("live words in the web app unless switched off, or a language that failed before", () => {
  assert.equal(live.liveWay(), "browser");
  assert.ok(live.liveCan("ar-JO"));
  live.liveMissing("ar-JO");
  assert.ok(!live.liveCan("ar-JO"), "a tag this browser couldn't hear is recorded instead next time");
  assert.ok(live.liveCan("ar-SA"));
  live.liveOff(true);
  assert.equal(live.liveWay(), "");
  assert.equal(live.liveExists(), "browser", "the switch can still be shown");
  live.liveOff(false);
  assert.equal(live.liveWay(), "browser");
  assert.equal(live.liveWhere(), "Google");
});

test("words are shown as they grow, and the answer is everything said when it stops", async () => {
  script = [[20, (r) => result(r, [["أنا", false]])], [40, (r) => result(r, [["أنا من", false]])],
    [60, (r) => result(r, [["أنا من عمان", true]])], [80, (r) => result(r, [["أنا من عمان", true], ["و", false]])]];
  const seen = [];
  const me = await live.liveListen("ar-JO", (w) => seen.push(w));
  setTimeout(() => me.stop(), 150);
  const { text, problem } = await me.done;
  assert.deepEqual(seen.slice(0, 3), ["أنا", "أنا من", "أنا من عمان"]);
  assert.equal(text, "أنا من عمان و");
  assert.equal(problem, "");
});

test("problems are sorted: microphone refused, language missing, offline; nothing said is no problem", async () => {
  for (const [error, want] of [["not-allowed", "mic"], ["language-not-supported", "language"], ["network", "network"], ["no-speech", ""], ["audio-capture", "unavailable"]]) {
    script = [[10, (r) => { r.onerror({ error }); r.onend(); }]];
    const me = await live.liveListen("es-MX", () => {});
    const { text, problem } = await me.done;
    assert.equal(text, "");
    assert.equal(problem, want, error);
  }
});

test("cancelling drops what was heard", async () => {
  script = [[10, (r) => result(r, [["hola", false]])]];
  const me = await live.liveListen("es-MX", () => {});
  setTimeout(() => me.cancel(), 40);
  const { text, problem } = await me.done;
  assert.equal(text, "");
  assert.equal(problem, "");
});
