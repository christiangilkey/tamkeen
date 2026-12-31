// The Marid, the Ifrit and the Si'lat in a raid, in their new pictures (prototype raid_boss_art): the same strips as in
// Adventure (bossstrips.js; the Marid's: advboss-marid-draw.js), in the colours of the raid's version. Only pictures: where, when and
// how hard they strike is raid.js's and crowdbattle.js's.
//
// COLOURS. The artist drew each boss once. A raid never shows the plain one (the owner, 2026-12-19: "I never want to see like
// a normal boss"), so here each colour of a strip becomes another of the 68, shade for shade, as the older pictures of
// each version did (raidvariants.js LOOKS). Outlines, skin and wood that a version leaves alone stay.
import { SCENES, sceneFrame } from "./bossart.js";
import { CELL, maridPose, wearOf } from "./advboss-marid-draw.js";
import { STRIPS, cellAt, lasts, pose } from "./bossstrips.js";
import { dyedOf, stripPlayer } from "./stripart.js";
import { RAID_TIME_S } from "./raid.js";

const R = Math.round;
export const DYES = {
  "ifrit/blueflame": { fb6b1d: "4d65b4", f79617: "4d9be6", f9c22b: "8fd3ff", fbff86: "8fd3ff", fbb954: "8fd3ff", b33831: "484a77", e83b3b: "4d65b4", ea4f36: "4d65b4", f57d4a: "4d9be6", "9e4539": "484a77", "6e2727": "323353", cd683d: "484a77" },
  "ifrit/ghostflame": { fb6b1d: "239063", f79617: "1ebc73", f9c22b: "91db69", fbff86: "cddf6c", fbb954: "91db69", b33831: "165a4c", e83b3b: "239063", ea4f36: "239063", f57d4a: "1ebc73", "9e4539": "165a4c", "6e2727": "165a4c", cd683d: "239063" },
  "ifrit/whitehot": { fb6b1d: "f9c22b", f79617: "fbff86", f9c22b: "ffffff", fbff86: "ffffff", fbb954: "fbff86", b33831: "cd683d", e83b3b: "fbb954", ea4f36: "fbb954", f57d4a: "fbff86", "9e4539": "cd683d", "6e2727": "9e4539", cd683d: "fbb954" },
  "silat/autumn": { "239063": "cd683d", "165a4c": "9e4539", a2a947: "f79617", "676633": "6e2727", "1ebc73": "e6904e", "91db69": "fbb954", a884f3: "fbff86" },
  "silat/moonlit": { "239063": "484a77", "165a4c": "323353", a2a947: "9babb2", "676633": "625565", "1ebc73": "4d65b4", "91db69": "c7dcd0", ab947a: "9babb2", "4c3e24": "3e3546", a884f3: "8fd3ff" },
  "silat/rosethorn": { "239063": "a24b6f", "165a4c": "753c54", a2a947: "ed8099", "676633": "831c5d", "1ebc73": "cf657f", "91db69": "fdcbb0" },
  "marid/thunderhead": { "323353": "3e3546", "484a77": "625565", "4d65b4": "7f708a", "4d9be6": "9babb2", "8fd3ff": "c7dcd0", "0b5e65": "cd683d", "0b8a8f": "f79617", "0eaf9b": "f9c22b", "30e1b9": "fbff86" },
  "marid/seaglass": { "323353": "0b5e65", "484a77": "0b8a8f", "4d65b4": "0eaf9b", "4d9be6": "30e1b9", "8fd3ff": "8ff8e2", "0b5e65": "484a77", "0b8a8f": "4d65b4", "0eaf9b": "4d9be6", "30e1b9": "8fd3ff" },
  "marid/nightbottle": { "323353": "45293f", "484a77": "6b3e75", "4d65b4": "905ea9", "4d9be6": "a884f3", "8fd3ff": "eaaded" },
};
const THROWS = { crackle: "marid_call", bottled_storm: "marid_call", stopper_slam: "marid_call" }; // (the rest of the Marid's: his bolt)
export const drawsRaid = (boss) => boss === "marid" || boss === "ifrit" || boss === "silat";
/** A version's own picture for the lists: a square of its standing (`down`: beaten) picture, once it is in. */
export const RAID_STAND = {
  ifrit: { file: `${STRIPS.ifrit.dir}idle.png`, w: 128, h: 128, down: [`${STRIPS.ifrit.dir}faint.png`, 6] },
  silat: { file: `${STRIPS.silat.dir}idle.png`, w: 128, h: 128, down: [`${STRIPS.silat.dir}faint.png`, 7] },
  marid: { file: "boss/marid_lamp/idle.png", w: 142, h: 127, down: ["boss/marid_lamp/rise.png", 1] },
};
export function standOf(img, boss, version, i = 0) {
  const A = RAID_STAND[boss], key = `${boss}/${version}`, src = DYES[key] ? dyedOf(img, key, DYES[key]) : img, c = document.createElement("canvas"); c.width = c.height = 128;
  c.getContext("2d").drawImage(src, i * A.w, 0, A.w, A.h, boss === "marid" ? -10 : 0, 128 - A.h, A.w, A.h); return c;
}

export function raidStrips({ ctx, want, calm, boss }) {
  const P = stripPlayer({ ctx, want }), m = { move: null, began: 0, landed: null, hitAt: -1e9, hurt: false, x: null, movedAt: -1e9, fellAt: null, stunAt: null, came: null };
  if (boss !== "marid") P.ask(boss);
  /** The attack it is busy with: the one that lands next, else the last to land. */
  function doing(v, now) {
    let next = null; for (const z of v.zones || []) if (!z.landed && !z.waiting && z.kind !== "chain" && (!next || z.warn - z.t < next.warn - next.t)) next = z;
    if (next) { if (m.landed != null || m.move !== next.move || m.zone !== next.id) { m.move = next.move; m.zone = next.id; m.began = now - next.t * 1000; m.landed = null; } return { move: m.move, left: (next.warn - next.t) * 1000, past: null, since: now - m.began, u: next.t / Math.max(0.01, next.warn) }; }
    if (m.move && m.landed == null) m.landed = now;
    return { move: m.move, left: null, past: m.landed == null ? null : now - m.landed, since: 0, u: null };
  }
  function watch(v, now) {
    const b = v.foe; if (m.came == null) m.came = v.raid && v.raid.timeLeft > RAID_TIME_S - 3 ? now : -1e9; // (someone who joins late finds him risen)
    if (m.x != null && Math.hypot(b.x - m.x, b.y - m.y) > 0.4) m.movedAt = now; m.x = b.x; m.y = b.y;
    if (b.hurt && !m.hurt && now - m.hitAt > 1000) m.hitAt = now; m.hurt = b.hurt;
    if (b.fainted || (b.act && b.act.kind === "faint")) { if (m.fellAt == null) m.fellAt = now; } else m.fellAt = null;
    if (b.stunned) { if (m.stunAt == null) m.stunAt = now; } else if (m.stunAt != null) { m.upAt = now; m.stunAt = null; }
  }
  const dyeOf = (v) => { const key = `${boss}/${v.raid && v.raid.look}`; return DYES[key] ? [key, DYES[key]] : null; };
  function marid(v, now, still) {
    const b = v.foe, d = doing(v, now), A = SCENES.marid, dye = dyeOf(v);
    const k = sceneFrame(A, { came: 0, now: (now - m.came) / 1000, leaveT: m.fellAt == null ? null : Math.min(1, (now - m.fellAt) / 1200) }, still);
    const move = m.move && (THROWS[m.move] || "marid_bolt"), p = k != null ? { strip: "rise", i: k } : b.stunned ? { strip: "hurt", i: Math.min(4, Math.floor((now - m.stunAt) / 100)) }
      : maridPose({ show: {}, u: d.u, move, since: d.past == null ? null : d.past / 1000, moving: now - m.movedAt < 200 }, now, still);
    const img = want(`boss/marid_lamp/${p.strip}.png`); if (!img) return false;
    ctx.save(); ctx.translate(R(b.x), R(b.y)); if (b.face > 0) ctx.scale(-1, 1);
    ctx.drawImage(dye ? dyedOf(img, ...dye) : img, p.i * CELL.w, (k != null ? 0 : wearOf(b)) * CELL.h, CELL.w, CELL.h, -CELL.at[0], -CELL.at[1], CELL.w, CELL.h); ctx.restore();
    return true;
  }
  return {
    /** Him in his place, over his shadow. False: a picture isn't in yet. */
    body(v, now) {
      watch(v, now); const still = calm(), b = v.foe;
      if (boss === "marid") return marid(v, now, still);
      const d = doing(v, now), o = { dye: dyeOf(v), face: b.face }; let p;
      if (m.fellAt != null) p = { strip: "faint", i: cellAt(boss, "faint", still ? 1e6 : now - m.fellAt) };
      else if (b.stunned) { const [strip, loop] = boss === "ifrit" ? ["douse", "out"] : ["close", "closed"], t = now - m.stunAt; p = t < lasts(boss, strip) ? { strip, i: cellAt(boss, strip, t) } : { strip: loop, i: cellAt(boss, loop, t, still) }; }
      else if (m.upAt != null && now - m.upAt < 880) { const t = now - m.upAt; p = boss === "ifrit" ? { strip: "flare_up", i: cellAt(boss, "flare_up", t) } : { strip: "close", i: 7 - cellAt(boss, "close", t) }; }
      else p = pose(boss, { ...d, hit: now - m.hitAt, moving: now - m.movedAt < 200, now }, still);
      return P.cell(boss, p.strip, p.i, b.x, b.y, o);
    },
    /** Him standing, in the version's colours, for the question's small picture; null: not in yet. */
    stand(v) { const img = want(RAID_STAND[boss].file); return img ? standOf(img, boss, v.raid && v.raid.look) : null; },
    tall: boss === "marid" ? CELL.tall : STRIPS[boss].tall,
    shadow: boss !== "silat",
  };
}
