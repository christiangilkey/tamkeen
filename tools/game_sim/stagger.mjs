// How long a boss lies stunned in a fight, measured by the boss sims with --stagger (Chris, 2026-12-29: "when bosses
// stagger, they stagger for far too long"). Only the player who knows the fight's idea then plays; while the boss is
// worn down that player walks straight up and finishes it. A card is read outside the area's time: CARD_S each.
export const STAGGER = process.argv.includes("--stagger"), FOLLOW = process.argv.includes("--follow"), CLUMSY = FOLLOW || process.argv.includes("--clumsy"), CARD_S = CLUMSY ? 8 : 5;
/** --clumsy: a player who doesn't know the trick, sees a warning late, now and then taps somewhere beside the point (then
 * walks there for a while), never guards, and takes longer over a card. */
/** ...and walks out of a warning this often. */
export const DODGE = CLUMSY ? 0.35 : 0.7;
/** --follow: the same clumsy player, who does what the arrow and the line say, from this many seconds into the fight on. */
export const KNOWS = FOLLOW ? 13 : CLUMSY ? Infinity : 0;
export const SEES = CLUMSY ? 0.6 : 0.3, WRONG = CLUMSY ? 0.15 : 0, WRONG_S = 0.8;
/** Where a wrong tap sends it from `m`: {x, y, until}. */
export const wrongTap = (m, t, rand) => { const g = rand() * Math.PI * 2; return { x: m.x + Math.cos(g) * 70, y: m.y + Math.sin(g) * 70, until: t + WRONG_S }; };
const AT = process.argv.indexOf("--fin");
/** --fin wornS=10,breakCards=4/4/4/4 : numbers of advcombat.js FIN for this run only. */
if (AT > 0) { const { FIN } = await import("../../web/js/game/advcombat.js"); for (const kv of process.argv[AT + 1].split(",")) { const [k, v] = kv.split("="); FIN[k] = v.includes("/") ? v.split("/").map(Number) : Number(v); } }
export function watch() {
  const list = []; let now = 0, read = 0, down = false;
  return {
    step(f, dt, card = false) { const w = !!(f.worn && !f.leave) || (card && down); if (w) { if (card) read++; else now += dt; } else if (down) { list.push([now, read]); now = 0; read = 0; } down = w; },
    done() { if (down) list.push([now, read]); down = false; const all = list.map(([s, n]) => s + n * CARD_S); return { n: list.length, play: list.reduce((q, x) => q + x[0], 0), real: all.reduce((q, x) => q + x, 0), most: Math.max(0, ...all) }; },
  };
}
const mean = (r, f) => r.reduce((s, x) => s + f(x), 0) / Math.max(1, r.length);
export const line = (r) => `won ${Math.round(100 * mean(r, (x) => (x.won ? 1 : 0)))}%  fight ${mean(r, (x) => x.t + x.cards * CARD_S).toFixed(0)} s (${mean(r, (x) => x.t).toFixed(0)} of play)  stunned ${mean(r, (x) => x.st.real).toFixed(0)} s in ${mean(r, (x) => x.st.n).toFixed(1)}  longest ${Math.max(...r.map((x) => x.st.most)).toFixed(0)} s  cards ${mean(r, (x) => x.cards).toFixed(1)}  health lost ${(100 * mean(r, (x) => x.lost)).toFixed(0)}%`;
