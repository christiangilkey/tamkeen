// How many reading checks ("reverse cards") a learner meets at each share (prototype reading_share) beside the old
// setting, and how many words are checked in a month with the reading record (reading_schedule). Uses the app's own rules
// (web/js/review/readcheck.js, readsched.js); only the learner is made up. Run: node tools/reading_sim.mjs [runs]
//
// The made-up learner: one session a day of exactly N answers; START words known for a long time in reach on day one and
// one more a day for every ten cards; three known words a week looked up while reading. A word is recognised the first
// time with chance `first`, later with the memory model's own chance for it, and a word missed last time 3 in 4 times.

import { candidates, checkDue, emptyStore, noteAnswer, noteTap } from "../web/js/review/readcheck.js";
import { isOwed, noteReading, owedAfter, readingPlan, readingState } from "../web/js/review/readsched.js";
import { recall } from "../web/js/review/fsrs.js";

const DAY = 86400000, START = 300;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/** One learner for `days` days: {days: checks each day, log: [{uid, day, right, reason}], store, last}. */
export function learner({ n, share = null, raw = "few", schedule = false, days = 28, first = 0.85, seed = 1 }) {
  const rand = rng(seed), words = [], cards = new Map(), store = emptyStore();
  const addWord = () => {
    const uid = `w${words.length}`;
    words.push({ uid, id: uid, text: uid, meaning: "m", sentence: `the ${uid} here` });
    cards.set(uid, { known: true, learning: false, ivl: 21 + Math.floor(rand() * 200) });
  };
  for (let i = 0; i < START; i++) addWord();
  const perDay = [], log = [];
  let owed = 0;  // (share: null is the old setting, `raw`)
  for (let d = 1; d <= days; d++) {
    const now = (20000 + d) * DAY, today = 20000 + d;
    if (rand() < n / 10 % 1) addWord();
    for (let i = 0; i < Math.floor(n / 10); i++) addWord();
    if (rand() < 3 / 7) noteTap(store, `w${Math.floor(rand() * words.length)}`, "", now - 1000);
    let since = 0, count = 0;
    const skip = new Set();
    for (let answered = 1; answered <= n; answered++) {
      since++;
      if (share !== null) owed = owedAfter(owed, share);
      if (answered === n || !(share === null ? checkDue(since, raw) : isOwed(owed, share))) continue;
      const pick = candidates({ words, cards, store, now, skip, withoutSentence: true, plan: schedule ? readingPlan(today) : null })[0];
      if (!pick) continue;
      const uid = pick.word.uid, rec = store.words[uid], state = readingState(rec);
      const p = !rec || !rec.n ? first : rec.run < 0 ? 0.75 : state ? recall(today - state.day, state.s) : 0.9;
      const right = rand() < p;
      since = 0; owed = Math.max(0, owed - 1); count++; skip.add(uid);
      noteAnswer(store, uid, right, now);
      if (schedule) noteReading(store, uid, right, now, today);
      log.push({ uid, day: d, right, reason: pick.reason });
    }
    perDay.push(count);
  }
  return { perDay, log, store, last: 20000 + days };
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Averages over `runs` learners. */
export function average(opts, runs = 200) {
  const all = Array.from({ length: runs }, (_, i) => learner({ ...opts, seed: i + 1 }));
  const days = all[0].perDay.length;
  const times = all.map((r) => { const m = new Map(); for (const x of r.log) m.set(x.uid, [...(m.get(x.uid) || []), x]); return m; });
  const missed = times.flatMap((m) => [...m.values()].flatMap((l) => l.filter((x) => !x.right && x.day <= days - 7).map((x) => l.some((y) => y.day > x.day && y.day <= x.day + 7))));
  return {
    perDay: mean(all.flatMap((r) => r.perDay)), max: Math.max(...all.flatMap((r) => r.perDay)),
    perWeek: mean(all.map((r) => mean(r.perDay) * 7)), daysWith: mean(all.flatMap((r) => r.perDay.map((x) => (x ? 1 : 0)))),
    checks: mean(all.map((r) => r.log.length)), words: mean(times.map((m) => m.size)),
    once: mean(times.map((m) => [...m.values()].filter((l) => l.length === 1).length)),
    twice: mean(times.map((m) => [...m.values()].filter((l) => l.length === 2).length)),
    more: mean(times.map((m) => [...m.values()].filter((l) => l.length > 2).length)),
    due: mean(all.map((r) => r.log.filter((x) => x.reason === "due").length)),
    missedBack: mean(missed.map(Number)),
    overdue: mean(all.map((r) => Object.values(r.store.words).filter((w) => { const s = readingState(w); return s && s.due <= r.last; }).length)),
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  const runs = Number(process.argv[2]) || 200, f = (x, w = 5) => x.toFixed(1).padStart(w);
  const kinds = [["A few (old)", { raw: "few" }], ["More (old)", { raw: "more" }],
    ...[0, 5, 10, 15, 20, 30, 40, 50].map((share) => [`${share}%`, { share, schedule: true }])];
  for (const n of [10, 20, 50]) {
    console.log(`\n${n} normal cards a day: checks a day, a week, most in one day | in 28 days: different words, missed words asked again within a week`);
    for (const [name, k] of kinds) {
      const a = average({ n, ...k }, runs);
      console.log(`${name.padEnd(12)}${f(a.perDay)}${f(a.perWeek, 7)}${String(a.max).padStart(5)}  | ${f(a.words)}  ${Math.round(a.missedBack * 100)}%`);
    }
  }
}
