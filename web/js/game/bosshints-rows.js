// What the boss hints say and look at, a row for each guardian (prototype boss_hints; when a line comes: bosshints.js; the
// mini bosses' rows: bosshints-minis.js). Pure. The texts are English, for t(). A row must be true of the fight's own code,
// whatever moves the player has: tests/js/bosshints*.test.mjs play each fight, once lost and once doing it right.
//   before, word, picture   the worn picture on the way there (bosshints-draw.js PICTURE) and its word (advworldwords.js)
//   start, steps, turn, steps2, lost, found   the lines, plainer from step to step
//   part(f)          0, or 1 once its second half has changed the rule
//   open(f, m, a)    it is open to attack now. `m`: the player
//   weak(f, m, a)    a blow now hardly counts
//   after(f, e, was, a)   what an event says of the trick: 1 it went right, -1 wrong, 0 nothing. Also asked once a step with {}
//   use(a, f, m)     what lies on the ground to be used now: [{x, y, r}], lit softly once a hint was needed
//   text(key, a, f)  a line that depends on the fight (null: the row's own)
import { wetAt } from "./advboss-tide.js";
import { PAGE, gapAt, onClean } from "./advboss-page.js";

const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const nearest = (list, m) => list.slice().sort((p, q) => far(p, m) - far(q, m))[0] || null;

export const GUARDIAN_HINTS = {
  tide_leviathan: {
    name: "The Tide leviathan", word: "sand", picture: "fish",
    before: "A worn picture: a great fish on dry sand. It can't move.",
    start: "The sea carries it. What is it without the water?",
    steps: ["In the water it feels less of every blow.", "It leaps at the spot where you stand. Which ground would hurt it?", "Stand on dry sand. When the circle shows, step out. Then strike!"],
    turn: "The sea is coming in. Look for dry sand!",
    steps2: ["Where it crashed, the sea takes the sand for a while.", "It still leaps at you. Find another dry patch.", "Stand on a dry patch. When the circle shows, step out. Then strike!"],
    lost: "In the water it is strong. Next time, let it leap at you on dry sand, and step out of the circle.",
    found: "Stranded on dry sand, it can't fight back.",
    part: (f) => (f.adv && f.adv.act2 ? 1 : 0),
    open: (f) => f.show.tide === "dry",
    weak: (f) => f.show.tide === "swim",
    /** Its leap came down in the water, at home: wrong. A blow while it lies on the sand: right, once each time it lies there. */
    after(f, e, was) {
      if (e.kind === "zone" && e.move === "lev_leap") return f.adv && f.adv.mode === "swim" ? -1 : 0;
      if (e.kind === "foe-hit" && e.foe === f.id && f.show.tide === "dry" && was.lay !== f.adv.at) { was.lay = f.adv.at; return 1; }
      return 0;
    },
    /** The dry ground nearest to somebody standing in the water. */
    use(a, f, m) {
      const s = f.adv, dry = (x, y) => !wetAt(a, s, x, y);
      if (!s || !s.set || !m || f.show.tide !== "swim" || dry(m.x, m.y)) return [];
      for (let r = 16; r <= 150; r += 10) for (let k = 0; k < 16; k++) {
        const x = m.x + Math.cos(k * 0.3927) * r, y = m.y + Math.sin(k * 0.3927) * r;
        if (![[0, 0], [14, 0], [-14, 0], [0, 12], [0, -12]].every(([p, q]) => dry(x + p, y + q) && a.ground.canStand(a.map, x + p, y + q, { type: m.type, species: m.species }))) continue;
        return [{ x: Math.round(x), y: Math.round(y), r: 20 }];
      }
      return [];
    },
  },
  geode_warden: {
    name: "The Geode warden", word: "light", picture: "ring",
    before: "A worn picture: someone small, safe in a ring of light. The rest is dark.",
    start: "Its shell is hard. But look what falls from it.",
    steps: ["Each crystal that falls leaves a light on the floor.", "When its shell opens, the dark comes out. It stops at the lights.", "Its shell opens: get into a light! If the dark finds nobody, the shell cracks."],
    turn: "Now it wants to put your lights out.",
    steps2: ["It curls up round a light to put it out.", "Curled up, it can be knocked off the light.", "It curls round a light: hit it twice! The light stays, and its shell cracks."],
    lost: "Its dark covers the floor. Next time, get into a light when its shell opens.",
    found: "Its dark stops at the lights. If it finds nobody, the shell cracks.",
    part: (f) => (f.adv && f.adv.act2 ? 1 : 0),
    open: (f) => f.show.geode === "curls",
    weak: (f) => !!f.adv && f.adv.off < 3 && f.show.geode !== "curls",
    after(f, e, was) { // (its shell cracks by two as the dark finds nobody, by one as it is knocked off a light)
      if (e.kind === "hit" && e.target === "me" && e.move === "geode_dark") return -1;
      const c = f.show.crack; if (c && c.at !== was.crack) { was.crack = c.at; return 1; }
      return 0;
    },
    /** The lights that lie there: as the dark comes the nearest one, as it curls up the one it is on. */
    use(a, f, m) {
      const s = f.adv, all = s ? s.lights : [];
      if (!m || !all.length) return [];
      if (f.show.geode === "curls" && s.after) return [{ x: s.after.x, y: s.after.y, r: 30 }];
      if (!a.zones.some((z) => z.foe === f.id && z.move === "geode_dark" && !z.landed)) return [];
      const l = all.filter((q) => !q.going).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
      return l ? [{ x: l.x, y: l.y, r: 28 }] : [];
    },
  },
  mumbler: {
    name: "The Mumbler", word: "name", picture: "ear",
    before: "A worn picture: an ear, and a big hand coming down. Whoever made the noise is gone.",
    start: "It has no eyes. How does it find you?",
    steps: ["It strikes at the place where it heard you.", "Your blow counts for more while it listens somewhere else.", "Strike, walk a few steps, then strike with another attack."],
    turn: "Now it hears your steps too.",
    steps2: ["Chains hang here. They rattle when you brush past.", "A chain that rattles close to its ears hurts it.", "Let it come close to a hanging chain. Then brush past that chain!"],
    lost: "It heard where you were. Next time, strike, then move at once.",
    found: "It can't see you. A blow from where it isn't listening counts for more.",
    part: (f) => (f.adv && f.adv.two ? 1 : 0),
    open: (f) => !!f.show.free,
    hold: () => false,
    weak: (f) => !!f.show.last && !f.show.last.ok,
    /** Two blows running that it never heard. Later on: a chain in its ears. */
    after(f, e, was) {
      const v = f.show, l = v.last;
      if (v.ache && v.ache.at !== was.ache) { was.ache = v.ache.at; return 1; }
      if (f.adv.two || !l || l.at === was.last) return 0;
      was.last = l.at; was.ok = l.ok ? (was.ok || 0) + 1 : 0;
      if (was.ok < 2) return 0;
      was.ok = 0; return 1;
    },
    /** The hanging chain nearest to it. */
    use(a, f) { const c = f.adv.two && nearest((f.show.chains || []).filter((q) => q.ready), f); return c ? [{ x: c.x, y: c.y, r: 18 }] : []; },
    text(key, a, f) { return key >= "4" && key <= "6" && !f.adv.chains.some((c) => c.state === "hangs") ? "Keep moving. It hears where you were a moment ago." : null; }, // (no chain left to rattle)
  },
  blank_page: {
    name: "Blank Page", word: "word", picture: "page",
    before: "A worn picture: a long sheet, and one clean spot on it. Someone stands there and writes.",
    start: "It rubs everything out. What can you do with a clean spot?",
    steps: ["Where it rubs the floor out, a white gap stays for a while.", "A blow struck from a white gap counts again.", "Step out of the circle, then back into the gap. Strike from there!"],
    turn: "It lies down, and slaps its folds.",
    steps2: ["The fold it slaps down is clean after.", "A blow struck from the clean fold counts again.", "Step off the fold it lifts. When it is down, step back on it and strike!"],
    lost: "It rubbed you out. Next time, strike from the white gaps it leaves.",
    found: "A blow from a clean spot counts again.",
    part: (f) => (f.adv && f.adv.mode !== "stands" ? 1 : 0),
    open: (f, m) => !!m && (f.adv.mode === "stands" ? !!gapAt(f.adv, m.x, m.y) : f.adv.mode === "lies" && onClean(f, f.adv, m.x, m.y)),
    weak: (f, m) => (f.adv.mode === "stands" ? f.adv.gaps.length > 0 && !gapAt(f.adv, m.x, m.y) : !!f.adv.clean && !onClean(f, f.adv, m.x, m.y)),
    after(f, e, was) { const w = f.show.fresh; if (w && w.echo && w.at !== was.echo) { was.echo = w.at; return 1; } return 0; },
    /** The nearest gap; later on the fold it has just slapped down. */
    use(a, f, m) {
      const s = f.adv;
      if (s.mode === "lies") { const l = s.clean && PAGE.lanes[s.clean.lane]; return l && !onClean(f, s, m.x, m.y) ? [{ x: Math.round(f.x + l.x + l.w / 2), y: Math.round(f.y + l.y), r: 22 }] : []; }
      const g = nearest(s.gaps, m); return g && !gapAt(s, m.x, m.y) ? [{ x: g.x, y: g.y, r: 22 }] : [];
    },
  },
};
