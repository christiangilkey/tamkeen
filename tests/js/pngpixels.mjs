// A PNG's pixels for the tests, {w, h, px: RGBA}: 8 bits a channel (a palette may have 1, 2 or 4), grey, RGB, palette or RGBA, not interlaced, as the art
// tools save them. (Older tests carry their own copy.)
import { inflateSync } from "node:zlib";

export function pngPixels(b) {
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), depth = b[24], type = b[25], idat = [];
  if ((depth !== 8 && !(type === 3 && depth < 8)) || b[28]) throw new Error(`a PNG this reader doesn't know: ${depth} bits, interlace ${b[28]}`);
  let plte = null, trns = null;
  for (let at = 8; at < b.length;) {
    const len = b.readUInt32BE(at), id = b.toString("latin1", at + 4, at + 8), data = b.subarray(at + 8, at + 8 + len);
    if (id === "IDAT") idat.push(data); else if (id === "PLTE") plte = data; else if (id === "tRNS") trns = data;
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), n = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], line = Math.ceil((w * n * depth) / 8), row = new Uint8Array(line), px = new Uint8Array(w * h * 4);
  let prev = new Uint8Array(line);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (line + 1)], src = raw.subarray(y * (line + 1) + 1, (y + 1) * (line + 1));
    for (let i = 0; i < line; i++) {
      const a = i >= n ? row[i - n] : 0, up = prev[i], c = i >= n ? prev[i - n] : 0, p = a + up - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      row[i] = src[i] + [0, a, up, (a + up) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? up : c][f];
    }
    for (let x = 0; x < w; x++) {
      const s = depth < 8 ? [(row[(x * depth) >> 3] >> (8 - depth - ((x * depth) & 7))) & ((1 << depth) - 1)] : row.subarray(x * n, x * n + n), o = (y * w + x) * 4;
      if (type === 3) { px.set(plte.subarray(s[0] * 3, s[0] * 3 + 3), o); px[o + 3] = trns && s[0] < trns.length ? trns[s[0]] : 255; }
      else if (type <= 0 || type === 4) { px[o] = px[o + 1] = px[o + 2] = s[0]; px[o + 3] = type === 4 ? s[1] : 255; }
      else { px.set(s.subarray(0, 3), o); px[o + 3] = type === 6 ? s[3] : 255; }
    }
    prev = Uint8Array.from(row);
  }
  return { w, h, px };
}
