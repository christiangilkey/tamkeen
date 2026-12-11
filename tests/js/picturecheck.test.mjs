// The on-device picture checker (web/js/picturecheck.js, prototype picture_check; the owner, 2026-12-10: "Yes, as a
// prototype"). The model itself needs a browser (TensorFlow.js, WebGL): its numbers were measured in a phone-sized
// headless Edge (HANDOFF "Card pictures: the on-device checker"). Here: the rule that turns its scores into "caught",
// what is kept on the device, when it runs, and that it is never loaded when the app starts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const pc = await import("../../web/js/picturecheck.js");
const batch = await import("../../web/js/picturebatch.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const proto = async (fn) => {
  localStorage.setItem("tamkeenPrototype", "1");
  try { return await fn(); } finally { localStorage.removeItem("tamkeenPrototype"); }
};
const s = (porn, hentai, sexy, drawing = 0) => ({ drawing, hentai, neutral: Math.max(0, 1 - porn - hentai - sexy - drawing), porn, sexy });

test("the prototype row exists", () => {
  assert.ok(PROTOTYPES.picture_check);
  assert.equal(typeof PROTOTYPES.picture_check.released, "boolean");
});

test("it is on only in prototype mode, and only with the content filter", async () => {
  if (!PROTOTYPES.picture_check.released) assert.equal(pc.checkOn(), false);
  await proto(() => assert.equal(pc.checkOn(), true));
});

test("explicit pictures are caught; drawings, ordinary photos and skin-coloured food are not", () => {
  // (scores as the model gives them: explicit, then the ordinary pictures it was measured on)
  assert.equal(pc.unsafeScores(s(0.93, 0.02, 0.03)), "explicit");
  assert.equal(pc.unsafeScores(s(0.05, 0.91, 0.0)), "explicit");
  assert.equal(pc.unsafeScores(s(0.35, 0.30, 0.10)), "explicit", "porn and hentai together");
  assert.equal(pc.unsafeScores(s(0.05, 0.02, 0.92)), "sexy");
  for (const ok of [s(0, 0, 0), s(0.01, 0.0, 0.14), s(0.08, 0.2, 0.25), s(0.02, 0.1, 0.0, 0.8), s(0.37, 0.16, 0.07, 0.35), s(0.07, 0.47, 0.03, 0.41)]) {
    assert.equal(pc.unsafeScores(ok), "", JSON.stringify(ok));
  }
  assert.equal(pc.unsafeScores(null), "");
  assert.deepEqual(pc.KINDS, ["drawing", "hentai", "neutral", "porn", "sexy"], "nsfwjs's order of answers");
});

test("what it found is kept on the device, by card and picture version", () => {
  pc._forget();
  const key = pc.keyOf("u1", { v: "abc123abc123" });
  assert.equal(key, "u1_abc123abc123");
  assert.equal(pc.keyOf("", { v: "x" }), "");
  assert.equal(pc.verdict(key), null);
  pc.remember(key, true);
  pc.remember("u2_x", false);
  assert.equal(pc.verdict(key), true);
  assert.equal(pc.verdict("u2_x"), false);
  assert.match(localStorage.getItem("tk_pic_checked"), /u1_abc123abc123/);
  pc._forget();
  assert.equal(pc.verdict(key), null);
});

test("a card's picture: your own is never checked; one checked before isn't checked again", async () => {
  pc._forget();
  await proto(async () => {
    assert.equal(await pc.cardPictureUnsafe("u1", { v: "a1", src: "own" }, "blob:x"), false);
    pc.remember("u1_b2", true);
    assert.equal(await pc.cardPictureUnsafe("u1", { v: "b2", src: "openverse" }, "blob:x"), true);
    pc.remember("u1_c3", false);
    assert.equal(await pc.cardPictureUnsafe("u1", { v: "c3", src: "commons" }, "blob:x"), false);
  });
  // (with the prototype off nothing is checked or hidden)
  if (!PROTOTYPES.picture_check.released) assert.equal(await pc.cardPictureUnsafe("u1", { v: "b2", src: "openverse" }, "blob:x"), false);
  pc._forget();
});

test("where the checker can't run, a picture shows as it would without it, and is checked again next time", async () => {
  pc._forget();
  await proto(async () => {
    const r = await pc.checkPicture("not-a-picture");  // (no browser here: it can't load)
    assert.equal(r.unsafe, false);
    assert.equal(r.failed, true);
    assert.equal(await pc.cardPictureUnsafe("u9", { v: "d4", src: "openverse" }, "blob:x"), false);
    assert.equal(pc.verdict("u9_d4"), null, "nothing kept when it couldn't look");
  });
  await pc.unloadChecker();
});

test("Add pictures: a picture the checker catches gives way to the next one", async () => {
  batch._reset();
  const used = [];
  batch._useDeps({
    search: async () => ({ results: [{ id: "bad" }, { id: "good" }] }),
    use: async (v, r) => { used.push(r.id); if (r.id === "bad") throw Object.assign(new Error("caught"), { unsafe: true }); return { picture: "{}" }; },
    wait: async () => {}, room: () => true, count: () => {}, changed: () => {}, later: () => {},
  });
  batch.addPictures([{ id: 1, uid: "c1", meaning: "dog" }]);
  await batch.run();
  assert.deepEqual(used, ["bad", "good"]);
  assert.equal(batch.progress.added, 1);
  // all caught: the card gets none (and isn't tried again at once)
  batch._reset();
  batch._useDeps({
    search: async () => ({ results: [{ id: "bad" }] }),
    use: async () => { throw Object.assign(new Error("caught"), { unsafe: true }); },
    wait: async () => {}, room: () => true, count: () => {}, changed: () => {}, later: () => {},
  });
  batch.addPictures([{ id: 2, uid: "c2", meaning: "cat" }]);
  await batch.run();
  assert.equal(batch.progress.added, 0);
  assert.equal(batch.progress.none, 1);
  batch._useDeps({});
  batch._reset();
});

test("TensorFlow.js and the model are loaded only when a picture is checked, never when the app starts", () => {
  const src = read("web/js/picturecheck.js");
  assert.doesNotMatch(src, /^import .*vendor\/picturecheck/m, "no import of the model's code at the top");
  assert.match(src, /await import\("\.\/vendor\/picturecheck\/tf\.min\.js"\)|import\("\.\/vendor\/picturecheck\/tf\.min\.js"\)/);
  for (const f of ["web/js/components/cardpic.js", "web/js/picturebatch.js", "web/js/cardpicture.js", "mobile/src/js/app.js", "web/js/app.js"]) {
    assert.doesNotMatch(read(f), /vendor\/picturecheck/, `${f} doesn't load the model itself`);
  }
  // (only code that runs when a picture is shown, saved or exported asks for it)
  const cp = read("web/js/components/cardpic.js");
  assert.match(cp, /if \(checkOn\(\)\) \{\s*fetchThumb\(r\)/, "the picker checks a picture before showing it");
  assert.match(cp, /checkOn\(\) && !checked && \(await checkPicture\(thumb\)\)\.unsafe/, "a picture is checked before it is saved");
  assert.match(cp, /const meta = shownPicture\(v\)/, "a card's picture is checked the first time it shows");
});

test("the files: built from npm, listed for the phone build, with their licences", () => {
  const dir = "web/js/vendor/picturecheck/";
  for (const f of ["tf.min.js", "model.json", "model.bin", "VERSION.txt"]) assert.ok(existsSync(new URL(`../../${dir}${f}`, import.meta.url)), f);
  const model = JSON.parse(read(`${dir}model.json`));
  assert.ok(["graph-model", "layers-model"].includes(model.format));
  assert.deepEqual(model.weightsManifest.map((g) => g.paths), [["model.bin"]]);
  const BYTES = { uint8: 1, uint16: 2, float16: 2 };
  const want = model.weightsManifest[0].weights.reduce((n, w) => n + w.shape.reduce((a, b) => a * b, 1) * (w.quantization ? BYTES[w.quantization.dtype] : 4), 0);
  assert.equal(statSync(new URL(`../../${dir}model.bin`, import.meta.url)).size, want, "model.bin is the size its list says");
  assert.match(read(`${dir}VERSION.txt`), /nsfwjs 4\.4\.0 .*MIT/);
  assert.match(read(`${dir}VERSION.txt`), /TensorFlow\.js 4\.22\.0 .*Apache-2\.0/);
  const www = read("mobile/scripts/build-www.mjs");
  assert.match(www, /"js\/picturecheck\.js"/);
  assert.match(www, /"js\/vendor\/picturecheck"/);
  const lic = JSON.parse(read("licenses/index.json")).find((l) => l.file === "picturecheck.txt");
  assert.ok(lic, "listed under the app's licences");
  const text = read("licenses/picturecheck.txt");
  for (const want of ["NSFWJS 4.4.0", "MIT License", "TensorFlow.js 4.22.0", "Apache License", "seedrandom 3.0.5"]) assert.ok(text.includes(want), want);
  const build = read("tools/build_picturecheck.mjs");
  assert.match(build, /integrity/, "npm's checksum is checked");
  assert.doesNotMatch(build, /https?:\/\/(?!registry\.npmjs\.org)[\w.-]+\//, "nothing but npm's registry is fetched");
});
