// Tamkeen's own "2" for the game's pixel font (the owner, 2026-11-28: "I don't like the 2 in our current Pixel Sans font.
// I think it needs a sharper corner on the bottom left to make it more distinct from other numbers").
//
// Pixelify Sans (SIL OFL, licenses/pixelify-sans.txt) draws its 2 with a rounded lower-left turn: the base starts one
// pixel in from the upright, which stops one pixel short of it, so the 2 reads almost like a Z or an a. This makes a
// font with one glyph, U+0032, on Pixelify's own grid and metrics: its 2 at each weight we use, traced pixel for pixel
// (tools/fonts/pixel-two.json, one font unit to a pixel at 1000 px), with the missing corner filled, so the upright meets
// the base square. web/css/app.css loads it as the same family, for U+0032 only; Pixelify's own faces leave the 2 out.
//
// No packages: TrueType tables written by hand, packed as WOFF with Node's zlib.
//   node tools/fonts/build-pixel-two.mjs     -> web/fonts/TamkeenPixelTwo-{400,500,600,700}.woff

import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const here = new URL(".", import.meta.url);
const data = JSON.parse(readFileSync(new URL("pixel-two.json", here), "utf8"));
const UPM = 1000;

const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n & 0xffff); return b; };
const i16 = (n) => { const b = Buffer.alloc(2); b.writeInt16BE(n); return b; };
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const cat = (...parts) => Buffer.concat(parts);
const pad4 = (b) => (b.length % 4 ? cat(b, Buffer.alloc(4 - (b.length % 4))) : b);
function checksum(b) { b = pad4(b); let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + b.readUInt32BE(i)) >>> 0; return s; }

/** A simple glyph from rectangles [x0, y0, x1, y1] (font units, y up): one clockwise contour each. */
function glyph(rects) {
  const pts = [];
  const ends = [];
  for (const [x0, y0, x1, y1] of rects) { pts.push([x0, y0], [x0, y1], [x1, y1], [x1, y0]); ends.push(pts.length - 1); } // (clockwise: up, right, down)
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const head = cat(i16(rects.length), i16(Math.min(...xs)), i16(Math.min(...ys)), i16(Math.max(...xs)), i16(Math.max(...ys)));
  const flags = Buffer.alloc(pts.length, 1); // on-curve, coordinates as 16-bit deltas
  let px = 0, py = 0;
  const dx = [], dy = [];
  for (const [x, y] of pts) { dx.push(i16(x - px)); dy.push(i16(y - py)); px = x; py = y; }
  return { buf: pad4(cat(head, ...ends.map(u16), u16(0), flags, ...dx, ...dy)), xMin: Math.min(...xs), yMin: Math.min(...ys), xMax: Math.max(...xs), yMax: Math.max(...ys), pts: pts.length, contours: rects.length };
}

function nameTable(weight) {
  const recs = [[1, "Tamkeen Pixel Two"], [2, "Regular"], [3, `Tamkeen Pixel Two ${weight}`], [4, `Tamkeen Pixel Two ${weight}`], [5, "Version 1.0"], [6, `TamkeenPixelTwo-${weight}`],
    [0, "The 2 of Pixelify Sans (Copyright 2021 The Pixelify Sans Project Authors), its lower-left corner squared, for Tamkeen."],
    [13, "This Font Software is licensed under the SIL Open Font License, Version 1.1."]];
  const strs = recs.map(([, s]) => Buffer.from(s, "utf16le").swap16());
  let off = 0;
  const rows = recs.map(([id], i) => { const r = cat(u16(3), u16(1), u16(0x409), u16(id), u16(strs[i].length), u16(off)); off += strs[i].length; return r; });
  return cat(u16(0), u16(recs.length), u16(6 + recs.length * 12), ...rows, ...strs);
}

function font(weight, w) {
  const g = glyph(w.rects);
  const glyf = g.buf; // glyph 0 (.notdef) is empty; glyph 1 is the 2
  const loca = cat(u16(0), u16(0), u16(glyf.length / 2)); // short offsets
  const head = cat(u32(0x00010000), u32(0x00010000), u32(0), u32(0x5f0f3cf5), u16(0b1011), u16(UPM), u32(0), u32(0), u32(0), u32(0),
    i16(g.xMin), i16(g.yMin), i16(g.xMax), i16(g.yMax), u16(weight >= 700 ? 1 : 0), u16(8), i16(2), i16(0), i16(0));
  const hhea = cat(u32(0x00010000), i16(w.asc), i16(-w.desc), i16(0), u16(w.adv), i16(g.xMin), i16(w.adv - g.xMax), i16(g.xMax),
    i16(1), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), u16(2));
  const hmtx = cat(u16(w.adv), i16(0), u16(w.adv), i16(g.xMin));
  const maxp = cat(u32(0x00010000), u16(2), u16(g.pts), u16(g.contours), u16(0), u16(0), u16(2), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0)); // (version 1: 32 bytes)
  // cmap: format 4, U+0032 -> glyph 1
  const seg = [[0x32, 0x32, 1 - 0x32], [0xffff, 0xffff, 1]];
  const f4 = cat(u16(4), u16(16 + seg.length * 8), u16(0), u16(seg.length * 2), u16(4), u16(1), u16(0), // (searchRange, entrySelector, rangeShift for 2 segments)
    ...seg.map((s) => u16(s[1])), u16(0), ...seg.map((s) => u16(s[0])), ...seg.map((s) => i16(s[2])), ...seg.map(() => u16(0)));
  const cmap = cat(u16(0), u16(1), u16(3), u16(1), u32(12), f4);
  const os2 = cat(u16(4), i16(w.adv), u16(weight), u16(5), u16(0), i16(650), i16(700), i16(0), i16(140), i16(650), i16(700), i16(0), i16(480), i16(50), i16(250),
    i16(0), Buffer.alloc(10), u32(1), u32(0), u32(0), u32(0), Buffer.from("TMKN"), u16(weight >= 700 ? 0x20 : 0x40), u16(0x32), u16(0x32),
    i16(w.asc), i16(-w.desc), i16(0), u16(w.asc), u16(w.desc), u32(1), u32(0), i16(Math.round(UPM * 0.5)), i16(Math.round(UPM * 0.7)), u16(0), u16(0x20), u16(0));
  const post = cat(u32(0x00030000), u32(0), i16(-100), i16(50), u32(0), u32(0), u32(0), u32(0), u32(0));
  const tables = { OS2: os2, cmap, glyf, head, hhea, hmtx, loca, maxp, name: nameTable(weight), post };
  const tags = { OS2: "OS/2" };
  return Object.entries(tables).map(([k, b]) => ({ tag: tags[k] || k, data: b })).sort((a, b) => (a.tag < b.tag ? -1 : 1));
}

/** The tables as a TrueType file (for its checksum adjustment) and as WOFF (what the app loads). */
function pack(tables) {
  const n = tables.length;
  let pow = 1, lg = 0; while (pow * 2 <= n) { pow *= 2; lg++; }
  // the plain file, to set head.checkSumAdjustment
  let off = 12 + n * 16;
  const dir = [], body = [];
  for (const t of tables) { dir.push(cat(Buffer.from(t.tag), u32(checksum(t.data)), u32(off), u32(t.data.length))); body.push(pad4(t.data)); off += pad4(t.data).length; }
  const sfnt = cat(u32(0x00010000), u16(n), u16(pow * 16), u16(lg), u16(n * 16 - pow * 16), ...dir, ...body);
  const head = tables.find((t) => t.tag === "head");
  head.data.writeUInt32BE((0xb1b0afba - checksum(sfnt)) >>> 0, 8);
  // WOFF 1.0: each table zlib-compressed (kept as is when that isn't smaller)
  let woffOff = 44 + n * 20;
  const wdir = [], wbody = [];
  for (const t of tables) {
    const z = deflateSync(t.data);
    const data = z.length < t.data.length ? z : t.data;
    const plain = t.tag === "head" ? cat(t.data.subarray(0, 8), u32(0), t.data.subarray(12)) : t.data; // (head's sum is taken with its adjustment as 0)
    wdir.push(cat(Buffer.from(t.tag), u32(woffOff), u32(data.length), u32(t.data.length), u32(checksum(plain))));
    wbody.push(pad4(data));
    woffOff += pad4(data).length;
  }
  const total = woffOff;
  const sfntSize = 12 + n * 16 + tables.reduce((s, t) => s + pad4(t.data).length, 0);
  const header = cat(Buffer.from("wOFF"), u32(0x00010000), u32(total), u16(n), u16(0), u32(sfntSize), u16(1), u16(0), u32(0), u32(0), u32(0), u32(0), u32(0));
  return cat(header, ...wdir, ...wbody);
}

for (const [weight, w] of Object.entries(data.weights)) {
  const out = new URL(`../../web/fonts/TamkeenPixelTwo-${weight}.woff`, here);
  const buf = pack(font(Number(weight), w));
  writeFileSync(out, buf);
  console.log(`web/fonts/TamkeenPixelTwo-${weight}.woff`, buf.length, "bytes");
}
