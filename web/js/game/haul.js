// What was found since the last list (prototype calm_finds): kept here from the find to the end of the fight, the session
// or the visit, where foundlist.js shows it all ("What you found"). A place left without its end (a door walked through,
// the reviewer closed half way) keeps its finds for the next list of that place. No page code here.
//
// An entry: {tier, grants}        what a roll gave (loot.js reward.grants), or
//           {tier, name, sub, make} a catch or a crop: its name, a line about it, and `make()` for its picture, or
//           {note, art, text, sub}  a thing to say that isn't a find ("Today's cards cleared!")

import { LEGENDARY, RARE } from "./loot.js";
import { grantView } from "./lootview.js";

const bags = new Map();
const MOST = 500; // (a very long session: the oldest go)
export function keep(place, entry) {
  const bag = bags.get(place) || [];
  bag.push(entry);
  if (bag.length > MOST) bag.shift();
  bags.set(place, bag);
}
/** Everything of `place`; it stays until `clear`. */
export const kept = (place) => [...(bags.get(place) || [])];
/** `entries`: only these (the ones a list has shown). */
export function clear(place, entries = null) { bags.set(place, entries ? kept(place).filter((e) => !entries.includes(e)) : []); }

/**
 * The list's three parts, best first:
 *   best   Legendary and above, one by one unless they are the same
 *   rows   Rare and Epic
 *   small  the rest, each kind once with its sum
 *   notes  what isn't a find
 * Each find {tier, art | make, text, sub, n}: `n` its number alone ("+43"), for the small ones.
 */
export function sorted(entries) {
  const out = { best: [], rows: [], small: [], notes: [] }, at = new Map();
  for (const e of entries) {
    if (e.note) { if (!out.notes.some((x) => x.text === e.text)) out.notes.push(e); continue; }
    const part = e.tier >= LEGENDARY ? "best" : e.tier >= RARE ? "rows" : "small", g = e.grants || [];
    const each = part === "small" ? g.map((x) => [x]) : [g]; // (a big find's things stay together; of the small ones each goes to its own sum)
    if (e.make) {
      const key = `${part}|${part === "small" ? "" : e.tier}|${e.name}`, was = at.get(key);
      if (was) { was.count++; was.tier = Math.max(was.tier, e.tier); was.sub = ""; }
      else { const x = { tier: e.tier, make: e.make, text: e.name, sub: e.sub || "", count: 1 }; at.set(key, x); out[part].push(x); }
      continue;
    }
    for (const list of each) {
      if (!list.length) continue;
      const key = `${part}|${part === "small" ? "" : e.tier}|${list.map((x) => `${x.kind}:${x.id || ""}`).join("+")}`, was = at.get(key);
      if (was) { was.sum = was.sum.map((x, i) => ({ ...x, n: (x.n || 1) + (list[i].n || 1) })); was.tier = Math.max(was.tier, e.tier); }
      else { const x = { tier: e.tier, sum: list.map((q) => ({ ...q })) }; at.set(key, x); out[part].push(x); }
    }
  }
  for (const part of ["best", "rows", "small"]) {
    out[part] = out[part].map((x) => {
      if (x.make) return { ...x, n: `×${x.count}`, text: x.count > 1 ? `${x.text} ×${x.count}` : x.text };
      const views = x.sum.map(grantView);
      return { tier: x.tier, art: views[0].art, text: views[0].text, sub: views.slice(1).map((q) => q.text).join(" · "), n: `+${(x.sum[0].n || 1).toLocaleString()}` };
    });
    if (part !== "small") out[part].sort((a, b) => b.tier - a.tier);
  }
  return out;
}
/** The number of finds in `entries`. */
export const findsIn = (entries) => entries.filter((e) => !e.note).length;

// ---------- the small strip (calmfinds.js) ----------
export const SMALL_MS = 1400, PLATE_MS = 2000, GOLD_MS = 2600, WAITING = 3;
/** How long a find of this tier shows. */
export const showFor = (tier) => (tier >= LEGENDARY ? GOLD_MS : tier >= RARE ? PLATE_MS : SMALL_MS);
/** What waits after `x` comes: a small thing gives way to it, and past WAITING plates the oldest go (they are in the list). */
export function lined(queue, x) {
  const q = [...queue.filter((y) => y.plate || (y.after && y.after === x.after)), x];
  const plates = q.filter((y) => y.plate);
  return plates.length > WAITING ? q.filter((y) => !plates.slice(0, plates.length - WAITING).includes(y)) : q;
}
