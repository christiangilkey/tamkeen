// Puts the lag recorder into the phone test's copy: called by its make.mjs on the unpacked source before the build
// (`hookLag(src)`), so web/ itself never has it. It hands the open battle over to lag.js: what goes on, and its parts.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const AT = "  requestAnimationFrame(frame);\n  return { close, battle: b };", CALL = `  if (window.__lag) window.__lag.join(() => {
    if (closed) return ""; const g = v && v.adv && (b.foes || []).find((f) => f.guardian), P = b.hazard && b.hazard.parts && b.hazard.parts.tide;
    return [RAID ? NET.kind || "raid" : "battle", b.area || map.theme || "", g ? \`\${g.boss || g.kind} \${Math.round((100 * g.hp) / g.max)}% \${(g.adv && g.adv.mode) || ""}\` : "", P ? \`tide \${P.state}\${b.hazard.cues.some((c) => c.part === "tide" && !c.acted) ? "+foam" : ""}\` : "", [...new Set((b.zones || []).map((z) => z.move))].join("+"), b.quiz ? "quiz" : "", \`light \${litNow ? "on" : "off"}\`].filter(Boolean).join(" ");
  }, { ground: SOFTLY, water: SOFTLY && SOFTLY.aqua, adventure: ADVDRAW, warnings: GW, air: AIR, cards: SHOWS, raid: RFX, fog: FORG, stone, ...(Object.isFrozen(E) ? {} : { rules: E }) });
`;
export function hookLag(src) {
  const f = join(src, "web", "js", "game", "livebattle-ui.js"), s = readFileSync(f, "utf8");
  if (!s.includes(AT)) throw new Error("livebattle-ui.js: the place for the lag recorder isn't there any more");
  writeFileSync(f, s.replace(AT, () => CALL + AT));
}
