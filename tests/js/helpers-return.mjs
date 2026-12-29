// Shared by the tests of coming back to a run: a device with its game, played through advkeep.js as adventure-ui.js does.
import { A, ON, TEAM, newStart } from "./helpers-advresume.mjs";
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const KEEP = await import("../../web/js/game/advkeep.js");
export const json = (v) => JSON.parse(JSON.stringify(v));
export { newStart };
/** A new device each time: nothing but the synced game is there. */
export function device(game) {
  store.clear();
  const d = { game, said: [] };
  d.open = (r) => {
    d.keep = KEEP.keeper({ run: r, team: [1, 2, 3], game: () => d.game, saveGame: () => {}, version: () => "1.0.0", gone: () => d.said.push("gone"), again: (at) => d.said.push(at || "start") });
    d.a = d.keep.make({ area: r.area, team: json(TEAM), cards: 300, seed: A.areaSeed(r), level: r.level, run: json(r), sealed: null, roads: () => [{ area: "willow", label: null }], ...ON });
    return d;
  };
  d.goOn = () => d.open(KEEP.runToGoOn(d.game));
  return d;
}
