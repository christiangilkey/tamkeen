// Tamkeen's own "2" for the game's pixel font (the owner, 2026-11-28: "I don't like the 2 in our current Pixel Sans font.
// I think it needs a sharper corner on the bottom left to make it more distinct from other numbers").
//
// Pixelify Sans (SIL OFL, licenses/pixelify-sans.txt) draws its 2 with a rounded lower-left turn: the base starts one
// pixel in from the upright, which stops one pixel short of it, so the 2 reads almost like a Z or an a. This makes a
// font with one glyph, U+0032, on Pixelify's own grid and metrics: its 2 at each weight we use, traced pixel for pixel
// (tools/fonts/pixel-two.json, one font unit to a pixel at 1000 px), with the missing corner filled, so the upright meets
// the base square.
//
// And our own 5 (2026-12-11, the Item book's "12 of 59" read as "12 of S9"): Pixelify's 5 has its top rounded at both
// ends and a tail hanging from the top right, so at game sizes it is an S. Traced the same way (tools/fonts/pixel-five.json),
// its top bar is made flat and square across the whole width and the tail is taken away; the rest is Pixelify's own.
//
// And our own C and c (2026-12-11, the battle screen's "Oharge", "Oone wave", "Oave floor"): Pixelify's are its O and o
// with one pixel missing from the middle of the right side, so at game sizes they close up. Traced the same way
// (tools/fonts/pixel-c.json); the C is opened three pixels on the right (its rounded ends stay), the c its whole right
// side between its bars, which run flat to the right edge (as the 5's top), so no gap opens after it ("c harm").
//
// All five are in one small font a weight; web/css/app.css loads it as the same family, for U+0032, U+0033, U+0035, U+0043 and
// U+0063 only, and Pixelify's own faces leave those out.
//
// And our own 3 (2026-12-29, the reading checks' "30%" read "90%"): Pixelify's is its 9 with a small gap on the left. Its top
// bar is flat and square now, without the hook, and its middle bar begins further in (tools/fonts/pixel-three.json).
//
// And our own B (2026-12-29, a move card's "Gody Slam"): its left corners filled, its middle bar joined to the upright
// (tools/fonts/pixel-b.json). In a font of its own, for the names on move cards only (web/js/game/cardmarks.js).
//
// No packages: TrueType tables written by hand, packed as WOFF with Node's zlib.
//   node tools/fonts/build-pixel-two.mjs     -> web/fonts/TamkeenPixelTwo-{400,500,600,700}.woff (the 2, 3, 5, C and c)
//                                               web/fonts/TamkeenPixelB-700.woff (the B)

import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const here = new URL(".", import.meta.url);
const data = JSON.parse(readFileSync(new URL("pixel-two.json", here), "utf8"));
const five = JSON.parse(readFileSync(new URL("pixel-five.json", here), "utf8"));
const letters = JSON.parse(readFileSync(new URL("pixel-c.json", here), "utf8"));
const three = JSON.parse(readFileSync(new URL("pixel-three.json", here), "utf8"));
const bee = JSON.parse(readFileSync(new URL("pixel-b.json", here), "utf8"));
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

/** Rectangles with the box (or boxes) fill added and the box (or boxes) drop taken away, as rectangles again (cut on every edge, then rows
 *  of cells joined left to right and runs joined top to bottom). */
function reshape(rects, fill, drop) {
  const list = (b) => (!b ? [] : Array.isArray(b[0]) ? b : [b]); // (no box, one box, or a list of them)
  const fills = list(fill), drops = list(drop);
  const all = [...rects, ...fills, ...drops];
  const xs = [...new Set(all.flatMap((r) => [r[0], r[2]]))].sort((a, b) => a - b);
  const ys = [...new Set(all.flatMap((r) => [r[1], r[3]]))].sort((a, b) => a - b);
  const inside = (r, x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
  const runs = []; // per band of y: the [x0, x1] runs that are ink
  for (let j = 0; j < ys.length - 1; j++) {
    const y = (ys[j] + ys[j + 1]) / 2, row = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      if ((rects.some((r) => inside(r, x, y)) || fills.some((f) => inside(f, x, y))) && !drops.some((d) => inside(d, x, y))) {
        if (row.length && row[row.length - 1][1] === xs[i]) row[row.length - 1][1] = xs[i + 1]; else row.push([xs[i], xs[i + 1]]);
      }
    }
    runs.push(row);
  }
  const out = [];
  for (let j = 0; j < runs.length; j++) {
    for (const [x0, x1] of runs[j]) {
      if (j > 0 && runs[j - 1].some(([a, b]) => a === x0 && b === x1)) continue; // (already part of a rectangle from below)
      let k = j; while (k + 1 < runs.length && runs[k + 1].some(([a, b]) => a === x0 && b === x1)) k++;
      out.push([x0, ys[j], x1, ys[k + 1]]);
    }
  }
  return out;
}

const ABOUT = "The 2, 3, 5, C and c of Pixelify Sans (Copyright 2021 The Pixelify Sans Project Authors): the 2 with its lower-left corner squared, the 5 with a flat, square top, the C and c open on the right, for Tamkeen.";
function nameTable(weight, called = "Two", about = ABOUT) {
  const recs = [[1, `Tamkeen Pixel ${called}`], [2, "Regular"], [3, `Tamkeen Pixel ${called} ${weight}`], [4, `Tamkeen Pixel ${called} ${weight}`], [5, "Version 1.0"], [6, `TamkeenPixel${called}-${weight}`],
    [0, about],
    [13, "This Font Software is licensed under the SIL Open Font License, Version 1.1."]];
  const strs = recs.map(([, s]) => Buffer.from(s, "utf16le").swap16());
  let off = 0;
  const rows = recs.map(([id], i) => { const r = cat(u16(3), u16(1), u16(0x409), u16(id), u16(strs[i].length), u16(off)); off += strs[i].length; return r; });
  return cat(u16(0), u16(recs.length), u16(6 + recs.length * 12), ...rows, ...strs);
}

/** The font of one weight: `w` Pixelify's 2 (its metrics too), `f` the 5, `lt` the letters' rows for this weight. */
function font(weight, w, f, lt, names) {
  const gs = [ // [code point, glyph, advance], in code point order
    ...(f ? [[0x32, glyph(w.rects), w.adv], [0x35, glyph(reshape(f.rects, f.fill, f.drop)), f.adv]] : []),
    ...lt.map(([code, l]) => [code, glyph(reshape(l.rects, l.fill, l.drop)), l.adv]),
  ].sort((p, q) => p[0] - q[0]);
  const G = gs.map((x) => x[1]), n = gs.length + 1; // (glyph 0, .notdef, is empty)
  const glyf = cat(...G.map((g) => g.buf));
  const offs = [0, 0]; for (const g of G) offs.push(offs[offs.length - 1] + g.buf.length);
  const loca = cat(...offs.map((o) => u16(o / 2))); // short offsets
  const box = [Math.min(...G.map((g) => g.xMin)), Math.min(...G.map((g) => g.yMin)), Math.max(...G.map((g) => g.xMax)), Math.max(...G.map((g) => g.yMax))];
  const head = cat(u32(0x00010000), u32(0x00010000), u32(0), u32(0x5f0f3cf5), u16(0b1011), u16(UPM), u32(0), u32(0), u32(0), u32(0),
    ...box.map(i16), u16(weight >= 700 ? 1 : 0), u16(8), i16(2), i16(0), i16(0));
  const hhea = cat(u32(0x00010000), i16(w.asc), i16(-w.desc), i16(0), u16(Math.max(...gs.map((x) => x[2]))), i16(box[0]),
    i16(Math.min(...gs.map(([, g, adv]) => adv - g.xMax))), i16(box[2]),
    i16(1), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), u16(n));
  const hmtx = cat(u16(w.adv), i16(0), ...gs.flatMap(([, g, adv]) => [u16(adv), i16(g.xMin)]));
  const maxp = cat(u32(0x00010000), u16(n), u16(Math.max(...G.map((g) => g.pts))), u16(Math.max(...G.map((g) => g.contours))), u16(0), u16(0), u16(2), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0)); // (version 1: 32 bytes)
  // cmap: format 4, one segment a character (glyph k + 1 for the k-th), then the closing 0xFFFF
  const seg = [...gs.map(([code], k) => [code, code, k + 1 - code]), [0xffff, 0xffff, 1]];
  let pow = 1, lg = 0; while (pow * 2 <= seg.length) { pow *= 2; lg++; }
  const f4 = cat(u16(4), u16(16 + seg.length * 8), u16(0), u16(seg.length * 2), u16(pow * 2), u16(lg), u16(seg.length * 2 - pow * 2),
    ...seg.map((x) => u16(x[1])), u16(0), ...seg.map((x) => u16(x[0])), ...seg.map((x) => i16(x[2])), ...seg.map(() => u16(0)));
  const cmap = cat(u16(0), u16(1), u16(3), u16(1), u32(12), f4);
  const os2 = cat(u16(4), i16(w.adv), u16(weight), u16(5), u16(0), i16(650), i16(700), i16(0), i16(140), i16(650), i16(700), i16(0), i16(480), i16(50), i16(250),
    i16(0), Buffer.alloc(10), u32(1), u32(0), u32(0), u32(0), Buffer.from("TMKN"), u16(weight >= 700 ? 0x20 : 0x40), u16(gs[0][0]), u16(gs[gs.length - 1][0]),
    i16(w.asc), i16(-w.desc), i16(0), u16(w.asc), u16(w.desc), u32(1), u32(0), i16(Math.round(UPM * 0.5)), i16(Math.round(UPM * 0.7)), u16(0), u16(0x20), u16(0));
  const post = cat(u32(0x00030000), u32(0), i16(-100), i16(50), u32(0), u32(0), u32(0), u32(0), u32(0));
  const tables = { OS2: os2, cmap, glyf, head, hhea, hmtx, loca, maxp, name: nameTable(weight, ...(names || [])), post };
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
  const lt = [...Object.values(letters.glyphs), three].map((l) => [l.code, l.weights[weight]]);
  const buf = pack(font(Number(weight), w, five.weights[weight], lt));
  writeFileSync(out, buf);
  console.log(`web/fonts/TamkeenPixelTwo-${weight}.woff`, buf.length, "bytes");
}
{
  const buf = pack(font(700, bee, null, [[0x42, bee]], ["B", "The B of Pixelify Sans (Copyright 2021 The Pixelify Sans Project Authors): its left corners squared, its middle bar joined, for Tamkeen."]));
  writeFileSync(new URL("../../web/fonts/TamkeenPixelB-700.woff", here), buf);
  console.log("web/fonts/TamkeenPixelB-700.woff", buf.length, "bytes");
}
