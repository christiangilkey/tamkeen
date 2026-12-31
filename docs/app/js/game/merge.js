// Two copies of the creature game made into one, so that progress is never lost when they meet.
//
// The game is saved as one state for the whole account and travels between devices (and browser tabs) in the
// synced settings. Until v0.68.0 the copy saved last simply replaced the other. A copy that was behind (a tab left
// open for days, a phone not synced for a week, a web app whose browser had wiped its storage and started a new
// egg) only had to earn one XP to be "newest" and wipe out the garden, the gym leaders beaten, creatures hatched.
//
// Now every save counts up its device's number in `clock` (one per device, never shared), so two copies can be told
// apart: if one has seen everything the other has, it is simply newer and replaces it (spending, releasing and
// selling must carry over too). If each has something the other hasn't (they were played apart), the two are
// combined: what only grows is kept at its best (gyms beaten, wins, buildings, creatures, items, badges, stats), and
// XP, coins and gems add up what each device earned and spent (`tally`: per device, [earned, spent]), so nothing is
// counted twice and nothing earned is dropped.
//
// Pure, with no imports: app/sync/gamemerge.py does exactly the same on the desktop (tests/fixtures/game-merge.json
// is run through both).

/** The numbers kept per device: the value shown is the sum of what every device earned minus what it spent.
 * (spoolsSpent: the spools spent at the spool shelf, chests.js; it only grows, so each device's share is what it spent.) */
export const COUNTERS = ["xp", "coins", "gems", "spoolsSpent"];
/** The share of a counter no device has claimed yet (saves from before the tally; versions that don't keep it). */
export const UNCLAIMED = "_";

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
const clone = (v) => JSON.parse(JSON.stringify(v));

/** The game's record of the creator's gifts it has had (gifts.js), made safe: gift id -> the glow it added. */
export function cleanGifts(v) {
  const out = {};
  if (!obj(v)) return out;
  for (const [id, glow] of Object.entries(v).slice(0, 2000)) {
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) out[id] = num(glow);
  }
  return out;
}

/** Is this a saved game at all (and not a blank or broken value)? */
export const isGame = (s) => !!obj(s) && (Array.isArray(s.roster) || !!obj(s.creature));

/** How clock `a` stands to clock `b`: "same", "after" (a has seen all of b and more), "before", or "apart". */
export function order(a, b) {
  a = obj(a) || {};
  b = obj(b) || {};
  let ahead = false;
  let behind = false;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = num(a[k]);
    const y = num(b[k]);
    if (x > y) ahead = true;
    else if (x < y) behind = true;
  }
  return ahead && behind ? "apart" : ahead ? "after" : behind ? "before" : "same";
}

/** What a counter's tally adds up to. */
const total = (t) => Object.values(obj(t) || {}).reduce((sum, e) => sum + (Array.isArray(e) ? num(e[0]) - num(e[1]) : 0), 0);

/** Make the tally account for every counter's value, putting the difference under `key`. Changes `state`. */
function claim(state, key) {
  const tally = (state.tally = obj(state.tally) || {});
  for (const k of COUNTERS) {
    const t = (tally[k] = obj(tally[k]) || {});
    for (const [d, e] of Object.entries(t)) if (!(Array.isArray(e) && e.length === 2)) delete t[d];
    const diff = num(state[k]) - total(t);
    if (Math.abs(diff) < 1e-9) continue;
    const e = (t[key] = Array.isArray(t[key]) ? t[key] : [0, 0]);
    if (diff > 0) e[0] = num(e[0]) + diff;
    else e[1] = num(e[1]) - diff;
  }
  return state;
}

/** A save from before the tally, or changed by a version that doesn't keep it: its counters as one unclaimed share. */
export const settle = (state) => claim(state, UNCLAIMED);

/** This device is saving the game: what changed since the last save is its own, and its clock moves on. */
export function stamp(state, device) {
  claim(state, device);
  const clock = (state.clock = obj(state.clock) || {});
  clock[device] = num(clock[device]) + 1;
  return state;
}

/**
 * Another copy of the game has arrived (`theirs`) and this one is `mine`. Returns {keep, state}: keep is "mine"
 * (nothing to do), "theirs" (it replaces mine) or "merged" (a new state made from both, to be saved). Neither input
 * is changed.
 */
export function resolve(mine, theirs) {
  if (!isGame(theirs)) return { keep: "mine", state: mine };
  if (!isGame(mine)) return { keep: "theirs", state: theirs };
  // An egg nobody has played (a fresh install) never replaces a game with progress, and never joins it.
  // (A game that has had a gift from the creator counts as played: a new egg that collected one is combined
  // with the real game when it arrives, never thrown away with the gift in it.)
  const played = (s) => num(s.xp) > 0 || Object.keys(cleanGifts(s.gifts)).length > 0;
  if (played(theirs) !== played(mine)) return played(theirs) ? { keep: "theirs", state: theirs } : { keep: "mine", state: mine };
  const o = order(theirs.clock, mine.clock);
  // (A copy saved before the clocks has a history nobody knows: no other copy can be shown to have seen it all,
  // so it is combined, never replaced. A web app whose storage was wiped starts a new egg with a clock of its own.)
  const known = (s) => Object.keys(obj(s.clock) || {}).length > 0;
  if (o === "after" && known(mine)) return newer(theirs, mine, "theirs");
  if (o === "before" && known(theirs)) return newer(mine, theirs, "mine");
  if (o === "same" && num(theirs.updated_at) === num(mine.updated_at)) return { keep: "mine", state: mine };
  return { keep: "merged", state: combine(mine, theirs) };
}

/** The copy that has seen everything (`kept`) replaces the other. But a device still running a version from before
 * v1.0.0 doesn't know the newest things a creature or a player can have: when it combines two copies, or writes the
 * Item book, it leaves them out, and its copy is the newer one all the same. These only ever come, never go, so they
 * are put back from the other copy (`which` when there is nothing to put back). */
function newer(kept, other, which) {
  const extra = missing(kept, other);
  if (!extra) return { keep: which, state: kept };
  const state = { ...clone(kept), ...extra };
  state.clock = { ...state.clock, [UNCLAIMED]: num(obj(state.clock) && state.clock[UNCLAIMED]) + 1 }; // (newer than both, so each side takes it)
  state.updated_at = Math.max(num(kept.updated_at), num(other.updated_at));
  return { keep: "merged", state };
}
/** What `other` has that an older version leaves out and `kept` lacks, as the fields to put in, or null. */
function missing(kept, other) {
  const out = {};
  // (a creature's win over the Word Collector and its letters: halo.js. Letters taken off are "", never no field.)
  const had = new Map(rosterOf(other).map((c) => [seedOf(c), c]));
  let changed = false;
  const roster = rosterOf(kept).map((c) => {
    const o = seedOf(c) === null ? null : had.get(seedOf(c));
    if (!o) return c;
    const cw = num(o.cw) > 0 && !(num(c.cw) > 0), halo = typeof o.halo === "string" && typeof c.halo !== "string";
    if (!cw && !halo) return c;
    changed = true;
    return { ...c, ...(cw ? { cw: o.cw } : {}), ...(halo ? { halo: o.halo } : {}) };
  });
  if (changed && Array.isArray(kept.roster)) out.roster = roster;
  if (obj(other.cardBack) && !obj(kept.cardBack)) out.cardBack = other.cardBack; // (cardbacks.js)
  // (the Item book, advbook.js: what was found is never unfound; an older version drops what it doesn't know)
  const mine = obj(kept.adventure), theirs = obj(other.adventure);
  if (theirs) {
    const book = { ...(mine || {}) };
    let more = false;
    for (const k of ["items", "relics", "chains"]) {
      const lost = Object.entries(obj(theirs[k]) || {}).filter(([id, n]) => num(n) > 0 && !(num((obj(book[k]) || {})[id]) > 0));
      if (lost.length) { book[k] = { ...(obj(book[k]) || {}), ...Object.fromEntries(lost) }; more = true; }
    }
    if (more) out.adventure = book;
  }
  return Object.keys(out).length ? out : null;
}

/** Do two games hold the same things (whatever their clocks, tallies and save times say)? */
export function sameGame(a, b) {
  const skip = new Set(["clock", "tally", "updated_at"]);
  const stable = (v, top) => {
    if (Array.isArray(v)) return `[${v.map((x) => stable(x, false)).join(",")}]`;
    if (!obj(v)) return JSON.stringify(v === undefined ? null : v);
    return `{${Object.keys(v).filter((k) => !(top && skip.has(k)) && v[k] !== undefined).sort()
      .map((k) => `${JSON.stringify(k)}:${stable(v[k], false)}`).join(",")}}`;
  };
  return stable(a, true) === stable(b, true);
}

const rosterOf = (s) => (Array.isArray(s.roster) ? s.roster : obj(s.creature) ? [s.creature] : []).filter((c) => obj(c));
const seedOf = (c) => (obj(c) && typeof c.seed === "number" ? c.seed : null);
const union = (a, b) => {
  const out = Array.isArray(a) ? [...a] : [];
  const seen = new Set(out.map((x) => JSON.stringify(x)));
  for (const x of Array.isArray(b) ? b : []) if (!seen.has(JSON.stringify(x))) { seen.add(JSON.stringify(x)); out.push(x); }
  return out;
};
/** Per key, the entry `better` picks (b's when a has none). */
const eachKey = (a, b, better) => {
  const out = { ...(obj(a) || {}) };
  for (const [k, v] of Object.entries(obj(b) || {})) out[k] = k in out ? better(out[k], v) : v;
  return out;
};
const maxNumbers = (a, b) => eachKey(a, b, (x, y) => (typeof x === "number" && typeof y === "number" ? Math.max(x, y) : x));

/** Fishing's round (fishing.js roundOf: today's turns in the pond) from two copies: the later day's; the same day's
 * are joined, so a word answered right on either has had its turn, and one missed on either still waits (missed
 * wins over answered: it comes back once more rather than being skipped). */
function joinRounds(x, y) {
  if (!x || !y) return x || y;
  const dx = typeof x.day === "string" ? x.day : "";
  const dy = typeof y.day === "string" ? y.day : "";
  if (dx !== dy) return dy > dx ? y : x;
  const miss = new Map();
  for (const m of [...(Array.isArray(x.miss) ? x.miss : []), ...(Array.isArray(y.miss) ? y.miss : [])]) {
    if (!obj(m) || typeof m.u !== "string") continue;
    const had = miss.get(m.u);
    miss.set(m.u, { u: m.u, c: Math.max(num(had && had.c), num(m.c)), at: Math.max(num(had && had.at), num(m.at)) });
  }
  return { day: dx, n: Math.max(num(x.n), num(y.n)), done: union(x.done, y.done).filter((u) => typeof u === "string" && !miss.has(u)), miss: [...miss.values()] };
}

/** The farm (farm.js, prototype "farm": its field, plants, seeds and barn): the one changed later, whole, as the home's
 * layout (each farm action stamps `at`); but a plant both copies have (the same crop, planted the same day) keeps the
 * higher maturity (`m`, and `days` with it): growth comes from studying on any device and isn't stamped (farm.js grow). */
function joinFarm(x, y) {
  x = obj(x);
  y = obj(y);
  if (!x || !y) return x || y;
  // Which farm: the one further along (fence sections, upgrade levels, the Cropdex: none of them ever go down), and only
  // between equals the one changed later. The later one alone let a fresh or old farm that had merely been opened (the
  // day's seeds stamp `at`) replace a grown one, whole (the owner, 2026-11-30: "my farm reset", 9 empty plots).
  const [win, other] = fartherFarm(y, x) ? [y, x] : [x, y];
  const out = { ...win };
  // ...and what only grows is kept at its best from both.
  out.fence = Math.max(num(x.fence), num(y.fence));
  if (obj(x.up) || obj(y.up)) out.up = maxNumbers(x.up, y.up);
  if (obj(x.dex) || obj(y.dex)) out.dex = maxNumbers(x.dex, y.dex);
  const plots = obj(win.plots), theirs = obj(other.plots);
  if (!plots || !theirs) return out;
  const grown = {};
  for (const [k, p] of Object.entries(plots)) {
    const q = obj(theirs[k]);
    const same = obj(p) && q && q.crop === p.crop && num(q.planted) === num(p.planted);
    grown[k] = same && num(q.m) > num(p.m) ? { ...p, m: q.m, days: num(q.days) > num(p.days) ? q.days : p.days } : p;
  }
  return { ...out, plots: grown };
}
/** Is farm `a` further along than farm `b`? By what never goes down, in this order: the field's size (fence sections),
 * then the buildings (upgrade levels), then the Cropdex; only between equals, the one changed later. What is stored
 * (seeds, the barn, honey) never counts: a farm whose crops were sold or used is no less a farm (the main chat,
 * 2026-11-30: "weigh field size and buildings first, then the rest"). */
function fartherFarm(a, b) {
  const sum = (o) => Object.values(obj(o) || {}).reduce((s, v) => s + num(v), 0);
  for (const [p, q] of [[num(a.fence), num(b.fence)], [sum(a.up), sum(b.up)], [sum(a.dex), sum(b.dex)], [num(a.at), num(b.at)]]) {
    if (p !== q) return p > q;
  }
  return false;
}

/** The Muffles' quests (quests.js: {done: {arc: [steps collected, day]}, on: {arc: {s, b, at, best}}}): of each arc,
 * the copy further along (more steps collected; the same, the later day), and a quest on the go only if it is that
 * arc's next step (said yes on both: the one said yes to first). So a quest collected on either is never paid twice. */
function joinQuests(x, y) {
  x = obj(x);
  y = obj(y);
  if (!x || !y) return x || y;
  const done = eachKey(obj(x.done), obj(y.done), (p, q) => {
    if (!Array.isArray(p)) return q;
    if (!Array.isArray(q)) return p;
    return num(q[0]) > num(p[0]) || (num(q[0]) === num(p[0]) && num(q[1]) > num(p[1])) ? q : p;
  });
  const onX = obj(x.on) || {}, onY = obj(y.on) || {};
  const on = {};
  for (const k of new Set([...Object.keys(onX), ...Object.keys(onY)])) {
    const next = Array.isArray(done[k]) ? num(done[k][0]) : 0;
    const picks = [obj(onX[k]), obj(onY[k])].filter((o) => o && num(o.s) === next);
    if (picks.length) on[k] = picks.reduce((p, q) => (num(q.at) < num(p.at) ? q : p));
  }
  return { done, on };
}

/** The home's layout (home.js: where the creature has put the decorations): the one changed later, whole. */
function joinHome(x, y) {
  x = obj(x);
  y = obj(y);
  if (!x || !y) return x || y;
  return num(y.at) > num(x.at) ? y : x;
}

/** Today's count of something (idle.gemBuys: gems bought with glow today) from two copies: the later day's; the same
 * day's, the higher (so a gem bought on either device keeps the next one at the doubled price). */
function joinDayCount(x, y) {
  x = obj(x);
  y = obj(y);
  if (!x || !y) return x || y;
  const dx = typeof x.day === "string" ? x.day : "";
  const dy = typeof y.day === "string" ? y.day : "";
  if (dx !== dy) return dy > dx ? y : x;
  return { day: dx, n: Math.max(num(x.n), num(y.n)) };
}

/** Two copies played apart, made into one. The one further along (more XP) is the base; the other adds to it. */
export function combine(mine, theirs) {
  mine = settle(clone(mine));
  theirs = settle(clone(theirs));
  const theirsFirst = num(theirs.xp) > num(mine.xp) || (num(theirs.xp) === num(mine.xp) && num(theirs.updated_at) > num(mine.updated_at));
  const [a, b] = theirsFirst ? [theirs, mine] : [mine, theirs];
  const out = a;

  // Clocks: the merged copy has seen everything both had, and is newer than either (so each side takes it, even
  // two saves from before the clocks).
  out.clock = eachKey(a.clock, b.clock, (x, y) => Math.max(num(x), num(y)));
  out.clock[UNCLAIMED] = num(out.clock[UNCLAIMED]) + 1;
  // XP, coins, gems: per device, the most it earned and the most it spent, added up.
  const tally = {};
  for (const k of COUNTERS) {
    tally[k] = eachKey(a.tally[k], b.tally[k], (x, y) => [Math.max(num(x[0]), num(y[0])), Math.max(num(x[1]), num(y[1]))]);
    out[k] = Math.max(0, total(tally[k]));
  }
  out.tally = tally;

  // The garden. Releasing a creature starts the garden over (and is kept): the copy that has released more is the
  // later garden. Otherwise each plot keeps the bigger building; a plot opened on either stays open.
  const ga = obj(a.idle);
  const gb = obj(b.idle);
  const released = union(ga && ga.released, gb && gb.released);
  const gone = new Set(released.map(seedOf).filter((s) => s !== null));
  let gardenOfB = false; // whose garden (and so whose glow) the combined game keeps
  if (gb && !ga) { out.idle = gb; gardenOfB = true; }
  else if (ga && gb) {
    const ra = Array.isArray(ga.released) ? ga.released.length : 0;
    const rb = Array.isArray(gb.released) ? gb.released.length : 0;
    if (rb > ra) { out.idle = gb; gardenOfB = true; }
    else if (ra === rb) {
      const pa = Array.isArray(ga.plots) ? ga.plots : [];
      const pb = Array.isArray(gb.plots) ? gb.plots : [];
      const plots = [];
      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const x = obj(pa[i]);
        const y = obj(pb[i]);
        const p = !x ? y : !y ? x : num(y.tier) > num(x.tier) ? y : x;
        plots.push({ ...p, open: !!((x && x.open) || (y && y.open)) });
      }
      ga.plots = plots;
      for (const k of ["stardust", "badgesPaid", "raidsPaid", "leaguePaid"]) if (k in ga || k in gb) ga[k] = Math.max(num(ga[k]), num(gb[k]));
      for (const k of ["goalDay", "cardsDay"]) if (typeof gb[k] === "string" && !(typeof ga[k] === "string" && ga[k] >= gb[k])) ga[k] = gb[k];
      if ("bloom" in ga || "bloom" in gb) ga.bloom = !!(ga.bloom || gb.bloom);
    }
    out.idle.released = released;
    const keyed = union(ga.keyed, gb.keyed); // (the farm: building kinds opened with a key, kept from both)
    if (keyed.length) out.idle.keyed = keyed;
    const buys = joinDayCount(ga.gemBuys, gb.gemBuys);
    if (buys) out.idle.gemBuys = buys;
  }

  // Gifts from the creator (gifts.js): every one either copy has had. Their coins, gems and XP are in the tally
  // under the gift's own key, their items and creatures in the lists joined below; glow is the garden's, so the
  // glow of a gift that the copy whose garden was kept had not had yet is added here.
  const giftsA = cleanGifts(a.gifts);
  const giftsB = cleanGifts(b.gifts);
  if (Object.keys(giftsA).length || Object.keys(giftsB).length) {
    const kept = gardenOfB ? giftsB : giftsA;
    const other = gardenOfB ? giftsA : giftsB;
    let glow = 0;
    for (const [id, n] of Object.entries(other)) if (!(id in kept)) glow += n;
    if (glow && obj(out.idle)) out.idle.glow = Math.max(0, num(out.idle.glow) + glow);
    out.gifts = { ...other, ...kept };
  }

  // Creatures: every one hatched on either copy, the more grown copy of each, none that was released.
  const roster = [];
  const at = new Map();
  for (const c of [...rosterOf(a), ...rosterOf(b)]) {
    const seed = seedOf(c);
    if (seed === null || gone.has(seed)) continue;
    if (!at.has(seed)) { at.set(seed, roster.length); roster.push(c); continue; }
    const i = at.get(seed);
    // (its last meal, idle.js hunger: the later of the two, whichever copy is kept)
    const fed = Math.max(num(c.fedAt), num(roster[i].fedAt));
    const tf = Math.max(num(c.tf), num(roster[i].tf)); // (talents.js: an egg's lowest roll, raised on either copy)
    const wins = [num(c.cw), num(roster[i].cw)].filter((x) => x > 0), worn = [c, roster[i]].find((x) => typeof x.halo === "string"); // (halo.js: beaten the Word Collector on either copy, the earlier time; and its letters)
    if (num(c.growth) > num(roster[i].growth)) roster[i] = c;
    if (fed > 0) roster[i] = { ...roster[i], fedAt: fed };
    if (tf > 0) roster[i] = { ...roster[i], tf };
    if (wins.length) roster[i] = { ...roster[i], cw: Math.min(...wins) };
    if (worn && typeof roster[i].halo !== "string") roster[i] = { ...roster[i], halo: worn.halo };
  }
  if (roster.length) {
    const was = seedOf(rosterOf(a)[num(a.active)] || rosterOf(a)[0]);
    out.roster = roster;
    out.active = Math.max(0, roster.findIndex((c) => c.seed === was));
    delete out.creature;
  }

  // Gym leaders: the most beaten, and the most wins against each.
  const gymA = obj(a.gyms) || {};
  const gymB = obj(b.gyms) || {};
  out.gyms = { ...gymA, beaten: Math.max(num(gymA.beaten), num(gymB.beaten)), wins: maxNumbers(gymA.wins, gymB.wins) };

  // The battle party (battle.js partySeeds): the one chosen later. (Seeds of creatures not there are skipped on use.)
  const partyA = obj(a.party);
  const partyB = obj(b.party);
  if (partyB && (!partyA || num(partyB.at) > num(partyA.at))) out.party = partyB;
  // The Auto aim / Manual aim switch (rules.js aimStyle): the one chosen later.
  const aimA = obj(a.aim), aimB = obj(b.aim);
  if (aimB && (!aimA || num(aimB.at) > num(aimA.at))) out.aim = aimB;
  // "Hear answers in a sentence" (answersay.js `say`): the one chosen later.
  const sayA = obj(a.say), sayB = obj(b.say);
  if (sayB && (!sayA || num(sayB.at) > num(sayA.at))) out.say = sayB;

  // The back of the battle cards (cardbacks.js `cardBack`): the one chosen later.
  const backA = obj(a.cardBack), backB = obj(b.cardBack);
  if (backB && (!backA || num(backB.at) > num(backA.at))) out.cardBack = backB;

  // Adventure's saved run (adventure.js cleanRun, saved at a Waystone; an ended run leaves {v: 1, over: true, at}): a run
  // isn't joined, the newer one is kept, so a run ended on one device doesn't come back from an older copy.
  const runOf = (v) => (obj(v) && v.v === 1 ? v : null);
  const runA = runOf(a.advRun), runB = runOf(b.advRun);
  if (runA || runB) out.advRun = !runA ? runB : !runB ? runA : num(runB.at) > num(runA.at) ? runB : runA;

  // The Item book (advbook.js): what either copy has found, the higher count of each.
  const bookA = obj(a.adventure), bookB = obj(b.adventure);
  if (bookA && bookB) {
    const book = { ...bookA };
    for (const k of ["items", "relics", "chains"]) if (obj(bookA[k]) || obj(bookB[k])) book[k] = maxNumbers(bookA[k], bookB[k]);
    for (const k of ["runs", "wins", "best", "at"]) if (k in bookA || k in bookB) book[k] = Math.max(num(bookA[k]), num(bookB[k]));
    if (obj(bookA.seen) || obj(bookB.seen)) book.seen = { ...(obj(bookB.seen) || {}), ...(obj(bookA.seen) || {}) };
    out.adventure = book;
  } else if (bookB) out.adventure = bookB;

  // Things owned or earned once: kept from both.
  for (const k of ["owned", "attacks", "badges", "tags", "glyphSeen", "scenes", "trophySeen", "advFlags"]) out[k] = union(a[k], b[k]); // (scenes: intro.js, each plays once; trophySeen: the badge case, trophyshelf.js; advFlags: what Adventure runs did, for the Muffles' lines, advlore.js)
  out.stats = maxNumbers(a.stats, b.stats);
  for (const k of ["best_streak", "known", "glyphReached"]) out[k] = Math.max(num(a[k]), num(b[k])); // (glyphReached: the glyph's chapters, kept)
  if (typeof b.last_complete === "string" && (typeof a.last_complete !== "string" || b.last_complete > a.last_complete
      || (b.last_complete === a.last_complete && num(b.streak) > num(a.streak)))) {
    out.last_complete = b.last_complete;
    out.streak = num(b.streak);
  }
  // The flashcard streak as the game keeps it (one streak, rules.js cleanFlame): the days streak freezes covered on
  // either copy (a freeze spent on one device stays spent), and the higher of the days and of the best.
  const flameA = obj(a.flame);
  const flameB = obj(b.flame);
  if (flameA || flameB) {
    const frozen = [...new Set([...(Array.isArray(flameA && flameA.frozen) ? flameA.frozen : []), ...(Array.isArray(flameB && flameB.frozen) ? flameB.frozen : [])]
      .filter((d) => Number.isInteger(d) && d > 0))].sort((x, y) => x - y).slice(-120);
    out.flame = { days: Math.max(num(flameA && flameA.days), num(flameB && flameB.days)), best: Math.max(num(flameA && flameA.best), num(flameB && flameB.best)), frozen };
  }
  // Each word's place in the battles' review: the copy that has been answered more.
  const answered = (e) => (Array.isArray(e) ? num(e[2]) + num(e[3]) : -1);
  out.review = eachKey(a.review, b.review, (x, y) => (answered(y) > answered(x) ? y : x));
  const fought = (r) => (obj(r) ? num(r.wins) + num(r.losses) : -1);
  out.rivals = eachKey(a.rivals, b.rivals, (x, y) => (fought(y) > fought(x) ? y : x));
  out.reading = eachKey(a.reading, b.reading, (x) => x);
  const fa = obj(a.finished) || {};
  const fb = obj(b.finished) || {};
  out.finished = { ...fa };
  for (const k of new Set([...Object.keys(fa), ...Object.keys(fb)])) out.finished[k] = union(fa[k], fb[k]);
  // Fishing: which words have had their turn in the pond today, joined, and the rods of both (the rest of fishing
  // is the base copy's).
  const fishA = obj(a.fishing);
  const fishB = obj(b.fishing);
  if (fishA && fishB) {
    const round = joinRounds(obj(fishA.round), obj(fishB.round));
    if (round) fishA.round = round;
    // Rods are an upgrade path: every rod either copy owns is kept, and the better of the two rods in use.
    if (Array.isArray(fishA.rods) || Array.isArray(fishB.rods)) {
      const whole = (v) => (Array.isArray(v) ? v : []).filter((r) => Number.isInteger(r) && r >= 0);
      fishA.rods = [...new Set([...whole(fishA.rods), ...whole(fishB.rods)])].sort((x, y) => x - y);
      fishA.rod = Math.max(num(fishA.rod), num(fishB.rod));
    }
  }
  const home = joinHome(a.home, b.home);
  if (home) out.home = home;
  const quests = joinQuests(a.quests, b.quests);
  if (quests) out.quests = quests;
  const farm = joinFarm(a.farm, b.farm);
  if (farm) out.farm = farm;
  // Daily stamps (stamps.js, prototype "daily_stamps"): the days stamped on either copy (a day stamped on both is one
  // stamp), and the later last stamp (the latest time seen is each device's own, never joined: stamps.js). Keepsake
  // chests (chests.js): opened on either copy; one opened on both keeps the earlier opening (what it gave went into
  // `owned` on both, already joined; its roll is fixed by its name, so both gave the same thing).
  const stA = obj(a.stamps);
  const stB = obj(b.stamps);
  if (stA || stB) {
    const days = (st) => (st && Array.isArray(st.days) ? st.days : []).filter((d) => Number.isInteger(d) && d > 0);
    out.stamps = { days: [...new Set([...days(stA), ...days(stB)])].sort((x, y) => x - y).slice(-400),
      at: Math.max(num(stA && stA.at), num(stB && stB.at)) };
  }
  const chA = obj(a.chests);
  const chB = obj(b.chests);
  if (chA || chB) {
    const opened = { ...(obj(chA && chA.opened) || {}) };
    for (const [k, e] of Object.entries(obj(chB && chB.opened) || {})) if (obj(e) && (!obj(opened[k]) || num(e.t) < num(opened[k].t))) opened[k] = e;
    out.chests = { ...(chA || {}), opened };
  }
  // The memory calls record after its one-time reset (rules.normalize, callsReset): a copy from before the reset never
  // brings its old misses back; of two copies after it (both started from empty), the one with more checks in it.
  const ra = num(a.callsReset) === 1, rb = num(b.callsReset) === 1;
  if (ra || rb) {
    const calls = (s) => (typeof s.calls === "string" ? s.calls : "");
    out.calls = ra && rb ? (calls(b).length > calls(a).length ? calls(b) : calls(a)) : calls(ra ? a : b);
    out.callsReset = 1;
  }
  out.updated_at = Math.max(num(a.updated_at), num(b.updated_at));
  return out;
}
