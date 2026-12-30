// Puts the lag recorder into the phone test's copy: called by its make.mjs on the unpacked source before the build
// (`hookLag(src)`), so web/ itself never has it. It hands the open battle over to lag.js: what goes on, and its parts.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const AT = "  requestAnimationFrame(frame);\n  return { close, battle: b };", CALL = `  if (window.__lag) window.__lag.join(() => {
    if (closed) return ""; const g = v && v.adv && (b.foes || []).find((f) => f.guardian), P = b.hazard && b.hazard.parts && b.hazard.parts.tide;
    return [RAID ? NET.kind || "raid" : "battle", b.area || map.theme || "", g ? \`\${g.boss || g.kind} \${Math.round((100 * g.hp) / g.max)}% \${(g.adv && g.adv.mode) || ""}\` : "", P ? \`tide \${P.state}\${b.hazard.cues.some((c) => c.part === "tide" && !c.acted) ? "+foam" : ""}\` : "", [...new Set((b.zones || []).map((z) => z.move))].join("+"), b.quiz ? "quiz" : "", \`light \${litNow ? "on" : "off"}\`].filter(Boolean).join(" ");
  }, { ground: SOFTLY, water: SOFTLY && SOFTLY.aqua, adventure: ADVDRAW, warnings: GW, air: AIR, cards: SHOWS, raid: RFX, fog: FORG, stone, ...(Object.isFrozen(E) ? {} : { rules: E }) });
  if (window.__lag) window.__lag.answers(() => { // (presses that do nothing: where the creature is and what it does now; and everything that could be holding it)
    if (closed || !v || !v.me) return null; const a = NET && NET.battle, c = b.ctl || (a && a.inst && a.inst.ctl), m = (a && a.inst && a.inst.mine[a.inst.me]) || v.me, q = b.quiz, n = performance.now(), on = (o) => Object.entries(o).filter(([, x]) => x).map(([k, x]) => (x === true ? k : \`\${k} \${typeof x === "number" ? Math.round(x * 100) / 100 : x}\`));
    return { does: [Math.round(m.x / 5), Math.round(m.y / 5), q ? 1 : 0, b.aiming ? 1 : 0, m.charging ? 1 : 0, m.dash ? 1 : 0, m.air ? 1 : 0, m.act ? m.act.kind : ""].join(), time: v.time, held: on({ over: b.over, still, window: windowUp, pausedBy, "hold s": Math.max(0, holdS), "answer hold ms": Math.max(0, holdUntil - n), "arena waits": !arenaIn, "gate": !gate.settled, "quiz shown": !!quizShown, quiz: q ? (q.finish != null ? "finish" : q.card ? "card" : "other") : "", aiming: !!b.aiming, pressing: pressing ? pressing.id : "", wish: wish ? "waits" : "", "finger down": !!pointer, laying: !!(SHOWS && SHOWS.laying()), "frame failed": frameFailed,
      sealed: !!(NET && NET.sealed && NET.sealed()), picking: !!(a && a.picking), "shield s": a && a.popUntil ? Math.max(0, a.popUntil - a.inst.time) : 0, place: (a && a.place && a.place.state) || "", stun: m.stun, recover: m.recover, charging: !!m.charging, dash: !!m.dash, thrown: !!m.thrown, under: !!m.under, air: !!m.air, fainted: !!m.fainted, hold: !!m.hold, slow: m.slow, attack: (c && c.me && c.me.attack) || "", way: c && c.me && c.me.dest ? (c.me.path || []).length + 1 : 0, "way stuck": (c && c.me && c.me.stuck) || 0, "no foe": !!a && a.engaged == null, "wait to jump": a && a.jumpAt ? Math.max(0, a.jumpAt - a.inst.time) : 0, screen: el.className.replace(/^live-wrap ?/, ""), dock: ((el.querySelector(":scope > .rp-dock:not(.lb-quiz)") || {}).className || "") }) };
  });
`;
const FAILS = "if (!frameFailed) { frameFailed = true;";
export function hookLag(src) {
  const f = join(src, "web", "js", "game", "livebattle-ui.js"), s = readFileSync(f, "utf8");
  if (!s.includes(AT)) throw new Error("livebattle-ui.js: the place for the lag recorder isn't there any more");
  if (!s.includes(FAILS)) throw new Error("livebattle-ui.js: the frame's own catch isn't there any more");
  writeFileSync(f, s.replace(AT, () => CALL + AT).replace(FAILS, () => `if (window.__lag) window.__lag.fault(err, "frame"); ${FAILS}`)); // (each failed frame is counted, not only the first)
}
