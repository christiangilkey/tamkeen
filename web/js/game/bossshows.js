// THE FIRST SHOWING: as the fight begins the boss shows its own trick once, before anybody has to find it out (prototype
// boss_hints; the hub's yes, 2026-12-29). Blank Page, the Nasnas, Static and the Mumbler; the other bosses' first moves show
// theirs as it is. Without a word, and never at a price: a showing attack warns in full where it lands, and does no harm.
//   Blank Page   begins by rubbing out the floor, slowly, and that first gap waits till somebody has written from it
//   the Nasnas   begins with its leap, and only with its other half straight behind you: they run into each other
//   Static       shakes itself, and the piece on your side swings loose: the first blow brings it down
//   the Mumbler  as it wakes, one of its chains rattles by itself, far from you: it goes and strikes there, at nobody
// `a.showings` (advbattle.js newArea) is on for whoever hasn't found this boss's trick out yet (`showsFor`). No screen code.
export const SHOW = {
  rubS: 2.2, gapS: 30,        // Blank Page: its slow first warning; how long that gap waits at most (written from once, it lasts as long as any other)
  leapS: 2.4, waitS: 3,       // the Nasnas: its warning; how long it waits for the two to stand in line before it does something else (then it tries at its next leap)
  shakeS: 1.9, loose: 0.3,    // Static: it strikes nothing for so long; how loose the piece looks (its health as shown, 0 to 1)
  lookS: 6,                   // and for so long it waits for one to come onto the screen
  away: 60,                   // the Mumbler: the chain that rattles hangs this far from you at least
};
/** Is it to be shown in this fight? `found`: whether this player has found the trick out; `level`: how many hints they want. */
export const showsFor = (on, found, level) => !!on && !found && level !== "off";
/** Is this boss's showing still to come? `s`: what it keeps of the fight (f.adv). */
export const toShow = (a, s) => !!a.showings && !s.showed;
/** Its attack as a showing: it warns for `secs` (as long as ever, if not given), and hurts nobody. Its zones. */
export function showing(a, f, s, secs = 0) {
  s.showed = true;
  const zs = a.zones.filter((z) => z.foe === f.id && !z.landed), more = Math.max(0, secs - Math.max(0, ...zs.map((z) => z.warn)));
  for (const z of zs) { z.shows = true; z.warn += more; }
  if (f.act) { f.act.warn += more; f.act.dur += more; }
  f.nextAt += more;
  return zs;
}
