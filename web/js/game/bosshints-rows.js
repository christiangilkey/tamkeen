// What the boss hints say and look at, a row for each guardian (prototype boss_hints; when a line comes: bosshints.js; the
// mini bosses' rows: bosshints-minis.js). Pure. The texts are English, for t(). A row must be true of the fight's own code,
// whatever moves the player has: tests/js/bosshints*.test.mjs play each fight, once lost and once doing it right.
//   before, word            what the worn picture on the way there shows (its slab: bosshints.js SLABS) and its word (advworldwords.js)
//   rumour                  what the Muffle by the road says of it (advworld.js, the wayfarer)
//   start, steps, turn, steps2, lost, found   the lines, plainer from step to step
//   part(f)          0, or 1 once its second half has changed the rule
//   open(f, m, a)    it is open to attack now. `m`: the player
//   weak(f, m, a)    a blow now hardly counts
//   after(f, e, was, a)   what an event says of the trick: 1 it went right, -1 wrong, 0 nothing. Also asked once a step with {}
//   use(a, f, m)     where to go now: [{x, y, r, thing, still, at}]. `thing`: something real that stands in a place and that one
//                    could miss; only that is lit and pointed at (Chris, 2026-12-30: "if it's not necessary for a fight, then
//                    don't put in the arrows"). None: bare ground, the boss itself, a spot that moves with somebody. `still`: lit, no arrow.
//                    When and how long: bosshints-arrow.js
//   text(key, a, f)  a line that depends on the fight (null: the row's own)
import { wetAt } from "./advboss-tide.js";
import { readyVents } from "./advboss-ifrit.js";
import { PAGE, gapAt, laneAt, onClean, onPage } from "./advboss-page.js";
import { PIECES, sideOf } from "./advboss-static.js";

const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const nearest = (list, m) => list.slice().sort((p, q) => far(p, m) - far(q, m))[0] || null;

/** The Word Collector's tricks (advboss-collector.js TRICKS): the second step where a trick is his own, the third, and whose it was. */
const TRICK_STEPS = {
  tide_leviathan: ["", "Stand where there is no ink. When he leaps, step out of the circle!", "The Tide leviathan"],
  silat: ["", "He wrote down your last attack. Use another one!", "The Si'lat"],
  ifrit: ["", "He walks after you. Lead him over a well of cold ink!", "The Ifrit"],
  marid: ["", "Get one of the standing pens between you and him!", "The Marid"],
  geode_warden: ["", "The ink rises over the floor. Get into one of the lights!", "The Geode warden"],
  nasnas: ["", "He puts a jar down behind you. When he runs at it, step aside!", "The Nasnas"],
  blank_page: ["", "Step out of the circle, then back into the gap. Strike from there!", "Blank Page"],
  mumbler: ["", "He listens for you. Go somewhere else, then strike!", "The Mumbler"],
  static: ["", "His coat is loose on one side. Strike him from that side!", "Static"],
  own_jar: ["He put a full jar down beside him.", "Break the jar he put down!"],
  own_pen: ["The pen he throws sticks in the floor.", "Step off the line of his pen. Then take the pen out of the floor!"],
  own_flood: ["The ink leaves one spot clear.", "Get to the one clear spot before the ink comes!"],
};
export const GUARDIAN_HINTS = {
  tide_leviathan: {
    name: "The Tide leviathan", word: "sand",
    before: "A worn picture: a great sea beast on dry sand, out of the water. Someone small stands close by.",
    rumour: "My cousin saw the great fish once. It lay on the sand, and it was quite still.",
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
      if (!s || !(s.set || s.isle) || !m || f.show.tide !== "swim" || dry(m.x, m.y)) return [];
      for (let r = 16; r <= 150; r += 10) for (let k = 0; k < 16; k++) {
        const x = m.x + Math.cos(k * 0.3927) * r, y = m.y + Math.sin(k * 0.3927) * r;
        if (![[0, 0], [14, 0], [-14, 0], [0, 12], [0, -12]].every(([p, q]) => dry(x + p, y + q) && a.ground.canStand(a.map, x + p, y + q, { type: m.type, species: m.species }))) continue;
        return [{ x: Math.round(x), y: Math.round(y), r: 20, thing: "dry sand" }];
      }
      return [];
    },
  },
  geode_warden: {
    name: "The Geode warden", word: "light",
    before: "A worn picture: someone small, safe in a ring of light. The rest is dark.",
    rumour: "When the cave goes dark, run to a light. The old miners always did.",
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
      if (f.show.geode === "curls" && s.after) return [{ x: s.after.x, y: s.after.y, r: 30, thing: "fallen light" }];
      const dark = a.zones.some((z) => z.foe === f.id && z.move === "geode_dark" && !z.landed);
      const l = all.filter((q) => !q.going).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
      return l ? [{ x: l.x, y: l.y, r: 28, thing: "fallen light", still: !dark && s.atMark == null }] : []; // (lit as soon as one lies there; the arrow only as the dark comes)
    },
  },
  mumbler: {
    name: "The Mumbler", word: "name",
    before: "A worn picture: a big ear listens one way. Small footprints lead off the other way.",
    rumour: "Hush! It has no eyes. But when you strike, it hears where you are.",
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
    /** Where to go after a blow it has heard: round it, out of its hearing. Later on the hanging chain nearest to it. */
    use(a, f, m) {
      if (!f.adv.two) {
        if (f.show.free || !f.show.last || f.show.last.ok) return [];
        const g = Math.atan2(m.y - f.y, m.x - f.x), r = Math.max(44, Math.min(70, far(m, f)));
        for (const k of [1.3, -1.3, 1.7, -1.7, 2.2, -2.2]) { const x = Math.round(f.x + Math.cos(g + k) * r), y = Math.round(f.y + Math.sin(g + k) * r); if (a.ground.canStand(a.map, x, y, { type: m.type, species: m.species })) return [{ x, y, r: 20 }]; }
        return [];
      }
      const c = f.adv.two && nearest((f.show.chains || []).filter((q) => q.ready), f); return c ? [{ x: c.x, y: c.y, r: 18, thing: "chain" }] : [];
    },
    text(key, a, f) { return key >= "4" && key <= "6" && !f.adv.chains.some((c) => c.state === "hangs") ? "Keep moving. It hears where you were a moment ago." : null; }, // (no chain left to rattle)
  },
  blank_page: {
    name: "Blank Page", word: "word",
    before: "A worn picture: a page full of writing, and one clean spot. Someone small stands in it.",
    rumour: "I wrote my name on a clean spot there. A moment later it was there twice.",
    start: "It rubs everything out. What can you do with a clean spot?",
    steps: ["Where it rubs the floor out, a white gap stays for a while.", "A blow struck from a white gap counts again.", "Step out of the circle, then back into the gap. Strike from there!"],
    turn: "It lies down, and slaps its folds.",
    steps2: ["The fold it slaps down is clean after.", "A blow struck from the clean fold counts again.", "Step off the fold it lifts. When it is down, step back on it and strike!"],
    lost: "It rubbed you out. Next time, strike from the white gaps it leaves.",
    found: "A blow from a clean spot counts again.",
    part: (f) => (f.adv && f.adv.mode !== "stands" ? 1 : 0),
    open: (f, m) => !!m && (f.adv.mode === "stands" ? !!gapAt(f.adv, m.x, m.y) : f.adv.mode === "lies" && onClean(f, f.adv, m.x, m.y)),
    hold: () => false, // (one may stand on a gap and not know it)
    weak: (f, m) => (f.adv.mode === "stands" ? f.adv.gaps.length > 0 && !gapAt(f.adv, m.x, m.y) : !!f.adv.clean && !onClean(f, f.adv, m.x, m.y)),
    after(f, e, was) { const w = f.show.fresh; if (w && w.echo && w.at !== was.echo) { was.echo = w.at; return 1; } return 0; },
    /** The nearest gap; later on the fold it has just slapped down. */
    use(a, f, m) {
      const s = f.adv;
      if (s.mode === "lies" && !s.clean) { const l = PAGE.lanes[laneAt(f, m.y)]; return onPage(f, m.x, m.y, 8) ? [] : [{ x: Math.round(Math.max(f.x + l.x + 24, Math.min(f.x + l.x + l.w - 24, m.x))), y: Math.round(f.y + l.y), r: 22 }]; } // (off the page it has no fold to slap: onto it)
      if (s.mode === "lies") { const l = s.clean && PAGE.lanes[s.clean.lane]; return l && !onClean(f, s, m.x, m.y) ? [{ x: Math.round(f.x + l.x + l.w / 2), y: Math.round(f.y + l.y), r: 22 }] : []; }
      const g = nearest(s.gaps, m); return g && !gapAt(s, m.x, m.y) ? [{ x: g.x, y: g.y, r: 22 }] : [];
    },
  },
  static: {
    name: "Static", word: "wall",
    before: "A worn picture: a giant made of junk. Someone small strikes its side, and a piece comes off.",
    rumour: "I walked all the way round that heap. It looks different on every side.",
    start: "So much junk on one small spark. Does it all hold?",
    steps: ["Blows on a bare side do little.", "Each piece of junk hangs on its own side.", "Go to a side where a piece still hangs and strike there. Then on to the next!"],
    turn: "The spark is out! It hides in its own scrap.",
    steps2: ["It runs from one piece of scrap to the next.", "Strike it while it hides in a piece, and that piece breaks.", "Watch which piece it slips into. Strike it there, before it runs on!"],
    lost: "Its junk took the blows. Next time, go round it and knock the pieces off one by one.",
    found: "Each piece of junk comes off from its own side.",
    part: (f) => (f.adv && f.adv.mode && f.adv.mode !== "whole" ? 1 : 0),
    open: (f, m) => !!m && (f.adv.mode === "whole" ? f.adv.on.some((p) => p.id === sideOf(f, m.x, m.y)) : !!f.adv.hid),
    hold: (f) => !!f.adv.hid,
    weak(f, m, a) { const v = f.show; return f.adv.mode === "whole" ? !!v.struck && v.struck.bare : f.adv.mode === "spark" && f.adv.lying.length > 0 && !(v.smash && a.inst.time - v.smash.at < 0.05); },
    /** A piece knocked off by a blow from its own side (a bare side wears them down too, only slower); a piece smashed with the spark in it. */
    after(f, e, was) {
      const n = f.adv.lying ? f.adv.lying.length : 0, v = f.show; let q = 0;
      if (f.adv.mode === "whole" && n > (was.n || 0) && v.struck && !v.struck.bare && !v.struck.shown) q = 1;
      if (v.smash && v.smash.at !== was.smash) { was.smash = v.smash.at; q = 1; }
      was.n = n; return q;
    },
    /** The ground beside the piece that hangs loosest; later on the piece it hides in. */
    use(a, f, m) {
      const s = f.adv;
      if (s.mode === "whole") { if (sideOf(f, m.x, m.y) === s.lit) return []; const p = nearest(PIECES.filter((q) => q.id === s.lit).map((q) => ({ x: Math.round(f.x + Math.cos(q.at) * 44), y: Math.round(f.y + Math.sin(q.at) * 44) })), m); return p ? [{ ...p, r: 16 }] : []; }
      const q = s.hid && s.lying.find((o) => o.id === s.hid.id); return q ? [{ x: q.x, y: q.y, r: 22, thing: "piece it hides in" }] : [];
    },
    text(key, a, f) { return key >= "4" && key <= "6" && f.adv.mode === "spark" && !f.adv.lying.length ? "It has nowhere left to hide. Strike it as it stops for breath!" : null; },
  },
  nasnas: {
    name: "The Nasnas", word: "moon",
    before: "A worn picture: two halves of one body. Someone small stands between them, and waits.",
    rumour: "Two halves, and each jumps at the other. Don't stand between them for long!",
    start: "Half here, half there. What if the two halves met?",
    steps: ["It leaps right through the spot where you stand.", "Its other half waits on your far side.", "Stand between the halves. When one leaps, step aside. They crash: strike!"],
    turn: "Now the fog half stays away from you.",
    steps2: ["The other half still leaps at the spot where you stand.", "What if it leaped into the fog half?", "Stand close beside the fog half. When the other leaps, step aside. They crash: strike!"],
    lost: "Its halves stayed apart. Next time, stand between them and step aside as one leaps.",
    found: "When its halves run into each other, it can't fight back for a moment.",
    part: (f) => (f.adv && f.adv.act2 ? 1 : 0),
    open: (f) => f.show.halves === "whole",
    weak: (f) => f.show.halves === "flesh",
    after(f, e, was) {
      if (e.kind === "hit" && e.target === "me" && e.move === "nas_leap") return -1;
      if (f.adv.mode === "whole" && f.adv.at !== was.whole) { was.whole = f.adv.at; return f.adv.shown ? 0 : 1; } // (the showing isn't the player's doing: bossshows.js)
      return 0;
    },
    /** The ground between its two halves; later on the fog half, to stand beside. */
    use(a, f) { const o = !f.adv.act2 && f.adv.mode === "apart" && a.foes.find((q) => q.of === f.id && !q.leave); if (o) return [{ x: Math.round((o.x + f.x) / 2), y: Math.round((o.y + f.y) / 2), r: 24 }]; const b = f.adv.act2 && f.adv.mode === "apart" && a.foes.find((o) => o.of === f.id && !o.leave); return b ? [{ x: Math.round(b.x), y: Math.round(b.y), r: 30 }] : []; },
  },
  word_collector: {
    name: "The Word Collector", word: "word",
    before: "A worn picture: a tall figure with a great pen, and three jars. Someone small stands before him.",
    rumour: "He took the others' tricks, they say. Do you still know what beat them?",
    start: "Three jars, and a trick in each. Have you seen it before?",
    steps: ["He fights with a trick from the open jar. Watch what he puts on the floor.", "It is a trick you can answer.", "Answer the trick, and a word flies home. That is what hurts him most."],
    lost: "He fights with tricks he took. Next time, do what beat each of them before.",
    found: "Each trick you answer sends a word home, and he is weaker for good.",
    part: (f) => Math.max(0, Math.min(2, (f.adv && f.adv.act) || 0)), // (each act is another trick, with the steps from the start)
    open: () => false,
    weak: (f) => !!f.adv.trick,
    after(f, e, was) {
      const n = f.adv.won || 0, l = f.adv.log ? f.adv.log.length : 0; let q = 0;
      if (n > (was.won || 0)) q = 1; else if (l > (was.log || 0) && f.show.over && f.show.over.how === "no") q = -1;
      was.won = n; was.log = l; return q;
    },
    /** What his trick has put down for you. */
    use(a, f, m) {
      const t = f.adv.trick; if (!t) return [];
      const spots = t.wells || t.pens || t.lights || (t.gap ? [t.gap] : t.pen ? [t.pen] : t.side != null ? [{ x: f.x + Math.cos(t.side) * 44, y: f.y + Math.sin(t.side) * 44 }] : t.jar ? a.foes.filter((o) => o.id === t.jar && !o.leave) : []);
      const thing = t.wells ? "ink well" : t.pens || t.pen ? "pen" : t.lights ? "light" : undefined; // (a gap, one of his sides or a jar that walks: nothing that stands in a place)
      return spots.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), r: 20, thing }));
    },
    text(key, a, f) {
      const id = f.adv.tricks && f.adv.tricks[Math.max(0, f.adv.act)], T = TRICK_STEPS[id]; if (!T) return null;
      if (key === "3" || key === "lost") return T[1];
      if (key === "2") return T[0] || ["You know this trick: {0}. What beat it then?", T[2]];
      return null;
    },
  },
  silat: {
    name: "The Si'lat", word: "flower",
    before: "A worn picture: a creature, and the same creature again. Only one of them has a shadow.",
    rumour: "I met myself on the road. The other one had no shadow.",
    start: "She wears your shape. What has she learned from you?",
    steps: ["She knows the attack you use most, and it hurts her less.", "After she sends your attack back, her own face shows for a moment.", "Change your attacks. When her own face shows, strike!"],
    turn: "One of the two is only a bush. Watch them both.",
    steps2: ["The bush keeps still. She can't.", "Thorns come up where she steps, and she has no shadow.", "Strike the one with no shadow!"],
    lost: "She learned your attack. Next time, use different ones, and strike when her own face shows.",
    found: "She has no shadow, and her own face shows after she copies you.",
    part: (f) => (f.adv && f.adv.twoAt ? 1 : 0),
    open: (f) => f.show.silat === "slip",
    weak: (f, m, a) => f.show.silat === "you" && (!f.adv.fav || (!!a.myLast && a.myLast.id === f.adv.fav)),
    /** A blow while her face shows, once each time; of the two, the bush struck. */
    after(f, e, was) {
      const s = f.adv, two = was.mode === "two"; let q = 0;
      if (e.kind === "foe-hit" && e.foe === f.id && s.mode === "slip" && was.shown === "slip" && was.slip !== s.until) { was.slip = s.until; q = 1; }
      if (two && s.mode === "you" && f.show.burst && f.show.burst.at === s.twoAt && f.nextAt > s.twoAt + 1) q = -1;
      if (two && s.mode === "slip") { was.slip = s.until; q = 1; } // (found, of the two)
      if (!e.kind || two) { was.mode = s.mode; was.shown = f.show.silat; }
      return q;
    },
    /** Herself, while her own face shows; of the two of her neither (that is what one has to find out). */
    use: (a, f) => (f.show.silat === "slip" ? [{ x: Math.round(f.x), y: Math.round(f.y), r: 30, up: 84 }] : []),
  },
  ifrit: {
    name: "The Ifrit", word: "fire",
    before: "A worn picture: a giant on fire, and someone small. Where the ground steams, his fire goes out.",
    rumour: "He burns day and night. But where the ground steams, I never saw a flame.",
    start: "He is all fire. What puts out a fire?",
    steps: ["He follows you. Walk past a steam vent, and he steps on it.", "A vent that bursts under him puts his fire out.", "Stand so that a vent lies between you and him. He follows you onto it, and it bursts. Then strike!"],
    turn: "Now he goes round the vents.",
    steps2: ["But he leaps at the spot where you stand.", "What if he came down on a vent?", "Stand on a vent. When the circle shows, step out. He lands on it, and it bursts. Then strike!"],
    lost: "His fire was hardly ever out. Next time, lead him onto the vents.",
    found: "Steam puts his fire out, and then every blow counts for more.",
    part: (f) => (f.adv && f.adv.act2 ? 1 : 0),
    open: (f) => f.show.fire === "out",
    weak: (f) => f.show.fire === "burns",
    /** Put out, but for the first time, which he does by himself; his leap landed on no vent. */
    after(f, e, was) {
      const at = f.show.outAt;
      if (at != null && at !== was.out) { was.out = at; return f.adv.back || was.own ? 1 : ((was.own = true), 0); }
      if (e.kind === "zone" && e.move === "fire_leap" && f.adv.mode === "burns" && !(f.show.vents || []).some((v) => v.boils)) return -1;
      return 0;
    },
    /** The vent nearest to you that is ready. */
    use(a, f, m) { const v = f.adv.mode === "burns" ? readyVents(a, f.adv, m.x, m.y)[0] : null; return v ? [{ x: Math.round(v.x), y: Math.round(v.y), r: 22, thing: "steam vent", still: far(v, f) < 40 }] : []; }, // (no arrow across him while he stands on it)
  },
  marid: {
    name: "The Marid", word: "rain",
    before: "A worn picture: lightning strikes an iron rod and flies back. Someone small stands behind the rod.",
    rumour: "We put up those iron rods long ago. Lightning likes them better than us.",
    start: "He throws lightning. What does lightning look for?",
    steps: ["Look at the iron rods. One of them can catch his bolt.", "A rod between you and him throws the bolt back at him.", "Stand behind an upright rod, in line with him, and wait for his bolt!"],
    turn: "He tears out the rods, and throws them!",
    steps2: ["A rod he throws stays standing where it lands.", "It can catch one more bolt.", "Step aside from the rod he throws. Then get behind it and wait for his bolt!"],
    lost: "His lightning found you. Next time, keep a rod between you and him.",
    found: "A rod between you and him throws his bolt back. That hurts him more than any blow.",
    part: (f) => (f.adv && f.adv.act2 ? 1 : 0),
    open: () => false, // (his own bolt is the blow: there is no moment to strike in)
    hold: () => false,
    weak: () => true,
    /** His bolt thrown back, but for the first, which he throws at a rod by himself; his bolt in you. */
    after(f, e, was) {
      const n = f.adv.back || 0;
      if (n > (was.back || 0)) { was.back = n; return n > 1 ? 1 : 0; }
      return e.kind === "hit" && e.target === "me" && e.move === "marid_bolt" ? -1 : 0;
    },
    /** The nearest rod that stands, and the ground behind it. */
    use(a, f, m) {
      const r = nearest(f.adv.rods.filter((q) => q.state === "up" && far(q, f) > 24), m); if (!r) return [];
      const n = far(r, f) || 1; return [{ x: Math.round(r.x + ((r.x - f.x) / n) * 24), y: Math.round(r.y + ((r.y - f.y) / n) * 24), r: 18, thing: "lightning rod", at: { x: Math.round(r.x), y: Math.round(r.y) } }]; // (`at`: the rod itself, where the sign goes; one stands behind it)
    },
  },
  stone_witness: {
    name: "El Testigo", word: "stone",
    before: "A worn picture: a great stone figure listens. Someone small reads to it from a lit stone.",
    rumour: "It isn't angry. It is only sad that nobody reads to it any more.",
    start: "It has waited here a long time. What is it waiting for?",
    steps: ["One of the old stones round it lights up.", "It wants to hear its old words again.", "Go to the stone that is lit, and read it. Right or wrong, it listens!"],
    turn: "It can't walk any more. Its hands still strike.",
    steps2: ["When its hand comes down, it stays in the ground for a moment.", "There are old words on that hand.", "Step away from its hand. Once it is in the ground, go back and read it!"],
    lost: "Nobody read to it. Next time, go to the stone that lights up.",
    found: "It only wants to hear its old words again. Read them to it.",
    part: (f) => (f.show.still && f.show.still.length >= 2 ? 1 : 0),
    open: () => false, // (reading, not striking, is what it waits for: the writing is lit instead)
    hold: (f) => !!(f.adv && f.adv.bowed),
    weak: () => true,
    after(f, e, was) { const n = (f.adv && f.adv.reads) || 0; if (n > (was.reads || 0)) { was.reads = n; return 1; } return 0; },
    /** The writing that can be read now. */
    use(a, f) { const t = a.things.find((q) => q.kind === "stone" && q.of === f.id && !q.secret && !q.lit); return t ? [{ x: t.x, y: t.y, r: 20, thing: "writing stone" }] : []; },
  },
};
