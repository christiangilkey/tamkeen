// The battle screens in carved stone and bronze (prototype battle_stone; the owner, 2026-12-28): where everything lies
// (stonelayout.js), whole pixels, and that nothing changes with the switch off.
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { ART, UNIT, CARD, FRIEZE, GAP, handStep, isWide, layoutOf, mirrored, partsOf, stepOf } from "../../web/js/game/stonelayout.js";
import { STONE } from "../../web/js/game/stonesheet.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const SCREENS = [[390, 844], [360, 640], [360, 800], [375, 667], [412, 915], [430, 932], [768, 1024], [844, 390], [667, 375], [1024, 768], [1280, 800], [1920, 1080]];
/** A rule's selectors, those inside :is() left whole. */
const selectors = (s) => { const out = [""]; let deep = 0; for (const c of s) { if (c === "(") deep++; if (c === ")") deep--; if (c === "," && !deep) out.push(""); else out[out.length - 1] += c; } return out; };
/** Every screen in every state a battle has. */
function* all() {
  for (const [w, h] of SCREENS) for (const o of [{ now: "fight" }, { now: "fight", jump: false }, { now: "fight", aim: false }, { now: "fight", boss: true }, { now: "card" }, { now: "choice", pause: false }, { now: "choice", turn: "foe" }, { now: "choice", hints: true }])
    yield { w, h, o, L: layoutOf(Math.floor(w / 3), Math.floor((h + 2) / 3), { wide: isWide(w, h), ...o }), name: `${w}x${h} ${JSON.stringify(o)}` };
}
const apart = (a, b) => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));

test("it waits for the owner behind its own switch, with the two it needs", () => {
  assert.equal(ON.battle_stone, true);
  assert.match(read("web/js/game/livebattle-ui.js"), /const STONE = SAME && feature\("papyrus_cards"\) && feature\("battle_stone"\);/);
});

test("off, nothing changes: every rule waits for .stone, and the stylesheet is in both pages and the phone's list", () => {
  const css = read("web/css/stone.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "");
  let seen = 0;
  for (const m of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const one of selectors(m[1])) { seen++; assert.match(one.trim(), /^(:root$|\.live-wrap\.stone\.stone\.stone|\.modal-back\.st-box\.st-box\.st-box)/, one.trim()); }
  assert.ok(seen > 90, String(seen));
  assert.match(css, /:root \{ (--st-[a-z]+: #[0-9a-f]+; )+\}/, "in :root only its own colours");
  for (const f of ["web/index.html", "mobile/src/index.html"]) assert.ok(read(f).indexOf("css/stone.css") > read(f).indexOf("css/gamelook.css"), f);
  assert.ok(read("mobile/scripts/build-www.mjs").includes('"css/stone.css"'));
  const ui = read("web/js/game/livebattle-ui.js");
  for (const m of ui.matchAll(/^.*\bstone\.(lay|tick|fill|aim|stop|step)\(.*$/gm)) assert.match(m[0], /STONE|if \(stone\)|stone \?|const st = stone/, m[0].trim().slice(0, 100));
});

test("the artist's numbers at 390 by 844", () => {
  const f = layoutOf(130, 282, { now: "fight" }), c = layoutOf(130, 282, { now: "card" }), p = layoutOf(130, 282, { now: "choice", pause: false });
  assert.deepEqual([f.last, f.jump, f.aim, f.frieze.y, f.hand.y, f.status], [173, { x: 2, y: 181, w: 107, h: 16 }, { x: 112, y: 181, w: 16, h: 16 }, 200, 217, { x: 2, y: 270, w: 126, h: 12 }]);
  assert.deepEqual([f.meBar, f.foeBar, f.pause, f.exit], [{ x: 2, y: 10, w: 41, h: 6 }, { x: 66, y: 10, w: 41, h: 6 }, { x: 49, y: 9, w: 11, h: 9 }, { x: 117, y: 7, w: 11, h: 9 }]);
  assert.deepEqual([c.last, c.card, c.prog, c.clock, c.undo.x, c.gear.x], [135, { x: 4, y: 166, w: 122, h: 112 }, { x: 2, y: 148, w: 46, h: 11 }, { x: 51, y: 148, w: 47, h: 11 }, 101, 116]);
  assert.deepEqual([p.last, p.turn, p.match, p.secs, p.frieze.y, p.slab], [130, { x: 2, y: 138, w: 44, h: 11 }, { x: 49, y: 138, w: 60, h: 11 }, { x: 112, y: 138, w: 16, h: 11 }, 152, { x: 2, y: 169, w: 126, h: 110 }]);
  assert.deepEqual(p.answers.map((r) => [r.x, r.y, r.w, r.h]), [[8, 222, 55, 22], [67, 222, 55, 22], [8, 248, 55, 22], [67, 248, 55, 22]]);
});

test("at least 8 px of quiet stone between any two parts, all of them on the screen", () => {
  for (const { L, name } of all()) {
    const parts = partsOf(L);
    for (const [i, [a, ra]] of parts.entries()) {
      for (const [b, rb] of parts.slice(i + 1)) if (a !== "me" || b !== "meBar") assert.ok(apart(ra, rb) >= GAP, `${name}: ${a} and ${b} are ${apart(ra, rb)} apart ${JSON.stringify([ra, rb])}`);
      assert.ok(ra.x >= 0 && ra.y >= 0 && ra.x + ra.w <= L.W && ra.y + ra.h <= L.H, `${name}: ${a} on the screen ${JSON.stringify(ra)}`);
      for (const n of [ra.x, ra.y, ra.w, ra.h]) assert.ok(Number.isInteger(n), `${name}: ${a} in whole pixels`);
    }
  }
  assert.ok(GAP * 3 >= 8);
});

test("one row while fighting, one row over a card, a finger's size, the picture never squeezed away", () => {
  for (const { L, o, w, h, name } of all()) {
    if (o.now === "fight") {
      const row = [L.jump, L.aim].filter(Boolean);
      assert.equal(new Set(row.map((r) => r.y)).size, 1, name);
      assert.ok(row.every((r) => r.h * 3 >= 44 && r.w * 3 >= 44), name);
      assert.ok(L.hand.y > row[0].y + row[0].h && L.status.y > L.hand.y, name);
    }
    if (o.now === "card") assert.equal(new Set([L.prog, L.clock, L.undo, L.gear].map((r) => r.y)).size, 1, name);
    if (o.now === "choice") assert.ok(L.answers.every((r) => r.h * 3 >= 44 && r.x >= L.slab.x + GAP && r.x + r.w <= L.slab.x + L.slab.w - GAP), name);
    assert.ok(L.pic.w * 3 >= 240 && L.pic.h * 3 >= (h < 700 ? 90 : 220), `${name}: ${L.pic.w * 3} x ${L.pic.h * 3} (${w})`);
  }
});

test("the vine whole or not at all", () => {
  let without = 0;
  for (const { L, name } of all()) { if (L.frieze) assert.equal(L.frieze.h, FRIEZE.h, name); else without++; }
  assert.ok(without);
});

test("on a computer the hand and the card use the room beside the picture", () => {
  const f = layoutOf(426, 267, { now: "fight", wide: true }), c = layoutOf(426, 267, { now: "card", wide: true });
  const step = handStep(ART, (f.hand.w - 3) * UNIT);
  assert.ok(step > CARD.w * ART, `the cards stand free: ${step}`);
  assert.ok(3 * step + CARD.w * ART <= f.hand.w * UNIT && CARD.h * ART <= f.hand.h * UNIT);
  assert.ok(c.card.w >= 130 && c.card.h >= 170, JSON.stringify(c.card));
});

test("right to left the whole wall is turned round, nothing lost", () => {
  for (const { L, name } of all()) {
    const M = mirrored(L), back = mirrored(M);
    assert.deepEqual(back, L, name);
    for (const [, r] of partsOf(M)) assert.ok(r.x >= 0 && r.x + r.w <= L.W, name);
    if (L.aim && !L.wide) assert.ok(M.aim.x < 10 && M.exit.x < 10, name);
  }
});

test("a game pixel is whole on every screen", () => {
  for (const d of [1, 1.25, 1.5, 1.75, 2, 2.625, 3, 3.5]) { const s = stepOf(d) * d; assert.ok(Math.abs(s - Math.round(s)) < 1e-9 && Math.abs(stepOf(d) - 3) < 0.35, `${d}: ${stepOf(d)}`); }
});

test("the pieces: one small sheet, nothing outside it, the vine and the stone of the size the layout takes", () => {
  const png = readFileSync(new URL("../../web/game-art/battle/ui/stone.png", import.meta.url));
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  assert.ok(png.length < 40000, `${png.length} bytes`);
  for (const [n, [x, y, pw, ph]] of Object.entries(STONE)) assert.ok(x + pw <= w && y + ph <= h, n);
  assert.equal(STONE.frieze_mid[3] * ART, FRIEZE.h * UNIT, "the vine is as high as its row"); assert.equal(STONE.frieze_mid[2], FRIEZE.w);
  const look = read("web/js/game/stonelook.js");
  for (const m of look.match(/const PIECES = \[([^\]]+)\]/)[1].matchAll(/"(\w+)"/g)) assert.ok(STONE[m[1]], m[1]);
  for (const m of read("web/css/stone.css").matchAll(/var\(--sp-([a-z-]+)\)/g)) assert.ok(look.includes(`"${m[1].replace(/-/g, "_")}"`), m[1]);
});

test("words on the stone at 7 to 1 or more", () => {
  const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const ink of ["#ffffff", "#c7dcd0", "#fbff86"]) for (const face of ["#3e3546", "#2e222f", "#374e4a"]) if (!(face === "#374e4a" && ink === "#c7dcd0")) assert.ok(ratio(ink, face) >= 7, `${ink} on ${face}: ${ratio(ink, face).toFixed(1)}`);
  assert.ok(ratio("#ffffff", "#165a4c") >= 7, "a right answer");
});

test("the pieces' own pixel has one place: at 2 px everything keeps its place and its gaps", async () => {
  const { inArt, ART, UNIT, stepOf } = await import("../../web/js/game/stonelayout.js");
  assert.equal(stepOf(1, ART), 2); assert.equal(UNIT, 3);
  for (const [w, h] of [[390, 844], [360, 640], [844, 390], [1280, 800]]) for (const now of ["fight", "card", "choice"]) {
    const L = layoutOf(Math.floor(w / 3), Math.floor((h + 2) / 3), { now, wide: isWide(w, h) });
    for (const k of [1, 1.5]) {
      const A = inArt(L, k), px = 3 / k;
      for (const [n, r] of partsOf(L)) {
        const a = A[n];
        if (!a || !L[n]) continue;
        assert.ok(["x", "y", "w", "h"].every((d) => Number.isInteger(a[d]) && Math.abs(a[d] * px - L[n][d] * 3) <= px), `${n} at ${px} px`);
        assert.ok(a.x >= 0 && a.x + a.w <= A.W && r, n);
      }
      if (A.hand && A.status) assert.ok((A.status.y - A.hand.y - A.hand.h) * px >= 8, "the gap is kept");
      if (A.jump && A.aim) assert.ok((A.aim.x - A.jump.x - A.jump.w) * px >= 8, "the gap is kept");
    }
  }
  for (const f of ["stonelook.js", "livebattle-ui.js"]) assert.doesNotMatch(read(`web/js/game/${f}`), /(?:ART|STONE_PX) = [0-9]/);
});

test("the ground is never drawn finer than a pixel of the screen, whatever its density", () => {
  const ui = read("web/js/game/livebattle-ui.js");
  assert.match(ui, /if \(STONE\) zoom = Math\.max\(zoom, Math\.round\(1\.4 \* dpr\)\);/);
  for (const d of [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.625, 2.75, 2.8125, 3, 3.5, 4]) assert.ok(Math.round(1.4 * d) / d >= 0.8 && (d < 1.5 || Math.round(1.4 * d) / d >= 1), String(d));
  assert.ok(ui.indexOf("if (stone) stone.lay();") < ui.indexOf("  fit();\n  v = viewNow();"), "the picture has its size first");
});

test("on a computer the height is used: larger answers, the carved panel over the hand, nothing off the screen", () => {
  for (const [w, h] of [[1280, 800], [1366, 768], [1440, 900], [1920, 1080]]) {
    const W = Math.floor(w / 3), H = Math.floor((h + 2) / 3), f = layoutOf(W, H, { now: "fight", wide: true }), c = layoutOf(W, H, { now: "choice", wide: true, pause: false });
    assert.equal(c.answers[0].h, 30, `${w}`);
    assert.ok(c.slab.y + c.slab.h <= H && f.status.y + f.status.h <= H - 3, `${w}`);
    for (const r of f.reliefs) assert.ok(r.y >= 0 && r.y + r.h <= H && (r.y + r.h + GAP <= f.jump.y || r.y >= f.status.y + f.status.h + GAP), `${w}`);
    if (H - (f.status.y + f.status.h - f.jump.y) >= 90) assert.ok(f.reliefs.length >= 1, `${w}`);
  }
});

test("the win's loose letters are their sign and a number", () => {
  const ui = read("web/js/game/adventure-ui.js"), i = ui.indexOf("st-facts");
  assert.ok(i > 0 && /aria-label", words/.test(ui.slice(i - 900, i)));
  for (const lang of ["ar", "de", "es", "fr"]) { const said = JSON.parse(read(`web/i18n/${lang}.json`)); const k = "{0} flashcards answered · {1} foes beaten · {2} loose letters left", x = (said.strings || said)[k]; if (x) assert.equal(x.split("·").length, 3, lang); }
});

test("a notice covers nothing that matters: on the vine while fighting, at the picture's foot only where there is room, else it waits", () => {
  const src = read("web/js/game/stonesay.js"), ui = read("web/js/game/livebattle-ui.js");
  const spotFor = new Function(`${/export const CLEAR = \d+;/.exec(src)[0].replace("export ", "")} return ${/spotFor = (\([\s\S]*?\));\n/.exec(src)[1]};`)();
  assert.equal(spotFor({ now: "fight", free: 0, high: 42 }), "vine");
  assert.equal(spotFor({ now: "card", free: 100, high: 44 }), "foot");
  assert.equal(spotFor({ now: "card", free: 50, high: 44 }), "");
  assert.equal(spotFor({ now: "card", free: 100, high: 44, wide: 120 }), "");
  assert.match(ui, /if \(!v \|\| !viewport\.h \|\| warned\(\)/, "none while anything warns");
  for (const f of ["adventure-ui", "battlecard"]) assert.match(read(`web/js/game/${f}.js`), /const speak = [^\n]*wrap\.stSay\(/, f);
  for (const { L, name } of all()) if (L.now === "fight") assert.ok(L.frieze && L.frieze.h * UNIT >= 2 * 14 * 1.2 + 6, name);
});

test("the finer cards: one and a half times the older ones in every size, so nothing on the screen moves", async () => {
  const { FINE } = await import("../../web/js/game/stonesheet.js"), { SHEET } = await import("../../web/js/game/cardsheet.js"), { FINE_BY } = await import("../../web/js/game/cardart.js");
  let n = 0;
  for (const [name, [, , w, h]] of Object.entries(FINE)) if (SHEET[name] && /^(foe_|joined_|small_back|card_b)/.test(name)) { n++; const [, , a, b] = SHEET[name]; assert.ok(Math.abs(w - a * FINE_BY) <= 0.5 && h === b * FINE_BY, `${name} ${w}x${h} for ${a}x${b}`); }
  assert.ok(n >= 30, String(n));
});

test("paused: one sentence, the rest behind How to play; a group raid's names are half as tall while nobody is hit", () => {
  const ui = read("web/js/game/livebattle-ui.js"), css = read("web/css/stone.css");
  assert.match(ui, /STONE && !help \? t\("Walk with/); assert.match(ui, /p\.textContent = brief/);
  assert.match(ui, /classList\.toggle\("calm", performance\.now\(\) - teamHit > 4000\)/);
  const tall = Number(/\.st-mate \{[^}]*height: calc\((\d+) \*/.exec(css)[1]), calm = Number(/\.calm \.st-mate \{[^}]*height: calc\((\d+) \*/.exec(css)[1]);
  assert.equal(calm * 2, tall);
});

test("a new card is measured only once the stone screen is laid out for it (seen in a film: it came in huge, from below)", () => {
  const show = read("web/js/game/papyruscard.js"), at = show.indexOf("stLay?.()");
  assert.ok(at > show.indexOf("    in(card, el = null) {") && at < show.indexOf("morph.start(dock, card"));
  assert.match(read("web/js/game/livebattle-ui.js"), /if \(stone\) el\.stLay = stone\.again;/);
});

test("a card that turns takes its buttons out of sight first; the growing card shows no sword beside words", () => {
  const rv = read("web/js/pages/review.js"), away = rv.indexOf("await play(actions, [{ opacity: 1 }, { opacity: 0 }]"), turn = rv.indexOf('rotateY(0deg)" }, { transform: "rotateY(90deg)');
  assert.ok(away > 0 && away < turn);
  assert.match(read("web/js/game/cardmorph-ui.js"), /\[!card\.closest\("\.says"\) && art\.sign/);
});

test("a tight hand ends its words before the next card; the end card lies over the hand", () => {
  const css = read("web/css/stone.css");
  assert.match(css, /st-tight \.lh-card \.lb-sub \{[^}]*right: calc\(53 \* var\(--art\) - var\(--st-fan\)\)/);
  const end = Number(/\.lb-end:not\(\[hidden\]\) \{ z-index: (\d+)/.exec(css)[1]);
  assert.ok(end > Math.max(...[...read("web/css/app.css").matchAll(/\.lb-moves[^{}]*\{[^}]*z-index: (\d+)/g)].map((m) => Number(m[1]))));
});

test("Jump lets go of its old right edge: right to left, `left` would lose to it", () => {
  assert.match(read("web/css/stone.css"), /\.adv-jump\.bar \{ position: absolute; right: auto; left: var\(--jump-x\)/);
});

test("a face for each Muffle stands between Jump and Auto aim and covers nothing (Chris, 2026-12-30)", () => {
  for (const [W, H, wide] of [[120, 227, false], [130, 282, false], [426, 267, true]]) for (const crew of [1, 2]) {
    const L = layoutOf(W, H, { now: "fight", wide, crew }), end = (b) => b.x + b.w;
    assert.ok(end(L.jump) < L.crew.x && end(L.crew) < L.aim.x && L.crew.w === crew * 14 + (crew - 1) * 2, `${W} ${crew}`); assert.ok(L.jump.w >= 58, `${W}: Jump ${L.jump.w}`);
  }
});
