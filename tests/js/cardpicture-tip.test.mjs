// Pictures on cards, found more easily (prototype card_pictures_auto; the owner's pick "C: both", 2026-12-09):
// "Add a picture to new cards" on unless switched off, and a one-time tip on the back of a review card.
// The tests pass with the row released or not.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const batch = await import("../../web/js/picturebatch.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const released = PROTOTYPES.card_pictures_auto && PROTOTYPES.card_pictures_auto.released === true;

test("the prototype row exists", () => {
  assert.ok(PROTOTYPES.card_pictures_auto, "card_pictures_auto");
});

test("new cards get a picture unless the switch was turned off (prototype mode, or released)", () => {
  localStorage.setItem("tamkeenPrototype", "1");
  try {
    localStorage.removeItem("tk_pic_auto");
    assert.equal(batch.autoOn(), true, "never touched: on");
    batch.setAuto(false);
    assert.equal(localStorage.getItem("tk_pic_auto"), "0", "switching it off is remembered");
    assert.equal(batch.autoOn(), false, "switched off: stays off");
    batch.setAuto(true);
    assert.equal(batch.autoOn(), true);
  } finally {
    localStorage.removeItem("tk_pic_auto");
    localStorage.removeItem("tamkeenPrototype");
  }
  // Out of prototype mode: on by default only once the row is released; "1" and "0" are kept either way.
  assert.equal(batch.autoOn(), released);
  localStorage.setItem("tk_pic_auto", "1");
  assert.equal(batch.autoOn(), true, "someone who switched it on keeps it on");
  localStorage.setItem("tk_pic_auto", "0");
  assert.equal(batch.autoOn(), false, "someone who switched it off keeps it off");
  localStorage.removeItem("tk_pic_auto");
});

test("the tip shows once per device", () => {
  localStorage.setItem("tamkeenPrototype", "1");
  try {
    localStorage.removeItem("tk_pic_tip_seen");
    assert.equal(batch.tipDue(), true);
    batch.tipShown();
    assert.equal(batch.tipDue(), false, "never again on this device");
  } finally {
    localStorage.removeItem("tk_pic_tip_seen");
    localStorage.removeItem("tamkeenPrototype");
  }
  assert.equal(batch.tipDue(), released, "without prototype mode: only once released");
});

test("the tip sits under the picture on the review card's back, plain and closable", () => {
  const review = read("web/js/pages/review.js");
  assert.match(review, /<div class="rv-pic" hidden><\/div>\s*<div class="rv-pic-tip" role="note" hidden><\/div>/);
  assert.match(review, /pictureTip\(face\.querySelector\("\.rv-pic-tip"\)\)/);
  const pic = read("web/js/components/cardpic.js");
  assert.match(pic, /if \(document\.querySelector\("\.tour"\)\) return;\s*if \(!tipDue\(\) \|\| !host\.isConnected\) return;\s*tipShown\(\);/, "waits for a card without the first-time hint; marked as shown as soon as it shows");
  assert.match(pic, /class="cp-tip-ok">Got it</, "a way to close it");
  const css = read("web/css/app.css");
  const rule = css.slice(css.indexOf(".rv-pic-tip {"), css.indexOf(".cp-tip-ok {") + 400);
  assert.ok(!/background:\s*var\(--surface|border:\s*1px|box-shadow/.test(rule.split(".cp-tip-ok")[0]), "no box around the tip");
});

test("with the day's searches used up, the rest wait for tomorrow (with Commons on)", async () => {
  localStorage.setItem("tamkeenPrototype", "1");
  try {
    batch._reset();
    batch._useDeps({ search: async () => ({ results: [] }), use: async () => ({}), wait: async () => {}, room: () => false, count: () => {} });
    batch.addPictures([{ id: 1, uid: "a", meaning: "dog" }, { id: 2, uid: "b", meaning: "cat" }]);
    await batch.run();
    assert.equal(batch.progress.stopped, "day");
    assert.deepEqual(batch.waiting().map((x) => x.uid).sort(), ["a", "b"]);
  } finally {
    batch._reset();
    batch._useDeps({});
    localStorage.removeItem("tamkeenPrototype");
  }
});
