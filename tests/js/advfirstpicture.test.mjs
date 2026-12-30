// An Adventure area's first pictures are drawn with its real screen code (adventure-ui.js makeHud and paint), on a page made of
// nothing: a name used before it is set, or hidden behind another, stops every picture of the area, and no other test sees it
// (2026-12-30: "Cannot access 'held' before initialization", the loading screen stayed up for good).
import test from "node:test";
import assert from "node:assert/strict";

/** A page element that takes everything and answers with more of itself. */
function thing() {
  const kept = new Map(), f = function () {};
  const self = new Proxy(f, {
    get: (_, k) => {
      if (k === Symbol.toPrimitive) return (hint) => (hint === "number" ? 0 : "");
      if (k === Symbol.iterator) return function* () {};
      if (kept.has(k)) return kept.get(k);
      if (k === "length" || k === "offsetWidth" || k === "offsetHeight" || k === "childElementCount") return 0;
      if (k === "getBoundingClientRect") return () => ({ left: 0, top: 0, right: 360, bottom: 300, width: 360, height: 300, x: 0, y: 0 });
      if (k === "textContent" || k === "innerHTML" || k === "className" || k === "title" || k === "id" || k === "value") return "";
      if (k === "querySelectorAll" || k === "getElementsByClassName") return () => [];
      if (k === "contains" || k === "hasAttribute" || k === "matches") return () => false;
      if (k === "getAttribute") return () => null;
      if (k === "then") return undefined;
      if (k === "isConnected") return true;
      if (k === "hidden") return false;
      const v = thing(); kept.set(k, v); return v;
    },
    set: (_, k, v) => { kept.set(k, v); return true; }, has: () => true, apply: () => thing(), construct: () => thing(), deleteProperty: (_, k) => { kept.delete(k); return true; },
  });
  return self;
}
const none = () => {}, page = thing();
class Watcher { observe() {} disconnect() {} unobserve() {} takeRecords() { return []; } }
const put = (o) => { for (const [k, v] of Object.entries(o)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); };
put({ window: globalThis, document: page, addEventListener: none, removeEventListener: none, dispatchEvent: none, innerWidth: 360, innerHeight: 680, devicePixelRatio: 2, location: new URL("http://localhost/app/"), history: { state: null, replaceState: none, pushState: none },
  localStorage: { getItem: () => null, setItem: none, removeItem: none, key: () => null, length: 0 }, sessionStorage: { getItem: () => null, setItem: none, removeItem: none },
  matchMedia: () => ({ matches: false, addEventListener: none, addListener: none, removeEventListener: none }), getComputedStyle: () => thing(), requestAnimationFrame: () => 0, cancelAnimationFrame: none, Image: class { decode() { return Promise.resolve(); } },
  MutationObserver: Watcher, ResizeObserver: Watcher, IntersectionObserver: Watcher, HTMLElement: class {}, Element: class {}, Node: class {}, CustomEvent: class { constructor(type) { this.type = type; } }, fetch: () => new Promise(none), Audio: class {}, EventSource: class { addEventListener() {} close() {} }, CSS: { supports: () => false, escape: String } });
page.fonts = { ready: new Promise(none), load: () => new Promise(none), addEventListener: none, check: () => true };
Object.defineProperty(globalThis, "navigator", { value: { userAgent: "", language: "en", languages: ["en"], getGamepads: () => [], serviceWorker: undefined, onLine: true }, configurable: true });

test("an area's first pictures come, with the new parts on", async () => {
  const U = await import("../../web/js/game/adventure-ui.js"), A = await import("../../web/js/game/adventure.js"), B = await import("../../web/js/game/battle.js"), { rng } = await import("../../web/js/game/genome.js");
  for (const area of ["shore", "wells", "willow"]) {
    const run = A.newRun({ first: area, level: 1 }), net = U.adventureNet({ team: B.fighters(null, B.wildTeam(rng(6), 3)), cards: 40, v2: true, level: 1, area, seed: 6, run });
    const b = net.start({}); await new Promise((r) => setTimeout(r, 30)); // (its lines and buttons are made once the screen stands)
    for (let k = 0; k < 6; k++) { assert.ok(net.view().adv, area); net.engine.step(b, 1 / 30); }
  }
});
