// The Mnemonic maker makes nothing until the learner asks (the owner, 2026-12-02: "The mnemonic button shouldn't
// start generating when you press the blue button with the light bulb. It should start when the user selects the
// part they want and then presses the generate button below it"). Its tile (components/wordtools.js, on the back
// of a review card, in game rounds and in the Vocab list; the phone and web app share it) only opens the panel with
// the word and its part picker. The one thing that presses the maker's own button for the learner is the controller's
// left-stick press (pages/review.js), and only once the panel is already open: its first press opens the tile.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");
function jsFiles(dir) {
  const out = [];
  for (const name of readdirSync(join(root, dir))) {
    const p = join(dir, name);
    if (statSync(join(root, p)).isDirectory()) out.push(...jsFiles(p));
    else if (name.endsWith(".js")) out.push(p.replace(/\\/g, "/"));
  }
  return out;
}

test("opening the Mnemonic tool only shows the maker: no click on its button", () => {
  const tools = read("web/js/components/wordtools.js");
  const body = tools.match(/function mnemonicTool\(\) \{([\s\S]*?)\n  \}/);
  assert.ok(body, "mnemonicTool is in wordtools.js");
  assert.match(body[1], /mnemonicMaker\(box, v,/);
  assert.doesNotMatch(body[1], /\.click\(\)|rv-mnemo-go/, "the tile must not press the maker's button");
});

test("the maker's button is pressed by code only from the controller, once the panel is open", () => {
  const files = [...jsFiles("web/js"), ...jsFiles("mobile/src/js")];
  const pressers = files.filter((f) => /rv-mnemo-go/.test(read(f)) && f !== "web/js/review/cardtools.js");
  assert.deepEqual(pressers, ["web/js/pages/review.js"]);
  const review = read("web/js/pages/review.js");
  // (no button yet: open the tile and stop there)
  assert.match(review, /if \(!b\) \{ tools\.open\("mnemonic"\); return; \}/);
});

test("the maker makes keywords only when its own button is pressed", () => {
  const cards = read("web/js/review/cardtools.js");
  const maker = cards.slice(cards.indexOf("export function mnemonicMaker("));
  // Making them (makeMnemonics for the AI, freeMnemonics for the free maker) happens inside go.onclick only.
  const press = maker.indexOf("go.onclick = async () => {");
  assert.ok(press > 0);
  for (const call of ["makeMnemonics(", "freeMnemonics("]) {
    const at = maker.indexOf(call);
    assert.ok(at > press, `${call} is only reached from the button`);
  }
});
