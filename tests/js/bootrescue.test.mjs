// The page's own first script (webapp/build-web.mjs BOOT_RESCUE): a start that can't go on is noticed and helped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../../webapp/build-web.mjs", import.meta.url), "utf8");
const RESCUE = src.match(/const BOOT_RESCUE = `([\s\S]*?)`;/)[1];

/** A page with the script run in it: its timers and events by hand. */
function page({ tried = false } = {}) {
  const p = { reloads: 0, dropped: 0, booting: true, on: {}, timers: [], kept: tried ? { "tk-boot-rescue": "1" } : {} };
  const mark = { appendChild() { p.button = true; } };
  const wait = () => new Promise((r) => setImmediate(r));
  vm.runInNewContext(RESCUE, {
    navigator: { serviceWorker: { addEventListener: (n, f) => { p.on[n] = f; }, getRegistrations: async () => [{ unregister: async () => { p.dropped++; } }] } },
    document: { getElementById: () => ({ querySelector: () => (p.booting ? mark : null) }), body: mark, createElement: () => ({ appendChild() {} }) },
    sessionStorage: { getItem: (k) => p.kept[k] ?? null, setItem: (k, v) => { p.kept[k] = v; }, removeItem: (k) => { delete p.kept[k]; } },
    addEventListener: (n, f) => { p.on[n] = f; }, setTimeout: (f, ms) => { p.timers.push([ms, f]); },
    location: { reload: () => { p.reloads++; } }, window: {}, Promise, String,
  });
  p.after = async (ms) => { for (const [at, f] of [...p.timers]) if (at === ms) f(); await wait(); await wait(); };
  return p;
}
const MIXED = { message: "Uncaught SyntaxError: The requested module './a.js' does not provide an export named 'b'" };

test("old and new code mixed: the page loads again once the new worker is in charge, once", async () => {
  const p = page();
  p.on.error(MIXED);
  assert.equal(p.reloads, 0, "not before the new worker");
  p.on.controllerchange();
  assert.equal(p.reloads, 1);
  await p.after(8000); await p.after(20000);
  assert.equal(p.reloads, 1); assert.equal(p.dropped, 0);
});
test("...also when the new worker was there first; Safari's words count too", () => {
  const p = page();
  p.on.controllerchange();
  assert.equal(p.reloads, 0, "a new worker alone never reloads");
  p.on.error({ message: "SyntaxError: Importing binding name 'b' is not found." });
  assert.equal(p.reloads, 1);
});
test("no new worker within 8 s: it is taken off and the page loads again", async () => {
  const p = page();
  p.on.error(MIXED); await p.after(8000);
  assert.equal(p.dropped, 1); assert.equal(p.reloads, 1);
});
test("never round and round: a second time it waits, and offers the button", async () => {
  const p = page({ tried: true });
  p.on.error(MIXED); p.on.controllerchange();
  assert.equal(p.reloads, 0);
  await p.after(20000);
  assert.equal(p.reloads, 0); assert.equal(p.button, true);
});
test("an app that runs is left alone, whatever happens in it", async () => {
  const p = page(); p.booting = false;
  p.on.error(MIXED); p.on.controllerchange(); await p.after(20000);
  assert.equal(p.reloads, 0); assert.equal(p.dropped, 0);
});
test("other errors wait for the 20 s as before", async () => {
  const p = page();
  p.on.error({ message: "Uncaught TypeError: x is null" }); p.on.controllerchange();
  assert.equal(p.reloads, 0);
  await p.after(20000);
  assert.equal(p.reloads, 1);
});
