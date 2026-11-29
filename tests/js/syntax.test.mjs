// Every script under web/js parses. (Main was broken from 8863e0593 on: a commit made from a private index put a line
// of habitat.js in the middle of an expression, so the habitat didn't load at all, and no test noticed because none
// imports habitat.js.) One child process parses them all as ES modules, nothing run; a file that isn't a module (a
// worker, a classic script) passes if it parses as a plain script.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../web/js/", import.meta.url));
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith(".js")) files.push(relative(ROOT, p));
  }
})(ROOT);

const CHECK = `
const vm = require("node:vm"), fs = require("node:fs");
const bad = [];
for (const f of JSON.parse(fs.readFileSync(0, "utf8"))) {
  const src = fs.readFileSync(f, "utf8");
  try { new vm.SourceTextModule(src, { identifier: f }); continue; } catch (e) {
    try { new vm.Script(src, { filename: f }); continue; } catch { bad.push(f + ": " + (e && e.message)); }
  }
}
process.stdout.write(JSON.stringify(bad));
`;

test("every script under web/js parses (a broken file stops the whole page from loading)", () => {
  assert.ok(files.length > 100, `found ${files.length} scripts`);
  assert.ok(files.some((f) => f.replace(/\\/g, "/") === "game/habitat.js"));
  const out = execFileSync(process.execPath, ["--experimental-vm-modules", "--no-warnings", "-e", CHECK], {
    cwd: ROOT, input: JSON.stringify(files), encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
  });
  assert.deepEqual(JSON.parse(out), [], "these don't parse");
});
