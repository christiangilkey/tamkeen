// A lesson's pages sent with it to a class (prototype file_pages, the owner's 27A): the teacher's kept pages
// (pagestore.js) go up with the lesson as gzipped JSON files, "pages-<version>-<k>.json.gz", beside its packed
// passage in the "dli-lessons" storage (whose rules take gzip and audio only, so each page's JPEG picture travels
// inside as base64). The places to answer are the teacher's, with the ones changed by hand already in; the teacher's
// own answers are never sent. A student's device takes them in and keeps them as its own pages, so a page answer
// that belongs to a question is that question's answer and goes with Hand in. Everything that arrives is checked
// here before it is kept: only these fields, numbers in range, text cut to length, a picture that is a JPEG.

import { fieldsOf } from "./pagelayout.js";
import { cleanField } from "./lessons.js";

export const PAGES_FORMAT = "tamkeen-pages";
const MAX_PAGES = 200;
const MAX_LINES = 600; // lines of text on one page
const PART_BYTES = 18 * 1024 * 1024; // base64 letters in one file (the storage takes 25 MB a file)
const PART_RE = /^pages-(\d{1,6})-(\d{1,3})\.json\.gz$/;

const str = (v, n) => String(v ?? "").slice(0, n);
const c1000 = (v) => Math.round(Math.max(0, Math.min(1000, Number(v) || 0)));

function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(text) {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** The page files of a lesson's newest version, in order, among its `files`. */
export function pageParts(files) {
  const all = [...(files || [])].map(String).map((f) => [f, f.match(PART_RE)]).filter(([, m]) => m);
  const newest = Math.max(0, ...all.map(([, m]) => Number(m[1])));
  return all.filter(([, m]) => Number(m[1]) === newest).sort(([, a], [, b]) => Number(a[2]) - Number(b[2])).map(([f]) => f);
}

/** The name of part `k` (from 1) of version `version`'s pages. */
export const pagePartName = (version, k) => `pages-${version}-${k}.json.gz`;

/** The kept pages ready to send: each page with its places as they stand (`edits`: the places changed by hand,
 *  lessons.js sheet.f) and its picture as base64; a Word or text file among them as its text. In parts of at most
 *  PART_BYTES, each {format, v, part, of, pages}. [] when there is no page with a picture. */
export async function packPages(pages, edits = {}) {
  const list = (pages || []).slice(0, MAX_PAGES);
  if (!list.some((pg) => pg && pg.img)) return [];
  const out = [];
  let cur = [];
  let size = 0;
  for (const pg of list) {
    if (!pg) continue;
    let item;
    if (pg.kind === "text") item = { kind: "text", name: str(pg.name, 200), text: (pg.text || []).slice(0, 20000) };
    else if (pg.img) {
      const jpg = toBase64(new Uint8Array(await pg.img.arrayBuffer()));
      item = { n: pg.n, w: pg.w, h: pg.h, kind: pg.kind, lines: pg.lines || [], fields: fieldsOf(pg, edits), jpg };
    } else continue;
    const weight = (item.jpg ? item.jpg.length : 0) + 2000;
    if (cur.length && size + weight > PART_BYTES) { out.push(cur); cur = []; size = 0; }
    cur.push(item);
    size += weight;
  }
  if (cur.length) out.push(cur);
  return out.map((p, i) => ({ format: PAGES_FORMAT, v: 1, part: i + 1, of: out.length, pages: p }));
}

function cleanLine(l) {
  if (!l || typeof l !== "object") return null;
  const t = str(l.t, 2000);
  const x0 = c1000(l.x0), x1 = c1000(l.x1), y0 = c1000(l.y0), y1 = c1000(l.y1);
  if (!t.trim() || x1 <= x0 || y1 <= y0) return null;
  return { t, dir: l.dir === "rtl" ? "rtl" : "ltr", x0, x1, y0, y1, size: c1000(l.size),
           color: /^#[0-9a-f]{6}$/i.test(String(l.color || "")) ? String(l.color) : "", ...(l.unsure ? { unsure: 1 } : {}) };
}

function cleanPage(x, n) {
  if (!x || typeof x !== "object") return null;
  if (x.kind === "text") {
    return { kind: "text", name: str(x.name, 200) || "file",
             text: (Array.isArray(x.text) ? x.text : []).slice(0, 20000).map((p) => p && typeof p === "object"
               ? { t: str(p.t, 20000), ...(p.para ? { para: 1 } : {}), ...(p.heading ? { heading: 1 } : {}) } : null).filter((p) => p && p.t) };
  }
  if (typeof x.jpg !== "string" || !x.jpg) return null;
  let bytes;
  try { bytes = fromBase64(x.jpg); } catch { return null; }
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null; // (a JPEG picture, nothing else)
  const w = Math.round(Number(x.w) || 0), h = Math.round(Number(x.h) || 0);
  if (!(w > 0 && w <= 20000 && h > 0 && h <= 20000)) return null;
  const page = String(n);
  return {
    n, w, h, kind: ["pdf", "scan", "photo"].includes(x.kind) ? x.kind : "pdf",
    img: new Blob([bytes], { type: "image/jpeg" }),
    lines: (Array.isArray(x.lines) ? x.lines : []).slice(0, MAX_LINES).map(cleanLine).filter(Boolean),
    // (the places renumbered to this page, as they are kept; the teacher's numbering is the same when nothing is off)
    fields: (Array.isArray(x.fields) ? x.fields : []).slice(0, 150)
      .map((f) => cleanField({ ...f, id: `${page}.${String((f && f.id) || "").split(".")[1] || ""}` }, page)).filter(Boolean),
  };
}

/** The parts that arrived (each as gunzipped JSON), checked and put together: pages as pagestore.js keeps them,
 *  numbered from 1, or null when they aren't a lesson's pages or have no page with a picture. */
export function unpackPages(parts) {
  const list = [];
  for (const p of parts || []) {
    if (!p || p.format !== PAGES_FORMAT || Number(p.v) > 1 || !Array.isArray(p.pages)) return null;
    list.push(...p.pages);
  }
  const out = [];
  let n = 0;
  for (const x of list.slice(0, MAX_PAGES)) {
    const pg = cleanPage(x, x && x.kind === "text" ? 0 : n + 1);
    if (!pg) continue;
    if (pg.img) n++;
    out.push(pg);
  }
  return n ? out : null;
}
