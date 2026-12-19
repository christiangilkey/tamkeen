// Transcribe on a phone or in the web app with nothing there to write it down (2026-12-19): Tamkeen's own listener is
// offered first (components/modeloffer.js), the size said before it downloads, instead of waiting for ever for a
// computer that isn't there. Nobody who chose already is asked again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const L = await import("../../web/js/localstt.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("asked only when nothing here can write it down and nobody chose otherwise", () => {
  const fresh = { lang: "es", on: false, mode: "local", tier: "", computer: false, chose: false };
  assert.equal(L.offerNeeded(fresh), true, "a brand-new phone");
  assert.equal(L.offerNeeded({ ...fresh, mode: "cloud" }), true, "an online service picked but no key given yet: it can't work");
  assert.equal(L.offerNeeded({ ...fresh, mode: "cloud", on: true }), false, "their own key");
  assert.equal(L.offerNeeded({ ...fresh, mode: "device", tier: "small" }), false, "the listener is here");
  assert.equal(L.offerNeeded({ ...fresh, mode: "device" }), true, "this device chosen, its download gone");
  assert.equal(L.offerNeeded({ ...fresh, tier: "base" }), false, "downloaded, then the computer chosen");
  assert.equal(L.offerNeeded({ ...fresh, computer: true }), false, "a computer already writes them");
  assert.equal(L.offerNeeded({ ...fresh, chose: true }), false, "Send it to my computer");
  assert.equal(L.offerNeeded({ ...fresh, lang: "ceb" }), false, "Bisaya: only the computer can (its own notice)");
});

test("the size offered: never 759 MB first on a phone, never Fast for Arabic", () => {
  assert.deepEqual(L.offerTiers({ webgpu: true, memory: 8, lang: "es", phone: true }), { main: "small", smaller: "base" });
  assert.deepEqual(L.offerTiers({ webgpu: true, memory: 0, lang: "ar", phone: true }), { main: "small", smaller: "" });
  assert.deepEqual(L.offerTiers({ webgpu: true, memory: 8, lang: "ar" }), { main: "turbo", smaller: "small" });
  assert.deepEqual(L.offerTiers({ webgpu: false, memory: 8, lang: "es", phone: true }), { main: "small-cpu", smaller: "base" });
  assert.deepEqual(L.offerTiers({ webgpu: false, memory: 2, lang: "es", phone: true }), { main: "base", smaller: "" });
  for (const lang of ["ar", "es", "fr"]) for (const webgpu of [true, false]) for (const memory of [0, 2, 4, 8]) for (const phone of [true, false])
    for (const broken of [[], ["small"], ["turbo", "small"], ["turbo", "small", "small-cpu", "base"]]) {
      const o = L.offerTiers({ webgpu, memory, lang, phone, broken });
      for (const k of [o.main, o.smaller]) {
        assert.ok(k === "" || L.LOCAL_TIERS[k], "a real size or none");
        assert.ok(!broken.includes(k), "never one that gave nonsense here");
        if (lang === "ar") assert.notEqual(k, "base");
      }
      if (o.smaller) assert.ok(L.LOCAL_TIERS[o.smaller].mb < L.LOCAL_TIERS[o.main].mb);
    }
});

test("a computer is known by the transcripts it made (app/jobs.py's label), not by this device's or a web page's", () => {
  assert.match(read("app/jobs.py"), /f"\{engine\.engine\}:\{engine\.model_size\}/);
  for (const m of ["faster-whisper:large-v3-turbo:cuda", "mlx:large-v3-turbo:mlx"]) assert.equal(L.fromComputer(m), true, m);
  for (const m of ["", null, undefined, "device:whisper-small", "webpage", "book", "youtube-auto", "netflix-es", "shared", "whisper-large-v3"]) assert.equal(L.fromComputer(m), false, String(m));
});

test("a download that stops says why", () => {
  const kind = (e, o) => L.downloadProblem(e, o).kind;
  assert.equal(kind(new Error("x"), { online: false }), "offline");
  assert.equal(kind(Object.assign(new Error("no room"), { noRoom: true })), "room");
  assert.equal(kind(new Error("QuotaExceededError: the quota has been exceeded")), "room");
  assert.equal(kind(new Error("Failed to fetch")), "connection");
  assert.equal(kind(new Error("Load failed")), "connection", "Safari's word for it");
  assert.equal(kind(new Error("Could not locate file: (503)")), "connection");
  assert.equal(kind(new Error("no available backend found")), "device");
});

test("the computer, once chosen, is remembered on this device", () => {
  assert.equal(L.choseComputer(), false);
  L.chooseComputer(true);
  assert.equal(L.choseComputer(), true);
  L.chooseComputer(false);
  assert.equal(L.choseComputer(), false);
  assert.match(read("web/js/components/sttsetup.js"), /chooseComputer\(r\.value === "local"\)/, "Settings' choice counts too");
});

test("the sheet: the size is on the button, the listener first, then the computer, then a key; no nudge to a free key", () => {
  const src = read("web/js/components/modeloffer.js");
  const sheet = src.slice(src.indexOf("function openSheet"));
  const at = (s) => { const i = sheet.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('data-act="get"') < at('data-act="computer"') && at('data-act="computer"') < at('data-act="key"'));
  assert.match(sheet, /class="primary" data-act="get"/);
  assert.equal((sheet.match(/class="primary"/g) || []).length, 1, "one main button");
  assert.match(sheet, /t\("Download \(\{0\} MB\)", LOCAL_TIERS\[tier\]\.mb\)/);
  assert.match(sheet, /job\.cancelled = true; getting = null; stopLocal\(\)/, "Cancel stops it");
  assert.match(src, /storage\.estimate/, "room is checked before the download");
  for (const f of ["web/js/components/modeloffer.js", "web/js/pages/library.js"]) assert.ok(!/free (API )?key|free allowance/i.test(read(f)), f);
});

test("an episode left for the computer says so and can be written here; one being written here doesn't", () => {
  assert.match(read("mobile/src/js/backend.js"), /for_computer: !job && !e\.transcript_rev && !!e\.transcribe_requested_at/);
  const svc = read("mobile/src/js/transcribe-service.js");
  assert.match(svc, /event\.for_computer = event\.status === "queued" && !jobs\.has\(uid\)/);
  assert.ok(svc.indexOf("jobs.delete(uid);\n          tell(uid, { status: \"queued\"") > 0, "left for the computer: out of this device's queue before it is told");
  const lib = read("web/js/pages/library.js");
  assert.match(lib, /ep\.for_computer \? "Waiting for your computer" : "Queued"/);
  assert.match(lib, /if \(canWriteHere\(ep\)\) btn\("Write it here"/);
  assert.match(read("web/js/pages/player.js"), /here \? "Write it here"/);
  for (const f of ["audiobooksheet", "lessonview"]) assert.match(read(`web/js/components/${f}.js`), /await readyToTranscribe\(/, f);
});
