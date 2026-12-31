// Filling in the grammar notes of cards (prototype "grammar_notes"): one card, a new card by itself, or many at once.
// Wiktionary first (grammarwiki.js: this device's own file, free, no internet), then, if the learner wants it, their AI for
// what is missing (grammarai.js). What a person typed is never touched, and nothing here writes `notes`.
//
// Many cards: a run is kept in localStorage (RUN_KEY) after every step, so it can be paused, stopped, and goes on by itself
// the next time the app opens (resumeRun). One request at a time, GRAMMAR_CHUNK cards each; a busy or missing connection
// is tried again a few times, then the cards are kept as "didn't work", to try again with a tap.
//
// The paid plan (branch pro-plan) needs nothing here: its requests go through define-service.js askAi like any other. For
// the words on the screen, definerConfig() may say `plan: true` (then "from your allowance" instead of a price).

import { feature } from "./prototype.js";
import { GRAMMAR_CHUNK, askItem, dictionarySays, estimateTokens, grammarPrompt, readGrammar } from "./grammarai.js";
import { fillable, lacksNotes, wikiNotes } from "./grammarwiki.js";
import { notesOf, refill, storeNotes } from "./lexicon/grammarrecord.js";
import { kindOf } from "./lexicon/grammarfacts.js";
import { inPicks } from "./review/folderpicks.js";
import { langInfo } from "./languages.js";

export const RUN_KEY = "tk_grammar_run";
const WIKI_CHUNK = 200;
const TRIES = 4;

export const grammarOn = () => feature("grammar_notes");

/** What it needs of the app; the tests give their own (_useParts). */
let parts = null;
async function app() {
  if (parts) return parts;
  const [a, d, m, use, l] = await Promise.all([import("./app.js"), import("./define-service.js"), import("./meanings.js"), import("./tokenuse.js"), import("./languages.js")]);
  parts = {
    api: a.api, askAi: d.askAi, config: d.definerConfig, aiReady: () => { const c = d.definerConfig(); return !!(c.key || c.plan) && !d.noAi(); }, files: m.grammarFiles, wiki: wikiNotes,
    cents: (u) => use.costCents(u), study: () => l.studyLanguage(), store: localStorage, wait: (ms) => new Promise((r) => setTimeout(r, ms)), online: () => navigator.onLine !== false,
  };
  return parts;
}
export function _useParts(p) { parts = p; }

/** Screens showing a card hear that its grammar notes changed. */
function announce(card) {
  try { window.dispatchEvent(new CustomEvent("tk-card-grammar", { detail: { id: card.id, uid: card.uid, grammar: card.grammar } })); } catch { /* tests */ }
}

/** Keep these cards' new notes: [{card, grammar}]. A card changed meanwhile (on another screen) keeps its own. Returns how many. */
export async function keepAll(list) {
  const { api } = await app();
  const items = list.filter((x) => x.grammar && x.grammar !== (x.card.grammar || ""));
  if (!items.length) return 0;
  const r = await api("/vocab/grammar", { method: "POST", body: { items: items.map(({ card, grammar }) => ({ id: card.id, grammar, before: card.grammar || "" })) } });
  const kept = new Set((r && r.kept) || []);
  let n = 0;
  for (const { card, grammar } of items) if (kept.has(card.id)) { card.grammar = grammar; n++; announce(card); }
  return n;
}

const contextOf = (lang, cfg) => ({ lang, study: (langInfo(lang) || {}).name || lang, speaks: cfg.language || "English" });
const withKinds = (choices) => choices.map((c) => ({ ...c, k: kindOf(c.p) }));

// ---------------------------------------------------------------- one card

/** Fill in one card from the dictionary: {grammar} (kept), {choices}, {none: true}, or {noFile: true}. `pick` answers the choices. */
export async function fillFromWiki(card, lang, pick = null) {
  const p = await app();
  const got = await p.wiki([card], lang, pick ? { pickOf: () => pick } : {});
  if (!got) return { noFile: true };
  if (got[0].choices) return { choices: withKinds(got[0].choices) };
  if (!got[0].grammar) return { none: true };
  await keepAll(got);
  return { grammar: card.grammar };
}

/** Ask the AI for what one card still lacks. Returns {grammar}, or {none: true, why}; throws what askAi throws. */
export async function fillWithAi(card, lang, choices = null) {
  const p = await app();
  const files = await p.files(lang).catch(() => null);
  const run = async (ch) => {
    const item = askItem(card, { choices: ch, lang });
    if (!item) return { ok: false, why: "nothing" };
    const answer = await p.askAi(grammarPrompt([item], contextOf(lang, p.config())));
    return readGrammar(answer, [item], lang, { known: dictionarySays(files, lang) })[0];
  };
  let got = await run(choices);
  if (got.ok && got.pick) {
    const wiki = await fillFromWiki(card, lang, got.pick);
    if (!wiki.grammar) return { none: true, why: "word" };
    got = await run(null);
    if (!got.ok) return { grammar: card.grammar };
  }
  if (!got.ok) return { none: true, why: got.why };
  await keepAll([{ card, grammar: storeNotes(refill(card.grammar, got.grammar)) }]);
  return { grammar: card.grammar };
}

/** The learner typed `value` for a fact ("" takes it off): the new text to keep. */
export function typed(card, field, value, base) {
  const rec = notesOf(card) || base;
  if (!rec) return card.grammar || "";
  const y = { ...(rec.y || {}) }, said = String(value || "").trim();
  const theirs = (rec.t && rec.t[field]) || (rec.a && rec.a[field]) || "";
  if (said) y[field] = said; else if (theirs) y[field] = ""; else delete y[field];
  const { y: _, ...rest } = rec;
  return storeNotes({ ...rest, ...(Object.keys(y).length ? { y } : {}) });
}

// ---------------------------------------------------------------- new cards, by themselves

let queue = [], busy = null;
/** Cards just saved (the answer of POST /vocab or /vocab/batch): from the dictionary, if it is on this device; never the AI. */
export function cardsSaved(data) {
  if (!grammarOn()) return null;
  const cards = data && Array.isArray(data.cards) ? data.cards : data && data.id ? [data] : [];
  queue.push(...cards.filter(lacksNotes));
  if (!queue.length) return busy;
  busy = busy || (async () => {
    await new Promise((r) => setTimeout(r, 0));
    while (queue.length) {
      const now = queue.splice(0);
      for (const lang of new Set(now.map((c) => c.language).filter(Boolean))) {
        try {
          const got = await (await app()).wiki(now.filter((c) => c.language === lang), lang, {});
          if (got) await keepAll(got);
        } catch (e) { console.warn("Grammar notes for a new card failed", e); }
      }
    }
  })().finally(() => { busy = null; });
  return busy;
}

// ---------------------------------------------------------------- many cards

const listeners = new Set();
let run = null;     // the run as it is kept: see startRun
let working = null; // the loop's promise

/** Be told how a run goes: fn(run | null). Returns a stop. */
export function onRun(fn) { listeners.add(fn); fn(run); return () => listeners.delete(fn); }
const tell = () => { for (const fn of listeners) { try { fn(run && { ...run }); } catch { /* a closed screen */ } } };
function keep() {
  try { run ? parts.store.setItem(RUN_KEY, JSON.stringify(run)) : parts.store.removeItem(RUN_KEY); } catch { /* no storage: it won't go on after a restart */ }
  tell();
}
const kept = (store) => { try { const r = JSON.parse(store.getItem(RUN_KEY) || "null"); return r && r.v === 1 && Array.isArray(r.wiki) && Array.isArray(r.ai) && Array.isArray(r.failed) ? r : null; } catch { return null; } };

/** The cards a run would do: those of the language being learned without grammar notes, in the folders picked ([]: all);
 *  `more`: also those that have some, and that the AI was never asked about. */
export const cardsFor = (cards, picks = [], { more = false } = {}) => cards.filter((v) => (lacksNotes(v) || (more && fillable(v) && askItem(v))) && (!picks.length || inPicks(v, picks)));

/**
 * What a run would do, before it starts, worked out for real on this device: {cards, any, wiki, choose, ai, cents, tokens}.
 * `any`: how many something would be tried for, with the AI.
 * `wiki`: how many the dictionary has; `ai`: how many the AI would be asked about; null when the dictionary isn't here.
 */
export async function planRun(cards, lang, { onProgress = () => {}, stopped = () => false } = {}) {
  const p = await app();
  const cfg = p.config(), ctx = contextOf(lang, cfg);
  const out = { cards: cards.length, noFile: false, any: 0, wiki: 0, choose: 0, ai: 0, none: 0, cents: null, tokens: 0, plan: !!cfg.plan, ready: p.aiReady() };
  const items = [], later = [];
  for (let i = 0; i < cards.length; i += WIKI_CHUNK) {
    if (stopped()) return null;
    const part = cards.slice(i, i + WIKI_CHUNK);
    const got = await p.wiki(part, lang, { pause: () => p.wait(0) });
    if (!got) { out.noFile = true; items.push(...cards.map((c) => askItem(c, { lang })).filter(Boolean)); out.any = items.length; break; }
    for (const g of got) {
      if (g.grammar) {
        const it = askItem({ ...g.card, grammar: g.grammar }, { lang }), fresh = g.grammar !== (g.card.grammar || "");
        if (fresh) out.wiki++;
        if (it) items.push(it);
        if (fresh || it) out.any++;
      }
      else if (g.choices) { out.choose++; out.any++; const ch = withKinds(g.choices); items.push(askItem(g.card, { choices: ch, lang }));
        // (and once it is known which word it is, what that one lacks: a second question, in the price too)
        const then = askItem({ ...g.card, grammar: storeNotes({ v: 1, w: ch[0].w, k: ch[0].k }) }, { lang });
        if (then) later.push(then); }
      else { const it = askItem(g.card, { lang }); if (it) { items.push(it); out.any++; } if (!g.card.grammar) out.none++; }
    }
    onProgress(Math.min(cards.length, i + WIKI_CHUNK));
    await p.wait(0);
  }
  out.ai = items.filter(Boolean).length;
  const t = estimateTokens([...items.filter(Boolean), ...later], ctx);
  out.tokens = t.in + t.out;
  out.cents = p.cents({ provider: cfg.provider, model: cfg.model, in: t.in, out: t.out });
  return out;
}

/** Start filling in these cards. `ai`: also ask the AI for what is missing. */
export async function startRun(cards, lang, { ai = false } = {}) {
  await app();
  if (run && !run.done) return run;
  run = { v: 1, lang, useAi: !!ai, total: cards.length, wiki: cards.map((c) => c.uid || c.id), ai: [], failed: [], pick: {}, n: { wiki: 0, ai: 0, none: 0, choose: 0 }, paused: false, stop: "", done: false };
  keep();
  go();
  return run;
}
/** Go on with the run this device was in the middle of (the app was closed). Nothing when there is none, or it was paused. */
export async function resumeRun() {
  if (!grammarOn()) return null;
  const p = await app();
  if (run) return run;
  run = kept(p.store);
  if (run && run.stop && run.stop !== "key") run.stop = "";
  if (run) { tell(); if (!run.done && !run.paused && !run.stop) go(); }
  return run;
}
export function pauseRun() { if (run && !run.done) { run.paused = true; keep(); } }
export function goOn() { if (run && !run.done) { run.paused = false; run.stop = ""; keep(); go(); } }
/** Stop for good: what is filled in stays. */
export function stopRun() { if (run) { run = null; keep(); } }
export const currentRun = () => run;
/** Try the cards that didn't work once more. */
export function retryFailed() {
  if (!run || !run.failed.length) return;
  run.ai.push(...run.failed.splice(0));
  Object.assign(run, { done: false, paused: false, stop: "" });
  keep();
  go();
}
/** How many cards are finished with. */
export const doneOf = (r) => Math.max(0, r.total - r.wiki.length - r.ai.length);
export const finished = () => working || Promise.resolve();

function go() { working = working || loop().catch((e) => { console.warn("Filling in grammar notes stopped", e); if (run) { run.stop = "error"; keep(); } }).finally(() => { working = null; }); return working; }

async function loop() {
  const p = await app();
  const mine = run;
  const on = () => run === mine && !run.paused && !run.stop;
  const all = await p.api("/vocab");
  const byId = new Map(all.map((v) => [v.uid || v.id, v]));
  // (another language is being learned now: its cards aren't given; wait until this one is again)
  if (p.study() !== mine.lang) { mine.stop = "language"; keep(); return; }
  while (on() && mine.wiki.length) {
    const ids = mine.wiki.slice(0, WIKI_CHUNK), cards = ids.map((id) => byId.get(id)).filter((v) => v && !v.deleted);
    const got = (await p.wiki(cards, mine.lang, { pause: () => p.wait(0) })) || cards.map((card) => ({ card }));
    if (run !== mine) return;
    const n = await keepAll(got);
    mine.n.wiki += n;
    for (const g of got) {
      const id = g.card.uid || g.card.id;
      const item = mine.useAi && (g.choices ? { choices: true } : askItem(g.card, { lang: mine.lang }));
      if (item) { mine.ai.push(id); if (g.choices) mine.pick[id] = withKinds(g.choices).map(({ w, p: pos, k, meaning }) => ({ w, p: pos, k, meaning: meaning.slice(0, 60) })); }
      else if (g.choices) mine.n.choose++;
      else if (!g.grammar) mine.n.none++;
    }
    mine.wiki.splice(0, ids.length);
    keep();
    await p.wait(0);
  }
  if (!on()) return;
  const files = mine.ai.length ? await p.files(mine.lang).catch(() => null) : null;
  let tries = 0;
  while (on() && mine.ai.length) {
    if (!p.aiReady()) { mine.stop = "key"; keep(); return; }
    const ids = mine.ai.slice(0, GRAMMAR_CHUNK);
    const items = ids.map((id) => { const v = byId.get(id); return v && !v.deleted ? askItem(v, { choices: mine.pick[id] || null, lang: mine.lang }) : null; });
    const real = items.filter(Boolean);
    let read = [];
    if (real.length) {
      try {
        const answer = await p.askAi(grammarPrompt(real, contextOf(mine.lang, p.config())));
        read = readGrammar(answer, real, mine.lang, { known: dictionarySays(files, mine.lang) });
        tries = 0;
      } catch (e) {
        if (run !== mine) return;
        const status = e && e.status;
        if (/NO_KEY/.test(e && e.message) || (e && (e.keyRejected || ["key", "credit", "model"].includes(e.kind))) || status === 401 || status === 402 || status === 403) { mine.stop = "key"; mine.why = e.message === "NO_KEY" ? "" : String(e.message || "").slice(0, 200); keep(); return; }
        tries++;
        if (!p.online() || status === 0) { if (tries >= TRIES) { mine.stop = "offline"; keep(); return; } }
        else if (tries >= TRIES) { // this handful doesn't work: on with the next, these can be tried again
          mine.failed.push(...ids); mine.ai.splice(0, ids.length); tries = 0; keep(); continue;
        }
        await p.wait(status === 429 ? 15000 * tries : 2000 * tries);
        continue;
      }
    }
    if (run !== mine) return;
    // (which word it is, told by the AI: the facts then come from the dictionary, and the AI is asked for the rest later)
    const again = [];
    const told = read.map((r, i) => ({ r, card: real[i].card })).filter((x) => x.r.ok && x.r.pick);
    if (told.length) {
      const pickBy = new Map(told.map((x) => [x.card, x.r.pick]));
      const got = await p.wiki(told.map((x) => x.card), mine.lang, { pickOf: (c) => pickBy.get(c) });
      mine.n.wiki += await keepAll(got || []);
      for (const { card } of told) { const id = card.uid || card.id; delete mine.pick[id]; if (card.grammar) { if (askItem(card, { lang: mine.lang })) again.push(id); } else mine.n.none++; }
    }
    const good = read.map((r, i) => ({ r, card: real[i].card })).filter((x) => x.r.ok && x.r.grammar);
    const before = new Map(good.map((x) => [x.card, x.card.grammar || ""]));
    await keepAll(good.map(({ r, card }) => ({ card, grammar: storeNotes(refill(card.grammar, r.grammar)) })));
    for (const { r, card } of good) if (Object.keys(r.grammar.a || {}).length && card.grammar !== before.get(card)) mine.n.ai++;
    read.forEach((r, i) => { if (!r.ok) { delete mine.pick[real[i].card.uid || real[i].card.id]; if (!real[i].rec) mine.n.none++; } });
    if (run !== mine) return;
    mine.ai.splice(0, ids.length);
    mine.ai.push(...again);
    keep();
  }
  if (on()) { mine.done = true; keep(); }
}
export function _reset() { run = null; working = null; queue = []; busy = null; listeners.clear(); }
