// Space jumps in a battle (prototype adv_jump; the owner, 2026-12-28: "have spacebar be jump on desktop"): jumpkey.js, and
// the Space key beside W A S D in the key hint (walkhint.js jumpHint).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jumpKeys } from "../../web/js/game/jumpkey.js";
import { LEARNED, WALK_HINT_S, jumpHint, jumpedWithSpace, walkHint, walkedWithKeys } from "../../web/js/game/walkhint.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
/** A small stand-in for the page: listeners by phase, and elements that know what they are. */
function page() {
  const at = () => { const l = []; return { l, addEventListener: (k, f, c) => l.push([k, f, !!c]), removeEventListener: (k, f, c) => { const i = l.findIndex((x) => x[0] === k && x[1] === f && x[2] === !!c); if (i >= 0) l.splice(i, 1); } }; };
  const win = at(), wrap = at(), s = { active: null, dock: false, aiming: false, dialog: false, jumps: 0 };
  const el = (kind, inside = "", tabbed = false) => ({ kind, closest: (q) => (kind && q.split(",").some((x) => x.trim() === kind) ? el2(kind) : inside && q.includes(inside) ? {} : null), matches: () => tabbed, blur() { if (s.active === this) s.active = null; } });
  const same = new Map(); const el2 = (k) => same.get(k);
  const make = (kind, inside, tabbed) => { const e = el(kind, inside, tabbed); same.set(kind, e); return e; };
  const stop = jumpKeys({ win, wrap, off: () => s.dock || s.dialog, busy: () => s.aiming, jump: () => { s.jumps++; }, active: () => s.active });
  return { s, win, wrap, make, stop,
    /** Space goes down; `between` is what the battle's own key does with it. */
    down(target = null, { repeat = false, between } = {}) {
      const e = { code: "Space", repeat, target, stopped: false, preventDefault() { this.stopped = true; } };
      for (const [k, f, c] of win.l) if (k === "keydown" && c) f(e);
      if (between) between();
      for (const [k, f, c] of win.l) if (k === "keydown" && !c) f(e);
      return e.stopped;
    },
    click(btn, detail = 1) { s.active = btn; for (const [k, f] of wrap.l) if (k === "click") f({ detail, target: btn }); } };
}

test("Space jumps after a move, Auto aim or Pause was clicked, and never presses it again", () => {
  for (const what of ["a move", "Auto aim", "Pause"]) {
    const p = page(), btn = p.make("button");
    p.click(btn);
    assert.equal(p.s.active, null, `${what} lets go of the focus`);
    if (what === "Pause") { p.s.dialog = true; assert.equal(p.down(), false); assert.equal(p.s.jumps, 0); p.s.dialog = false; } // (its box is up, then closed)
    assert.equal(p.down(), true, "the page doesn't scroll");
    assert.equal(p.s.jumps, 1, what);
  }
  const p = page(), btn = p.make("button");
  p.s.active = btn; // (focused by the mouse some other way)
  assert.equal(p.down(btn), true, "its own press is stopped");
  assert.equal(p.s.active, null);
  assert.equal(p.s.jumps, 1);
});

test("a button reached with Tab keeps Space; a text box types; a click by the keyboard keeps the focus", () => {
  const p = page(), tabbed = p.make("button", "", true);
  assert.equal(p.down(tabbed), false);
  p.click(tabbed, 0);
  assert.equal(p.s.active, tabbed);
  for (const kind of ["input", "textarea", "select", "[contenteditable]"]) assert.equal(p.down(p.make(kind)), false, kind);
  assert.equal(p.s.jumps, 0);
});

test("a card open, or one that closes with the press: no jump; still held, none; the next press jumps", () => {
  const p = page();
  p.s.dock = true;
  assert.equal(p.down(), false, "the card's own key");
  p.down(null, { between: () => { p.s.dock = false; } });
  assert.equal(p.s.jumps, 0);
  for (let i = 0; i < 20; i++) assert.equal(p.down(null, { repeat: true }), true, "and the page stays where it is");
  assert.equal(p.s.jumps, 0);
  p.down();
  assert.equal(p.s.jumps, 1);
});

test("aiming by hand it is the shot, and nothing more", () => {
  const p = page();
  p.s.aiming = true;
  p.down(null, { between: () => { p.s.aiming = false; } });
  assert.equal(p.s.jumps, 0);
  p.down();
  assert.equal(p.s.jumps, 1);
});

test("held down it jumps once; stopped, it hears nothing", () => {
  const p = page();
  p.down();
  for (let i = 0; i < 30; i++) p.down(null, { repeat: true });
  assert.equal(p.s.jumps, 1);
  p.stop();
  assert.equal(p.win.l.length + p.wrap.l.length, 0);
  // (kept down, it drifts with the Thistledown cloak: the engine hears of the key only when it is let go)
  const ui = read("web/js/game/adventure-ui.js");
  assert.match(ui, /const jumpKeyUp = \(e\) => \{ if \(e\.code === "Space"\) letGo\(\); \};/);
  assert.match(ui, /AB\.input\(a, \{ jump: true, jumpHold: true \}\);/);
});

const shelf = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
/** The seconds each half of the hint shows over 10, walking off after `walk` and jumping after `jump`. */
function shown(store, { walk = 99, jump = 99 } = {}) {
  const w = walkHint(store), j = jumpHint(store), n = [0, 0];
  for (let i = 0; i < 600; i++) {
    if (i === walk * 60) w.walked(true);
    if (i === jump * 60) j.walked(true);
    if (w.frame(1 / 60, true)) n[0]++;
    if (j.frame(1 / 60, true)) n[1]++;
  }
  return n.map((x) => Math.round(x / 60));
}

test("the key hint: W A S D and Space each count for themselves", () => {
  assert.deepEqual(shown(shelf()), [WALK_HINT_S, WALK_HINT_S], "both unknown");
  assert.deepEqual(shown(shelf(), { walk: 1 }), [1, WALK_HINT_S], "walking off leaves Space");
  assert.deepEqual(shown(shelf(), { jump: 1 }), [WALK_HINT_S, 1], "a jump takes Space alone");
  assert.deepEqual(shown(shelf({ tamkeenWalkKeys: LEARNED })), [0, WALK_HINT_S], "only Space unknown");
  assert.deepEqual(shown(shelf({ tamkeenWalkKeys: LEARNED, tamkeenJumpKeys: LEARNED })), [0, 0], "both known");
  const store = shelf();
  for (let i = 1; i <= LEARNED; i++) { const j = jumpHint(store); j.walked(false); j.walked(true); j.walked(true); assert.equal(jumpedWithSpace(store), i); }
  assert.equal(walkedWithKeys(store), 0);
});

test("the battle's drawing: Space only with a jump, one sentence for a screen reader, French keys kept", () => {
  const ui = read("web/js/game/livebattle-ui.js"), css = read("web/css/app.css");
  assert.match(ui, /if \(v\.adv && v\.adv\.jump\) spaceToo\(\);/);
  assert.match(ui, /<span class="lb-walkspace" aria-hidden="true" hidden>/);
  assert.match(ui, /if \(jumpTip\) walkEl\.setAttribute\("aria-label"/);
  assert.match(ui, /sayWalk\(\[\.\.\.\$\("\.lb-walkkeys"\)\.children\]\.map/, "the letters this keyboard prints stay");
  for (const m of css.matchAll(/[^{}]*lb-walk[^{}]*\{/g)) if (/walkspace|no-walk|no-jump/.test(m[0])) assert.match(m[0], /walkspace|\.two/);
  for (const s of ["Space", "Jump"]) assert.ok(read("tools/i18n/strings.json").includes(`"k": "${s}"`), `${s} is translated already`);
});
