// How the Word Collector is drawn while the prototype "adv_boss_ideas" is on (his fight: advboss-collector.js). It joins
// advboss-dress.js's table, with its hooks. He wears his own picture where there is one; the guardians out of his jars are
// their own finished pictures in one colour of ink. The rest is painted by code here, and is a STAND-IN for the art chat
// (side-session-notes boss-art-needed.md lists every one).
import { t as tr } from "../i18n.js";
import { calm as wantsCalm } from "./daylight-ui.js";
import { moveById } from "./data.js";
import { feature } from "../prototype.js";
import { collectorArt } from "./collectorart.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), TURN = Math.PI * 2;
const INK = "#2e222f", PALE = "#ffffff", PAPER = "#c7dcd0", PLUM = "#6b3e75", VIOLET = "#a884f3", GOLD = "#f9c22b"; // (Resurrect 64)
const NEW = feature("adv_boss_art"), row0 = (img) => (img ? { img, sx: 0, size: 127 } : null); // (the Marid's strip has a row for each state of wear)
/** The picture each guardian comes out of its jar in (the Geode warden has none yet, and Static's is an old one). */
const FACE = { tide_leviathan: "boss/tide_leviathan/idle.png", silat: "boss/silat/idle.png", ifrit: "boss/ifrit/idle.png", marid: "boss/marid/idle.png", ...(feature("adv_boss_art") ? { tide_leviathan: "boss/lantern_eel/idle.png", silat: "boss/silat_willow/idle.png", ifrit: "boss/ifrit_mane/idle.png", marid: "boss/marid_free/idle.png" } : {}), nasnas: "boss/nasnas/idle.png", blank_page: feature("adv_boss_art") ? "boss/papyrus_serpent/stand.png" : "boss/blank_page_idle.png", mumbler: "boss/mumbler_idle.png" };

export function dressTale({ ctx, want = () => null, cut, puff, ink, shade, piece, spark, shard, ripples, earMark }) {
  /** A guardian's ghost, in ink with a pale line round it, `size` px tall, its feet at (x, y). */
  function ghost(id, x, y, size, alpha = 1) {
    const fr = FACE[id] && (id === "marid" && NEW ? row0(want(FACE.marid)) : cut(FACE[id], 0)), body = fr && shade(fr, "rgba(107, 62, 117, .72)"), rim = fr && shade(fr, VIOLET);
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(R(x), R(y));
    if (body && rim) { const k = size / fr.size; ctx.scale(k, k); for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) ctx.drawImage(rim, -fr.size / 2 + dx, -fr.size + dy); ctx.drawImage(body, -fr.size / 2, -fr.size); }
    else if (id === "geode_warden") { ctx.scale(size / 60, size / 60); ctx.fillStyle = VIOLET; ctx.beginPath(); ctx.ellipse(0, -4, 30, 26, 0, Math.PI, TURN); ctx.fill(); ctx.fillStyle = PLUM; ctx.beginPath(); ctx.ellipse(0, -4, 27, 23, 0, Math.PI, TURN); ctx.fill(); for (const [dx, dy, l] of [[-14, -18, -0.4], [0, -24, 0], [14, -18, 0.4]]) shard(dx, dy + 6, dx === 0, 0.9, l); }
    else if (id === "static") { ctx.scale(size / 70, size / 70); piece("horn", 0, -54); piece("shield", 0, -22); spark(0, -38, 0, 7, true); }
    ctx.restore();
  }
  const ROOM = feature("adv_collector_room") ? collectorArt({ ctx, want, ghost, wantsCalm }) : null; // (the room's drawn pieces)
  /** STAND-IN: one of the three jars, as tall as a creature. Shut it is dark, with a label; burst it lies in pieces and shines. */
  function jar(j, now, T) {
    if (ROOM && ROOM.jar(j, now, T)) { if (j.state === "open" && T - j.at < 0.6) puff(R(j.x), R(j.y) - 74, 26 * ((T - j.at) / 0.6), VIOLET, 0.6 * (1 - (T - j.at) / 0.6)); return; }
    const x = R(j.x), y = R(j.y), calm = wantsCalm(), since = T - j.at;
    if (j.state === "burst") { for (let q = 0; q < 7; q++) { const a = q * 0.9, d = 8 + (q % 3) * 6; ctx.fillStyle = INK; ctx.fillRect(R(x + Math.cos(a) * d) - 3, R(y - 2 + Math.sin(a) * d * 0.5) - 2, 7, 6); ctx.fillStyle = q % 2 ? "#8fd3ff" : PAPER; ctx.fillRect(R(x + Math.cos(a) * d) - 2, R(y - 2 + Math.sin(a) * d * 0.5) - 1, 5, 4); } return; }
    const shake = j.state === "open" && !calm ? R(Math.sin(now / 60)) : 0, open = j.state === "open";
    ctx.fillStyle = "rgba(20, 10, 38, .45)"; ctx.beginPath(); ctx.ellipse(x, y, 15, 5, 0, 0, TURN); ctx.fill();
    const body = (g, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x + shake, y - 15, 13 + g, 14 + g, 0, 0, TURN); ctx.fill(); ctx.fillRect(x + shake - 7 - g, y - 34 - g, 14 + g * 2, 10 + g); };
    body(2, INK); body(0, open ? "#905ea9" : "#484a77"); ctx.fillStyle = open ? "#eaaded" : "#4d65b4"; ctx.fillRect(x + shake - 8, y - 22, 3, 8);
    if (!open) { ctx.fillStyle = INK; ctx.fillRect(x - 9, y - 38, 18, 6); ctx.fillStyle = "#9e4539"; ctx.fillRect(x - 8, y - 37, 16, 4); } // (its cork)
    ctx.fillStyle = INK; ctx.fillRect(x + shake - 11, y - 21, 22, 18); ctx.fillStyle = PAPER; ctx.fillRect(x + shake - 10, y - 20, 20, 16);
    if (FACE[j.trick] || !j.trick.startsWith("own_")) ghost(j.trick, x + shake, y - 5, 15); else ink("?", x + shake - 10, y - 20, 20, 16, { mid: true });
    if (open && since < 0.6) puff(x, y - 40, 26 * (since / 0.6), VIOLET, 0.6 * (1 - since / 0.6));
  }
  /** STAND-IN: one of his pens, stuck upright in the floor. */
  function pen(x, y, lean, hot, now, born) {
    if (ROOM && ROOM.pen(x, y, hot, now, born)) return;
    ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(x), R(y), 8, 3, 0, 0, TURN); ctx.fill();
    ctx.save(); ctx.translate(R(x), R(y)); ctx.rotate(lean);
    for (const [g, col] of [[2, INK], [0, hot ? GOLD : PAPER]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-1 - g, 1); ctx.lineTo(-7 - g, -24); ctx.quadraticCurveTo(-7 - g, -44 - g, 5 + g, -50 - g); ctx.quadraticCurveTo(9 + g, -26, 2 + g, 1); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = INK; ctx.fillRect(0, -42, 1, 42); ctx.fillRect(-4, -22, 4, 1); ctx.fillRect(1, -30, 4, 1); ctx.restore();
  }
  const ring = (x, y, r, col, w = 2, dash = [6, 5]) => { for (const [c, l] of [[INK, w + 2], [col, w]]) { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = l; ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(R(x), R(y), r, 0, TURN); ctx.stroke(); ctx.restore(); } };
  const FORMS = feature("collector_forms");
  /** As he turns into the storm: torn paper and books out of the game's own pictures whirl round him and hide his old body; `part`: "back" behind him, "front" before him. `k`: 0 to 1, how strong. */
  function storm(f, now, k, part) {
    const calm = wantsCalm(), t = calm ? 0 : now / 1000, dart = want("adventure/fx/paper_dart.png"), book = want("adventure/fx/falling_books.png"), n = Math.round(30 * k);
    for (let q = 0; q < n; q++) {
      const lane = q % 5, a = q * 2.399 + t * (2.9 - lane * 0.35), r = (38 + lane * 9) * (0.6 + 0.4 * k), x = f.x + Math.cos(a) * r, y = f.y - 12 - lane * 21 + Math.sin(a) * r * 0.3; if ((Math.sin(a) < 0) !== (part === "back")) continue;
      const img = q % 4 === 3 ? book : dart; if (!img) continue; const w = img === book ? 16 : 8, h = img === book ? 16 : 8, i = img === book ? q % 2 : 0;
      ctx.save(); ctx.translate(R(x), R(y)); if (Math.sin(a) > 0) ctx.scale(-1, 1); ctx.drawImage(img, i * w, 0, w, h, -w >> 1, -h >> 1, w, h); ctx.restore();
    }
  }
  const stormy = (f) => { const s = f.show; return !FORMS || !s || f.leaving || s.act !== 2 ? 0 : s.tale === "opens" ? clamp((s.t - 0.12) / 0.3) * clamp((0.82 - s.t) / 0.25) : 0; };
  return {
    tale: {
      ground(f, now) {
        const s = f.show, T = s.now || 0, k = s.trick, calm = wantsCalm();
        for (const j of s.jars) if (j.state === "burst") for (let q = 7; q > 0; q--) puff(j.x, j.y, q * 11, q % 2 ? GOLD : "#fdcbb0", 0.035); // (its light stays in the hall)
        if (stormy(f)) storm(f, now, stormy(f), "back");
        if (!k || f.leaving) return;
        const grow = clamp((T - k.began) / 0.4);
        for (const p of k.pools || []) { if (ROOM && ROOM.pool(p, grow, now)) continue; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(R(p.x), R(p.y), p.r * grow, 0, TURN); ctx.fill(); ctx.fillStyle = "#484a77"; ctx.beginPath(); ctx.arc(R(p.x), R(p.y), (p.r - 4) * grow, 0, TURN); ctx.fill(); ctx.fillStyle = VIOLET; for (let q = 0; q < 3; q++) ctx.fillRect(R(p.x - 12 + q * 9), R(p.y - 8 + q * 7 + (calm ? 0 : Math.sin(now / 300 + q) * 2)), 8, 1); }
        for (const w of k.wells || []) { ring(w.x, w.y, 17 * grow, PAPER, 2, []); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(R(w.x), R(w.y), 14 * grow, 0, TURN); ctx.fill(); ctx.fillStyle = "#484a77"; ctx.beginPath(); ctx.arc(R(w.x), R(w.y) + 1, 10 * grow, 0, TURN); ctx.fill(); }
        for (const l of k.lights || []) { puff(l.x, l.y, l.r * grow, GOLD, 0.2); ring(l.x, l.y, (l.r - 3) * grow, GOLD); }
        if (k.gap) { ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(R(k.gap.x), R(k.gap.y), k.gap.r, 0, TURN); ctx.fill(); ctx.fillStyle = PALE; ctx.beginPath(); ctx.arc(R(k.gap.x), R(k.gap.y), k.gap.r - 4, 0, TURN); ctx.fill(); ring(k.gap.x, k.gap.y, k.gap.r, PALE); }
        if (k.ear) { ripples(k.ear.x, k.ear.y, 36, now); earMark(k.ear.x, k.ear.y); }
        if (k.side != null) { const x = f.x + Math.cos(k.side) * 48, y = f.y - 4 + Math.sin(k.side) * 38, across = Math.abs(Math.cos(k.side)) > 0.5, w = across ? 5 : 30, h = across ? 26 : 5; ctx.fillStyle = INK; ctx.fillRect(R(x - w / 2) - 1, R(y - h / 2) - 1, w + 2, h + 2); ctx.fillStyle = GOLD; ctx.fillRect(R(x - w / 2), R(y - h / 2), w, h); }
        if (k.pen) ring(k.pen.x, k.pen.y, 15, GOLD);
      },
      things(f) {
        const s = f.show, k = s.trick, now = s.now, out = s.jars.map((j) => ({ kind: "tale_jar", x: j.x, y: j.y, j, now }));
        if (k && !f.leaving) { for (const p of k.pens || []) out.push({ kind: "tale_pen", x: p.x, y: p.y, hot: k.caught === p, now, born: now - k.began }); if (k.pen) out.push({ kind: "tale_pen", x: k.pen.x, y: k.pen.y, lean: 0.35, hot: true, now }); if (k.jarBehind) out.push({ kind: "tale_jar", x: k.jarBehind.x, y: k.jarBehind.y, j: { ...k.jarBehind, trick: "nasnas", state: "shut", at: k.began }, now }); }
        return out;
      },
      keeps: true, // (the burst jars go on shining when he has fled)
      over(f, now) {
        const s = f.show, T = s.now || 0, k = s.trick, calm = wantsCalm(), face = f.face > 0 ? 1 : -1;
        const j = s.jars[s.act];
        if (s.tale === "opens" && j && !j.trick.startsWith("own_")) { // out of the jar it comes, whole, and over to him
          const g = clamp(s.t * 2.2), over = clamp((s.t - 0.6) / 0.4), e = over * over; ghost(j.trick, j.x + (f.x + face * -34 - j.x) * e, j.y - 30 + (f.y - 62 - j.y + 30) * e - 10 * g, (76 - 40 * e) * g + 1);
        } else if (k && !k.id.startsWith("own_")) ghost(k.id, f.x - face * 34, f.y - 58 + (calm ? 0 : Math.sin(now / 300) * 2), 38); // (at his shoulder while its trick goes on)
        if (k && k.wrote) { const m = moveById(k.wrote), w = 74, x = f.x - w / 2, y = f.y - 34; ctx.fillStyle = INK; ctx.fillRect(R(x) - 2, R(y) - 2, w + 4, 19); ctx.fillStyle = PAPER; ctx.fillRect(R(x), R(y), w, 15); ink(m ? tr(m.name) : "", x + 3, y + 1, w - 6, 13, { mid: true }); ctx.strokeStyle = "#ae2334"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 2, y + 13); ctx.lineTo(x + w - 2, y + 2); ctx.stroke(); } // (the attack he has written down, struck through)
        if (s.got && T - s.got.at < 0.6) { const u = (T - s.got.at) / 0.6; for (let q = 0; q < 12; q++) { const a = q * 0.524; ctx.save(); ctx.globalAlpha = 1 - u; ctx.fillStyle = q % 2 ? GOLD : VIOLET; ctx.fillRect(R(f.x + Math.cos(a) * (14 + 34 * u)) - 2, R(f.y - 46 + Math.sin(a) * (14 + 34 * u)) - 2, 4, 5); ctx.restore(); } }
        if (stormy(f)) storm(f, now, stormy(f), "front");
        if (FORMS && s.tale === "opens" && s.act > 0 && !f.leaving) { // (his shape changes: the hall goes dark but for him, then the light comes back)
          const u = s.t, dim = Math.min(1, u * 6) * Math.min(1, (1 - u) * 4) * 0.72, q = ctx.createRadialGradient(f.x, f.y - 50, 46, f.x, f.y - 50, 150); if (q) { q.addColorStop(0, "rgba(46, 34, 47, 0)"); q.addColorStop(1, `rgba(46, 34, 47, ${dim})`); } ctx.fillStyle = q || "transparent"; ctx.fillRect(R(f.x) - 420, R(f.y) - 420, 840, 840);
        }
        if (FORMS && s.act === 2 && s.tale === "opens" && !f.leaving) { const c = clamp(1 - Math.abs(s.t - 0.5) / 0.1); if (c > 0) for (let q = 5; q > 0; q--) puff(f.x, f.y - 44, 14 + q * 13, q % 2 ? "#fdcbb0" : "#ffffff", 0.3 * c); } // (a flash of pages: the tidy man is gone, a book hangs there)
        flying(s, T, now);
      },
    },
    /** The words on their way home: up out of the jar, large enough to read, then away over the top of the hall. */
    flying,
    thing(o, now) {
      if (o.kind === "tale_jar") { jar(o.j, now, o.now); return true; }
      if (o.kind === "tale_pen") { pen(o.x, o.y, o.lean || 0, o.hot, now, o.born); return true; }
      return false;
    },
  };
  function flying(s, T, now) {
    for (const w of s.home || []) {
      const t = (T - w.at) / 2.4; if (t < 0 || t > 1) continue;
      const up = 8 + 26 * clamp(t * 3) + 90 * Math.max(0, t - 0.4) ** 1.6, x = w.x + (wantsCalm() ? 0 : Math.sin(t * 5 + w.x) * 5), y = w.y - up, h = w.big ? 18 : 14;
      ctx.save(); ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      if (w.w) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ink(w.w, x - 45 + dx, y - h + dy, 90, h, { mid: true }); ink(w.w, x - 45, y - h, 90, h, { mid: true, colour: w.big ? GOLD : PALE }); }
      else for (let q = 0; q < 5; q++) { ctx.fillStyle = INK; ctx.fillRect(R(x + (q - 2) * 8) - 1, R(y - (q % 2) * 5) - 1, 6, 7); ctx.fillStyle = q % 2 ? GOLD : PALE; ctx.fillRect(R(x + (q - 2) * 8), R(y - (q % 2) * 5), 4, 5); }
      ctx.restore();
    }
    void now;
  }
}
