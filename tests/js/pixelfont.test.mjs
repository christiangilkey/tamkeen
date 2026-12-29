// The game's pixel font: the characters drawn by us (tools/fonts/build-pixel-two.mjs: 2, 3, 5, C, c) come from our own small
// files, at every weight, and Pixelify's own faces leave exactly those out. A 3 read as a 9 is a wrong number (2026-12-29).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url));
const OWN = [0x32, 0x33, 0x35, 0x43, 0x63];
const ranges = (s) => s.split(",").map((r) => r.trim().replace("U+", "").split("-").map((h) => parseInt(h, 16))).map(([a, b = a]) => [a, b]);
/** The characters a WOFF of ours holds (its cmap: one segment each). */
function characters(b) {
  for (let i = 0, n = b.readUInt16BE(12); i < n; i++) {
    const at = 44 + i * 20; if (b.toString("latin1", at, at + 4) !== "cmap") continue;
    const from = b.readUInt32BE(at + 4), packed = b.readUInt32BE(at + 8), plain = b.readUInt32BE(at + 12), raw = b.subarray(from, from + packed), t = packed < plain ? inflateSync(raw) : raw, segs = t.readUInt16BE(12 + 6) / 2;
    return Array.from({ length: segs }, (_, k) => t.readUInt16BE(12 + 14 + k * 2)).filter((c) => c !== 0xffff);
  }
  return [];
}
test("our own numbers and letters are asked for, and in the files, at every weight", () => {
  const css = read("web/css/app.css").toString("utf8"), faces = [...css.matchAll(/@font-face \{ font-family: "Pixelify Sans"; src: url\("\.\.\/fonts\/([^"]+)"\)[^;]*; font-weight: (\d+) \d+;[^}]*?unicode-range: ([^;]+);/g)];
  const mine = faces.filter((f) => f[1].startsWith("TamkeenPixelTwo")), latin = faces.filter((f) => f[1] === "PixelifySans-latin.woff2");
  assert.equal(mine.length, 4); assert.equal(latin.length, 4);
  for (const f of mine) { assert.deepEqual(ranges(f[3]).flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)), OWN); assert.deepEqual(characters(read(`web/fonts/${f[1]}`)).sort((a, b) => a - b), OWN, f[1]); }
  for (const f of latin) for (const c of OWN) assert.ok(!ranges(f[3]).some(([a, b]) => c >= a && c <= b), `${f[2]}: ${c.toString(16)}`);
});
