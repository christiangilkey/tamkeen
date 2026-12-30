// A fight's end (Chris, 2026-12-30, after the Berberoka: "It shows fish here with arrows and circles around them, but like
// there's no button to pick them up"). Whatever a fight laid out goes as its boss is beaten, in this one place: a boss's own
// tick doesn't run any more by then. Pure: advbattle.js beaten() asks it, after what the boss leaves behind has been put down.

/** What may stay where it stands, as a plain part of the place: nothing marks it any more, nothing about it can be used. */
const STAYS = {
  boss_rest: null, sleeping_boss: null,                       // what the boss leaves there itself
  horn_stone: (t) => { t.hits = 2; },                         // the Karkadann's standing stones (`hits`: no ring round it)
  miner_lamp: (t) => { t.blue = false; t.lit = false; },      // the Bluecap's lamps, all dark
  pool_bed: (t) => { t.level = 1; },                          // the Berberoka's pool, full again
};
/** Everything of `f` goes: things, warnings, its helpers, what it had laid down in its own memory for the drawing. */
export function tidyFight(a, f) {
  a.things = a.things.filter((t) => {
    if (t.of !== f.id || t.slab) return true;
    if (!(t.kind in STAYS)) return false;
    if (STAYS[t.kind]) STAYS[t.kind](t);
    return true;
  });
  a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed);
  for (const o of a.foes) if (o.of === f.id && !o.leave) { o.leave = 1e-6; o.act = null; }
}
