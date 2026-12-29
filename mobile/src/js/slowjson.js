/**
 * JSON.parse a little at a time. Reading one of Arabic's dictionaries in one go (warmed up some seconds after the start:
 * web/js/lexicon/seen.js) stood the owner's phone still for 0.84 s (its lag log, 2026-12-29). Here a large object or list is
 * read a piece at a time (PIECE letters), at most STEP_MS in a row (HUGE_MS for the few
 * of 20 MB and more, which somebody waits for), and the page goes on in between. The result is
 * exactly JSON.parse's.
 */
const PIECE = 24000, STEP_MS = 8, HUGE = 2e7, HUGE_MS = 24, WS = new Set([32, 9, 10, 13]);
const pause = () => new Promise((ok) => setTimeout(ok, 0));

export async function parseInTurns(text, { piece = PIECE, step = text.length > HUGE ? HUGE_MS : STEP_MS, rest = pause, clock = () => performance.now() } = {}) {
  if (text.length <= piece * 2) return JSON.parse(text);
  let from = clock();
  const turn = async () => { if (clock() - from >= step) { await rest(); from = clock(); } };
  const skip = (i) => { while (WS.has(text.charCodeAt(i))) i++; return i; };
  const bad = () => new SyntaxError("not JSON");
  /** Just past the text in quotes that begins at i. */
  const quoted = (i) => {
    for (let k = i + 1; ;) {
      const q = text.indexOf('"', k); if (q < 0) throw bad();
      let n = 0; while (text.charCodeAt(q - 1 - n) === 92) n++;
      if (n % 2 === 0) return q + 1;
      k = q + 1;
    }
  };
  /** Just past the value that begins at i. */
  const past = async (i) => {
    const c = text.charCodeAt(i);
    if (c === 34) return quoted(i);
    if (c !== 123 && c !== 91) { while (i < text.length && !WS.has(text.charCodeAt(i)) && text[i] !== "," && text[i] !== "}" && text[i] !== "]") i++; return i; }
    for (let deep = 0, n = 0; i < text.length;) {
      const d = text.charCodeAt(i);
      if (d === 34) { i = quoted(i); } else { if (d === 123 || d === 91) deep++; else if (d === 125 || d === 93) deep--; i++; if (!deep) return i; }
      if (++n % 4000 === 0) await turn();
    }
    throw bad();
  };
  const put = (o, key, v) => { if (key === "__proto__") Object.defineProperty(o, key, { value: v, writable: true, enumerable: true, configurable: true }); else o[key] = v; };
  /** The object or list at i: [it, just past it]. Its small entries are read together; a large one, and at the top (`high`) every
   * list or object in it, by itself, an entry at a time: so nearly all of the text is looked through only once. */
  const read = async (i, high) => {
    const list = text[i] === "[", out = list ? [] : {}, close = list ? "]" : "}"; let a = -1, b = -1;
    const flush = async () => { // (the entries from a to b)
      if (a < 0) return; const got = JSON.parse(list ? `[${text.slice(a, b)}]` : `{${text.slice(a, b)}}`); a = -1;
      if (list) for (const v of got) out.push(v); else for (const k of Object.keys(got)) put(out, k, got[k]);
      await turn();
    };
    i = skip(i + 1);
    if (text[i] === close) return [out, i + 1];
    for (;;) {
      const at = i; let k = i;
      if (!list) { if (text[i] !== '"') throw bad(); k = quoted(i); i = skip(k); if (text[i] !== ":") throw bad(); i = skip(i + 1); }
      const v0 = i, holds = text[i] === "{" || text[i] === "["; let v1 = holds && high ? -1 : await past(i); if (v1 === v0) throw bad();
      if (holds && (v1 < 0 || v1 - v0 > piece)) {
        await flush();
        const [v, end] = await read(v0, false); v1 = end; if (list) out.push(v); else put(out, JSON.parse(text.slice(at, k)), v);
      } else { if (a < 0) a = at; b = v1; if (b - a >= piece) await flush(); }
      i = skip(v1);
      if (text[i] === close) { await flush(); return [out, i + 1]; }
      if (text[i] !== ",") throw bad();
      i = skip(i + 1);
    }
  };
  const start = skip(0);
  if (text[start] !== "{" && text[start] !== "[") return JSON.parse(text);
  const [all, end] = await read(start, true);
  if (skip(end) < text.length) throw bad();
  return all;
}
