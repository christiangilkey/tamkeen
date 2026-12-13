// Back in the web app closes the game view instead of switching tabs or leaving the app (web/js/gameback.js; the
// owner, v0.92.0: "keeps kicking me from adventure mode and sending me to another tab").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeGameBack } from "../../web/js/gameback.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

/** A browser history: entries of { state, hash }; back() pops and fires popstate (as the browser does, later). */
function page() {
  const p = { entries: [{ state: null, hash: "#/games" }], at: 0, open: false, closes: 0, pops: [], laters: [] };
  p.history = {
    get state() { return p.entries[p.at].state; },
    pushState(state) { p.entries.length = p.at + 1; p.entries.push({ state, hash: p.entries[p.at].hash }); p.at++; },
    replaceState(state) { p.entries[p.at] = { ...p.entries[p.at], state }; },
    back() { if (p.at > 0) { p.at--; p.pops.push(true); } },
  };
  p.hash = () => p.entries[p.at].hash;
  p.gb = makeGameBack({ isOpen: () => p.open, closeTop: () => { p.closes++; p.onClose && p.onClose(); }, history: p.history, later: (fn) => p.laters.push(fn) });
  p.flush = () => { while (p.pops.length || p.laters.length) { if (p.pops.length) { p.pops.shift(); p.gb.onPop(); } else p.laters.shift()(); } };
  p.userBack = () => { if (p.at > 0) p.at--; p.gb.onPop(); p.flush(); };
  return p;
}

test("a game view open adds one entry of ours, on the same tab", () => {
  const p = page();
  p.open = true; p.gb.sync(); p.gb.sync();
  assert.equal(p.entries.length, 2);
  assert.equal(p.hash(), "#/games");
});

test("back while a battle asks 'Leave the run?': the battle stays, the tab stays, and the entry is back for the next back", () => {
  const p = page();
  p.open = true; p.gb.sync();
  p.userBack(); // the battle's X asks first: still open
  assert.equal(p.closes, 1);
  assert.equal(p.hash(), "#/games");
  assert.equal(p.at, 1, "our entry is on top again");
  p.onClose = () => { p.open = false; }; // the second back: the box asking closes... and say the run is left
  p.userBack();
  assert.equal(p.closes, 2);
  p.gb.sync(); p.flush();
  assert.equal(p.at, 0);
  assert.equal(p.hash(), "#/games", "never another tab");
});

test("back on a view that closes at once (fishing, a sheet): closed, nothing left over", () => {
  const p = page();
  p.open = true; p.gb.sync();
  p.onClose = () => { p.open = false; };
  p.userBack();
  p.gb.sync(); p.flush();
  assert.equal(p.at, 0);
  assert.equal(p.entries[0].state, null);
});

test("the game closed by its own X: our entry is taken off, so the next back goes where it did before", () => {
  const p = page();
  p.open = true; p.gb.sync();
  p.open = false; p.gb.sync(); p.flush();
  assert.equal(p.at, 0);
  assert.equal(p.closes, 0);
});

test("the next area opens straight after the last closed: one entry for it, none lost or doubled", () => {
  const p = page();
  p.open = true; p.gb.sync();
  p.open = false; p.gb.sync(); // our back is on its way...
  p.open = true; p.gb.sync(); // ...and the next area's battle is up before it arrives
  p.flush();
  assert.equal(p.at, 1);
  assert.equal(p.entries.length, 2);
  assert.equal(p.closes, 0, "our own back closed nothing");
});

test("an entry above ours (a review's) going back leaves the game alone", () => {
  const p = page();
  p.open = true; p.gb.sync();
  p.history.pushState({ tamkeenReview: true });
  p.userBack();
  assert.equal(p.closes, 0);
  assert.equal(p.at, 1);
});

test("no game open: back is untouched; a mark left from before a reload is cleared", () => {
  const p = page();
  p.userBack();
  assert.equal(p.closes, 0);
  const q = page();
  q.entries[0].state = { tamkeenGame: true };
  makeGameBack({ isOpen: () => false, closeTop: () => {}, history: q.history });
  assert.equal(q.entries[0].state, null);
});

test("the web app starts it with the phone back button's closeTopBox; game views are the battle, sheets and fishing", () => {
  const app = read("mobile/src/js/app.js");
  assert.match(app, /if \(isWeb\) startGameBack\(closeTopBox\);/);
  const gb = read("web/js/gameback.js");
  for (const c of [".live-wrap", ".battle-wrap", ".game-sheet-wrap"]) assert.ok(gb.includes(c), c);
  assert.match(read("web/js/game/fishing-ui.js"), /class="live-wrap fish-wrap"/);
});
