// A large file of data read a little at a time (mobile/src/js/slowjson.js) is exactly what JSON.parse makes of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { parseInTurns } from "../../mobile/src/js/slowjson.js";

const opts = { piece: 40, step: 0, rest: () => Promise.resolve() };
test("the same as JSON.parse, whatever is in it", async () => {
  const odd = { a: 1, "b\"[{,": ["x\\", "\\\"", "]}", "", null, true, -1.5e-7, "كتاب", "\n\t\u2028"], deep: { list: Array.from({ length: 60 }, (_, i) => ({ i, s: `"${i}\\`, l: [[], {}, [i, [i]]] })) },
    10: "ten", 2: "two", long: "y, ]".repeat(60), none: {}, nil: [], map: Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`k${i}`, i % 3 ? i : { v: [i] }])) };
  for (const v of [odd, [odd, odd, 3], "z".repeat(300), Array(200).fill(0)]) for (const s of [JSON.stringify(v), JSON.stringify(v, null, 2), ` \n${JSON.stringify(v)}\n `]) {
    const got = await parseInTurns(s, opts); assert.deepEqual(got, JSON.parse(s)); assert.equal(JSON.stringify(got), JSON.stringify(JSON.parse(s)), "the order of the keys too");
  }
  const p = await parseInTurns(`{"__proto__":{"x":1},"y":"${"q".repeat(200)}"}`, opts); assert.equal(Object.getPrototypeOf(p), Object.prototype); assert.ok(Object.hasOwn(p, "__proto__"));
});
test("what is not JSON is refused as ever", async () => {
  const s = JSON.stringify(Array.from({ length: 50 }, (_, i) => ({ i })));
  for (const b of [s.slice(0, -1), s.slice(0, -9), s.replace(",", ""), s.replace(",", ",,"), `${s} x`, s.replace("]", "}"), s.slice(1)]) await assert.rejects(parseInTurns(b, opts), SyntaxError, b.slice(0, 30));
});
test("a real dictionary: the same, and never long at a stretch", async (t) => {
  const f = new URL("../../docs/lexicon/ar-msa.json.gz", import.meta.url); if (!existsSync(f)) return t.skip("no dictionary here");
  const s = gunzipSync(readFileSync(f)).toString("utf8"); let rests = 0; const got = await parseInTurns(s, { rest: () => { rests++; return Promise.resolve(); } });
  assert.ok(rests > 5); assert.deepEqual(got, JSON.parse(s));
});
