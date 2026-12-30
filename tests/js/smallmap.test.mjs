// The small map in a fight's corner never holds the fight up (Chris, 2026-12-30, in El Testigo's fight: "I got completely
// frozen, like unable to move or do any of my attacks for a while. Then eventually it started working again."). It lay over
// the stone to read, and each tap on it opened or shut the big map: a window, so the fight stood still, and a second longer.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/** As much of a page as bigmap.js uses. */
class El {
  constructor(tag = "div", cls = "") { Object.assign(this, { tag, className: cls, children: [], parent: null, hidden: false, style: {}, at: [0, 0, 0, 0], heard: [], width: 80, height: 50, attrs: {} });
    this.classList = { toggle: (c, on) => { const l = this.className.split(" ").filter((q) => q && q !== c); if (on) l.push(c); this.className = l.join(" "); } }; }
  append(...k) { for (const q of k) { q.parent = this; this.children.push(q); } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((q) => q !== this); this.parent = null; }
  setAttribute(k, v) { this.attrs[k] = v; } focus() {} getContext() { return new Proxy({}, { get: () => () => {}, set: () => true }); }
  addEventListener(kind, fn, cap = false) { this.heard.push([kind, fn, !!cap]); } removeEventListener(kind, fn, cap = false) { this.heard = this.heard.filter((q) => q[0] !== kind || q[1] !== fn || q[2] !== !!cap); }
  getBoundingClientRect() { const [l, t, w, h] = this.at; return this.hidden ? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } : { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }; }
  get offsetWidth() { return this.hidden ? 0 : this.at[2]; } get offsetHeight() { return this.hidden ? 0 : this.at[3]; } get clientWidth() { return this.at[2]; } get clientHeight() { return this.at[3]; }
  all() { return this.children.flatMap((q) => [q, ...q.all()]); } querySelector(s) { return this.all().find((q) => q.className.split(" ").includes(s.slice(1))) || null; }
  closest(s) { for (let e = this; e; e = e.parent) if (e.className.split(" ").includes(s.slice(1))) return e; return null; }
}
globalThis.localStorage ??= { getItem: () => null, setItem: () => {} };
globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {}; globalThis.location ??= { hash: "", search: "", pathname: "/", href: "http://x/", origin: "http://x" }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const parse = (html) => { const root = new El("root"); let at = root; for (const m of html.matchAll(/<(\/?)(\w+)([^>]*)>/g)) { if (m[1]) { at = at.parent; continue; } const e = new El(m[2], (/class="([^"]*)"/.exec(m[3]) || [])[1] || ""); e.hidden = / hidden/.test(m[3]); e.attrs.role = (/role="([^"]*)"/.exec(m[3]) || [])[1]; at.append(e); at = e; } return root.children[0]; };
const keptDoc = globalThis.document;
const any = new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? function* () {} : k === "then" ? undefined : any), apply: () => any, construct: () => any, set: () => true, has: () => true }); // (the app starts up as it is loaded: on a page of nothing)
const load = async () => { globalThis.document = any; globalThis.EventSource ??= class { addEventListener() {} close() {} }; globalThis.fetch = () => new Promise(() => {}); const m = await import("../../web/js/game/bigmap.js"); globalThis.document = { createElement: (t) => { const e = new El(t); Object.defineProperty(e, "innerHTML", { set(v) { const k = parse(v.trim()); this.children = [k]; k.parent = null; this.firstElementChild = k; } }); Object.defineProperty(e, "content", { get() { return this; } }); return e; }, addEventListener() {}, removeEventListener() {}, getElementById: () => new El(), createTextNode: () => new El(), querySelector: () => null, querySelectorAll: () => [], documentElement: new El(), body: new El(), head: new El() }; return m; };

const { mapTap, mapUnder } = await load();
const source = (f) => readFileSync(new URL(`../../web/${f}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
/** A fight's picture with the map in its corner; `tap(x, y)`: what the fight's own picture hears of a finger there. */
function scene() {
  const arena = new El("div", "lb-arena"), canvas = new El("canvas"), mini = new El("canvas", "lb-mini"); arena.at = canvas.at = [0, 0, 330, 260]; mini.at = [240, 8, 84, 52]; arena.append(canvas, mini);
  const map = mapTap({ arena, mini, picture: canvas }); let walked = 0;
  const tap = (x, y) => { const over = arena.querySelector(".lb-map-tap"), l = parseFloat(over.style.left), on = !over.hidden && x > l && y < parseFloat(over.style.top) + parseFloat(over.style.height);
    const e = { target: on ? over : canvas }; for (const [k, fn, cap] of [...arena.heard]) if (k === "pointerdown" && cap) fn(e); if (on) over.onclick(); else walked++; };
  return { arena, mini, map, tap, big: () => !!arena.querySelector(".lb-map"), walked: () => walked };
}

test("ten quick taps on its place in a fight: every one is the fight's, and no big map opens", () => {
  const s = scene(); for (let i = 0; i < 6; i++) s.map.frame(true, { fight: true });
  for (let i = 0; i < 10; i++) { s.tap(280, 30); s.map.frame(true, { fight: true }); assert.equal(s.big(), false); }
  assert.equal(s.walked(), 10);
});
test("outside a fight a tap opens it; it is no window, the next tap shuts it and walks on; a fight shuts it too", () => {
  const s = scene(); s.map.frame(true); s.tap(280, 30); assert.ok(s.big()); assert.equal(s.walked(), 0);
  const big = s.arena.querySelector(".lb-map"); assert.notEqual(big.attrs.role, "dialog"); assert.match(source("css/app.css"), /\.lb-map \{[^}]*pointer-events: none/);
  s.tap(100, 200); assert.equal(s.big(), false); assert.equal(s.walked(), 1);
  s.tap(280, 30); assert.ok(s.big()); s.map.frame(true, { fight: true }); assert.equal(s.big(), false);
});
test("no map at all in a boss's room; it gives way over the creature or a thing", () => {
  const s = scene(); s.map.frame(true); assert.equal(s.mini.hidden, false); s.map.frame(false); assert.equal(s.mini.hidden, true); assert.equal(s.map.box(), null);
  s.map.frame(true, { gives: true }); assert.match(s.mini.className, /gives/); s.tap(280, 30); assert.equal(s.big(), false); assert.equal(s.walked(), 1); s.map.frame(true); assert.doesNotMatch(s.mini.className, /gives/);
  const box = s.map.box(), view = { x: 100, y: 200, w: 220, h: 173 };
  assert.equal(mapUnder({ x: 100 + 187, y: 230 }, box, view), true); assert.equal(mapUnder({ x: 180, y: 230 }, box, view), false); assert.equal(mapUnder({ x: 287, y: 330 }, box, view), false);
  const ui = source("js/game/livebattle-ui.js"); assert.match(ui, /bigMap\.frame\(show, \{ fight: !!v\.adv && v\.adv\.engaged != null, gives: mapGives \}\)/); assert.match(ui, /f\.id === v\.adv\.guardian && !f\.leaving/);
});
test.after(() => { globalThis.document = keptDoc; });
