// Every switch has a name of its own: two rows with one name are one switch in the running app, the last one, and a hidden
// new one then takes a released feature away from everybody (adv_collector_art, 2026-12-29).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("no two switches share a name", () => {
  const src = readFileSync(new URL("../../web/js/prototype.js", import.meta.url), "utf8"), ids = [...src.matchAll(/^ {2}([a-z0-9_]+): \{ name:/gm)].map((m) => m[1]);
  assert.ok(ids.length > 100);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});
