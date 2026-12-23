// How many reading checks ("reverse cards") a learner meets, before and after the prototypes reading_gap, reading_short
// and reading_schedule, and how the reading record spreads words over a month. Uses the app's own rules
// (web/js/review/readcheck.js, readsched.js); only the learner is made up. Run: node tools/reading_sim.mjs [runs]
//
// The made-up learner: one session a day of exactly N answers; START words known for a long time in reach on day one and
// one more a day for every ten cards; three known words a week looked up while reading. A word is recognised the first
// time with chance `first`, later with the memory model's own chance for it, and a word missed last time 3 in 4 times.

import { candidates, emptyStore, noteAnswer, noteTap } from "../web/js/review/readcheck.js";
import { noteReading, readPace, readingPlan, readingState, runAfter, slotNow } from "../web/js/review/readsched.js";
import { recall } from "../web/js/review/fsrs.js";

const DAY = 86400000, START = 300;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/** One learner for `days` days: {days: checks each day, log: [{uid, day, right, reason}], store, last}. */
export function learner({ n, raw, gaps = false, short = false, schedule = false, days = 28, first = 0.85, seed = 1 }) {
  const rand = rng(seed), words = [], cards = new Map(), store = emptyStore(), pace = readPace(null);
  const addWord = () => {
    const uid = `w${words.length}`;
    words.push({ uid, id: uid, text: uid, meaning: "m", sentence: `the ${uid} here` });
    cards.set(uid, { known: true, learning: false, ivl: 21 + Math.floor(rand() * 200) });
  };
  for (let i = 0; i < START; i++) addWord();
  const perDay = [], log = [];
  for (let d = 1; d <= days; d++) {
    const now = (20000 + d) * DAY, today = 20000 + d;
    if (rand() < n / 10 % 1) addWord();
    for (let i = 0; i < Math.floor(n / 10); i++) addWord();
    if (rand() < 3 / 7) noteTap(store, `w${Math.floor(rand() * words.length)}`, "", now - 1000);
    let since = gaps ? pace.since : 0, shown = false, count = 0;
    const skip = new Set();
    for (let answered = 1; answered <= n; answered++) {
      since++;
      const left = n - answered;
      const why = left ? slotNow({ raw, since, answered, left, shown, pace, today, gaps, short }) : "";
      if (!why) continue;
      const pick = candidates({ words, cards, store, now, skip, withoutSentence: true, plan: schedule ? readingPlan(today) : null })[0];
      if (!pick) continue;
      const uid = pick.word.uid, rec = store.words[uid], state = readingState(rec);
      const p = !rec || !rec.n ? first : rec.run < 0 ? 0.75 : state ? recall(today - state.day, state.s) : 0.9;
      const right = rand() < p;
      since = 0; shown = true; count++; skip.add(uid);
      if (why === "short") pace.short = today;
      noteAnswer(store, uid, right, now);
      if (schedule) noteReading(store, uid, right, now, today);
      if (gaps) pace.run = runAfter(pace.run, right);
      log.push({ uid, day: d, right, reason: pick.reason });
    }
    pace.since = since;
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
  const runs = Number(process.argv[2]) || 200, f = (x) => x.toFixed(1).padStart(5);
  const kinds = { "as today": {}, "gap": { gaps: true }, "short": { short: true }, "gap+short": { gaps: true, short: true }, "all three": { gaps: true, short: true, schedule: true } };
  for (const first of [0.85, 0.6]) {
    console.log(`\nChecks a day / a week (most in one day), a new word recognised ${Math.round(first * 100)}% of the time`);
    console.log("cards setting " + Object.keys(kinds).map((k) => k.padStart(18)).join(""));
    for (const n of [5, 10, 20, 50]) for (const raw of ["off", "few", "more"]) {
      console.log(`${String(n).padStart(4)}  ${raw.padEnd(7)} ` + Object.values(kinds).map((k) => { const a = average({ n, raw, first, ...k }, runs); return `${f(a.perDay)}/${f(a.perWeek)} (${a.max})`.padStart(18); }).join(""));
    }
  }
  console.log("\nA month (28 days) of words, gap and short on: without the reading record, then with it");
  for (const n of [10, 20, 50]) for (const raw of ["few", "more"]) for (const schedule of [false, true]) {
    const a = average({ n, raw, gaps: true, short: true, schedule }, runs);
    console.log(`${String(n).padStart(4)}  ${raw} ${schedule ? "with   " : "without"} checks${f(a.checks)} words${f(a.words)} (once${f(a.once)}, twice${f(a.twice)}, more${f(a.more)}) from the record${f(a.due)} | missed words asked again within a week ${Math.round(a.missedBack * 100)}% | due and waiting at the end${f(a.overdue)}`);
  }
}
