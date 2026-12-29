// Blank Page lying down, the camera (advboss-page.js leanTo): his head and all three folds stay in the picture beside the
// player on the narrowest phones; the fold with the warning comes before his head, the player before everything.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PAGE, leanTo } from "../../web/js/game/advboss-page.js";
import { lineOf } from "../../web/js/game/bossplace-ui.js";

const PHONES = [{ w: 288, h: 230 }, { w: 328, h: 247 }, { w: 358, h: 357 }], f0 = { x: 500, y: 400, show: { page: "lies", t: 0 } };
const follow = (me, z) => ({ x: me.x - z.w / 2, y: me.y - 24 - z.h / 2 });
const inside = (win, z, x0, x1, y0, y1) => win.x <= x0 && win.x + z.w >= x1 && win.y <= y0 && win.y + z.h >= y1;
const seesMe = (win, z, me) => inside(win, z, me.x - 20, me.x + 20, me.y - 40, me.y + 10);

test("standing anywhere on him, his head, his rod and all three folds are in the picture, and so is the player", () => {
  for (const z of PHONES) for (let x = -78; x <= 62; x += 5) for (let y = -44; y <= 44; y += 4) {
    const me = { x: f0.x + x, y: f0.y + y }, w = leanTo(f0, me, follow(me, z), z);
    assert.ok(inside(w, z, f0.x - 150, f0.x + 82, f0.y - 55, f0.y + 58), `${z.w}: ${x},${y}`); assert.ok(seesMe(w, z, me));
  }
});
test("the player is never off the screen, wherever; the fold with the warning comes before his head", () => {
  let far = 0;
  for (const z of PHONES) for (const lane of [null, 0, 1, 2]) for (let x = -400; x <= 400; x += 20) for (let y = -300; y <= 300; y += 20) {
    const f = { ...f0, show: { ...f0.show, half: lane == null ? null : { lane } }, act: lane == null ? null : { move: "page_half", t: 0.5 } }, me = { x: f.x + x, y: f.y + y }, w = leanTo(f, me, follow(me, z), z);
    assert.ok(seesMe(w, z, me), `${x},${y}`); if (lane == null) continue; const l = PAGE.lanes[lane];
    const x0 = f.x + l.x, x1 = x0 + l.w, y0 = f.y + l.y - 13, y1 = f.y + l.y + 13, fits = Math.max(x1 + 8, me.x + 30) - Math.min(x0 - 8, me.x - 30) <= z.w && Math.max(y1 + 8, me.y + 26) - Math.min(y0 - 32, me.y - 46) <= z.h;
    if (fits) { far++; assert.ok(inside(w, z, x0, x1, y0, y1), `lane ${lane} from ${x},${y}`); }
  }
  assert.ok(far > 500);
});
test("it moves little by little: no jump as one walks, and gently as he goes down; else the camera is as it was", () => {
  const z = PHONES[1]; let last = null;
  for (let x = -400; x <= 400; x++) { const me = { x: f0.x + x, y: f0.y + 60 }, w = leanTo(f0, me, follow(me, z), z); if (last) assert.ok(Math.abs(w.x - last.x) < 6 && Math.abs(w.y - last.y) < 6, `${x}`); last = w; }
  const me = { x: f0.x + 90, y: f0.y + 20 }, win = follow(me, z), at = (show, o = {}) => leanTo({ ...f0, show, ...o }, me, win, z);
  assert.deepEqual(at({ page: "falls", t: 0 }), win); const half = at({ page: "falls", t: 0.5 }), all = at({ page: "lies" }); assert.ok(half.x < win.x && half.x > all.x);
  for (const same of [at({ page: "stands" }), at(null), at({ page: "lies" }, { leaving: true })]) assert.equal(same, win);
});
test("the line about the rubbed-out room goes to the picture's foot, away from the word being written", () => {
  const l = lineOf({ place: { row: { way: {} } } }, { kind: "place-rub" }); assert.equal(l.foot, true);
  assert.match(fs.readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8"), /l\.foot && !dock/);
});
