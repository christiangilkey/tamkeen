// Explanations opened from the bar under the habitat: what each thing you earn is, how to get it
// and where it is spent, and how the way you study shapes what a creature can become.
// Words only: the rules themselves are in rules.js and idle.js, and the numbers here are read from them.

import { esc, h } from "../app.js";
import { icon as lineIcon } from "../icons.js";
import { CATALOG, FOODS, GROWN, SHOP_MOVES, STAGES, SUPPLIES, TRAITS, TYPES, VARIANTS, beastById, said } from "./data.js";
import { kindName, namesNew } from "./beastnames.js";
import { describe, isGrown, stageOf } from "./genome.js";
import { AUTO_GOALS, CARDS_GLOW_MIN, FEEDS_PER_DAY, OFFLINE_HOURS, garden, hearts, totalRate } from "./idle.js";
import { ADULT_XP, BASICS_DAY_CAP, BASICS_XP, BATTLE_XP_FLOOR, BOTH_COINS, BOTH_XP, DAILY_COMPLETE_XP, FULLY_GROWN_COINS, HABIT_XP, MOVE_SHOP_SIZE, REVIEW_CLEAR_CARDS, SHOP_SIZE, WELL_KNOWN_XP, flameOf, levelOf, variantOptions } from "./rules.js";
import { icon } from "./render.js";
import { progressText } from "./screenparts.js";
import { currencyOf } from "./currencies.js";
import { feature } from "../prototype.js";
import { fireHtml } from "../review/fire.js";
import { lastStreak } from "../review/flame.js";

const fmt = (n) => Math.floor(n).toLocaleString();
const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? "" : "s"}`;
const list = (items) => `<ul class="info-list">${items.map((t) => `<li>${t}</li>`).join("")}</ul>`;

/** A small sheet over the page with a title and a close button. Returns {body, close}. `pic` is a
 * game icon's name, or ready markup (a line icon, a portrait). Also used by the friends-list bar.
 * `over`: it opens on top of the game sheet (its "?") instead of in its place, and closing it goes back there. */
export function sheet(title, pic, { over = false } = {}) {
  if (over) document.querySelector(".game-sheet-wrap.over")?.remove();
  else document.querySelector(".game-sheet-wrap")?.remove();
  const wrap = h(`<div class="game-sheet-wrap${over ? " over" : ""}"><div class="game-sheet info-sheet" role="dialog">
    <div class="game-sheet-head"><strong class="info-title">${pic.startsWith("<") ? pic : icon(pic, 32)} <span class="info-name"></span></strong><span class="spacer"></span>
      <button type="button" class="ghost icon" data-close title="Close">${icon("close")}</button></div>
    <div class="game-sheet-body stack"></div>
  </div></div>`);
  wrap.querySelector(".info-name").textContent = title; // (its own span: a picture made of spans, the streak's flame, comes first)
  wrap.querySelector(".game-sheet").setAttribute("aria-label", title);
  const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey, over); };
  // (on top of another sheet it hears Escape first, and keeps it to itself)
  const onKey = (e) => { if (e.key === "Escape") { if (over) e.stopPropagation(); close(); } };
  document.addEventListener("keydown", onKey, over);
  wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) close(); });
  document.body.append(wrap);
  return { body: wrap.querySelector(".game-sheet-body"), close };
}

/** Buttons that leave the sheet for somewhere else: [{label, pic, run}]. */
function links(close, items) {
  const row = h(`<div class="row"></div>`);
  items.forEach((it, i) => {
    const b = h(`<button type="button" class="${i ? "" : "primary"}">${it.pic.startsWith("<") ? it.pic : icon(it.pic)} <span></span></button>`);
    // (prototype "market": the shop is the Market now, and a link to it says so)
    b.querySelector("span").textContent = feature("market") && it.label === "Open the shop" ? "Open the market" : it.label;
    b.onclick = () => { close(); it.run(); };
    row.append(b);
  });
  return row;
}

// ---------- what you earn ----------
// Each entry: {title, pic, now, get: [...], use: [...], where (left out when it isn't spent anywhere), go: [{label, pic, tab}]}.
// `tab` is a page of the game sheet (see shop.js), or "evolve" for the evolution guide below.
const EARNED = {
  xp(game) {
    const lv = levelOf(game.xp);
    return {
      title: "XP", pic: "xp",
      now: `You have ${fmt(game.xp)} XP and are level ${lv.level}. The next level is ${fmt(lv.need - lv.into)} XP away.`,
      // (the owner, 2026-11-26: "waaaay too long": a few lines first, every amount behind "All the numbers")
      get: [
        "Look up and save words, review your flashcards, and do grammar lessons.",
        feature("one_streak") ? `Finish the day's flashcards: ${DAILY_COMPLETE_XP}, the biggest reward of the day.` : `Reach your daily goal: ${DAILY_COMPLETE_XP}, the biggest reward of the day.`,
        "Battles: right answers, and a win.",
        "A little every day pays more than one long session.",
      ],
      use: ["It fills your level bar (each level pays 5 coins) and grows your creature. It is never spent."],
      where: null,
      details: [
        "Look up a word: usually 5 to 15, sometimes 30 to 50, now and then 100 to 200. A word pays once a day, and each word you look up in the same study session builds a combo of up to double, with no hurry: the session ends only when you've been away from the app for 10 minutes, or at midnight.",
        "Save a word to your vocab: 20.",
        "Finish a grammar lesson: 40 to 80 the first time, more for more right answers, and 15 to 30 when you do it again (each lesson pays once a day).",
        "Tap an example in a grammar lesson to hear it: a quarter of what looking up a word pays, once a day for each example. It keeps your combo going too.",
        `Add a word from a basics course to your cards: ${BASICS_XP} each, the same whether you add them one by one or all at once, for up to ${BASICS_DAY_CAP} words a day.`,
        feature("one_streak") ? "Listen or read: a slow trickle while you study, which dries up after about half an hour a day. Watching YouTube earns none, because YouTube's rules don't allow rewards for watching, but looking words up and saving them while you watch still does."
          : "Listen or read: a slow trickle while you study, which dries up well past your daily goal. Watching YouTube earns none, because YouTube's rules don't allow rewards for watching, but looking words up and saving them while you watch still does.",
        feature("one_streak") ? `Finish the day's flashcards, your new words and your reviews: ${DAILY_COMPLETE_XP}. This is the big one.`
          : `Reach your daily goal: ${DAILY_COMPLETE_XP}. This is the big one, and it pays the same whether your goal is 5 minutes or 20.`,
        `Battles: 3 for each right answer, ${WELL_KNOWN_XP} for each word that becomes well known, and ${BATTLE_XP_FLOOR.won} more for a win or ${BATTLE_XP_FLOOR.lost} for a loss.`,
        "Vocab reviewer: each card you answer pays a quarter of what looking up a word pays (usually 1 to 4, sometimes 8 to 12, now and then 25 to 50), the same whether you remembered it or not, so there is nothing to gain by fibbing.",
        `Finish a battle and clear your flashcards on the same day: ${BOTH_XP} more, once a day.`,
        "Doing the same thing many times in one day pays less and less, so a little every day beats one long session.",
        `Each level needs more XP than the last (this one needs ${fmt(lv.need)}).`,
      ],
      go: [{ label: "How your creature grows", pic: "evolve", tab: "evolve" }],
    };
  },
  streak(game) {
    const prizes = CATALOG.filter((it) => (it.requires || []).includes("streak_7")).map((it) => it.name);
    if (feature("one_streak")) { // (one streak: the flashcard streak, which the freezes guard: review/flame.js)
      const r = lastStreak() && lastStreak().result;
      const days = r ? r.days || 0 : flameOf(game).days;
      return {
        title: "Daily streak", pic: fireHtml(days, { still: !r || r.today === "open" }),
        now: `${plural(days, "day")} in a row. Your best is ${plural(Math.max(days, flameOf(game).best), "day")}.`,
        // (the freezes held, quietly here rather than on the flame: the owner, 2026-11-30)
        ready: !game.items.freeze ? "" : game.items.freeze === 1 ? `${fmt(1)} streak freeze ready: it covers a missed day.`
          : `${fmt(game.items.freeze)} streak freezes ready: each covers a missed day.`,
        get: [
          "Finish the day's flashcards: every new word the day lets in learned, and every word that was due remembered. Each day you do adds one.",
          "A day with nothing to study doesn't break it. It lasts until the end of the next day, so there is all of today to keep it going.",
          "Miss a day and a streak freeze covers it if you have one. Without one the streak starts again from zero. Nothing else is lost.",
        ],
        use: [
          "Every 7th day in a row earns a streak freeze.",
          `Reaching 7 days opens new things in the shop for good (${prizes.join(", ")}) and the battle move Steady Heart.`,
          "A 5-day streak opens a building plot in the garden.",
          "Badges at 7, 30 and 100 days, and each badge pays 2 gems.",
        ],
        go: [{ label: "Streak freezes", pic: icon("freeze_badge", 18), info: "freeze" }, { label: "See your badges", pic: "nav_badges", tab: "badges" }],
      };
    }
    return {
      title: "Goal streak", pic: "streak",
      now: `${plural(game.streak, "day")} in a row. Your best is ${plural(game.best_streak, "day")}.`,
      get: [
        `Reach your daily goal (${game.goal} minutes of listening or reading; time on YouTube doesn't count). Each day you do adds one.`,
        "With the Anki companion, clearing everything due in Anki also counts as the day's goal.",
        "Miss a day and a streak freeze covers it if you have one. Without one the streak starts again from zero. Nothing else is lost.",
        "The flame next to your name on the Friends tab is a different streak: days in a row you finished your flashcards.",
      ],
      use: [
        "Every 7th day in a row earns a streak freeze.",
        `Reaching 7 days opens new things in the shop for good (${prizes.join(", ")}) and the battle move Steady Heart.`,
        "A 5-day streak opens a building plot in the garden.",
        "Badges at 7, 30 and 100 days, and each badge pays 2 gems.",
      ],
      go: [{ label: "Streak freezes", pic: icon("freeze_badge", 18), info: "freeze" }, { label: "See your badges", pic: "nav_badges", tab: "badges" }],
    };
  },
  coin(game) {
    const prices = CATALOG.map((it) => it.price);
    return {
      title: "Coins", pic: "coin",
      now: `You have ${plural(game.coins, "coin")}.`,
      get: [
        feature("one_streak") ? "Finish the day's flashcards: 10." : "Reach your daily goal: 10.",
        "Save a word to your vocab: 1 each.",
        "Go up a level: 5.",
        "Win a battle: 4 for each of the day's first three wins, less after that.",
        "A word becomes well known through battles: 1.",
        "Keep 8 in 10 battle answers right over a week (30 answers or more): 5.",
        "Your guild beats the weekly raid boss: 20.",
        `Finish a battle and clear your flashcards on the same day: ${BOTH_COINS}, once a day. Flashcards by themselves pay glow, not coins.`,
        `A creature becomes fully grown: ${FULLY_GROWN_COINS}, once for each creature.`,
      ],
      use: [
        `Things for your creature to wear and for its habitat: hats, glasses, neckwear, things to hold, capes and wings, shirts, and decorations. They cost ${Math.min(...prices)} to ${Math.max(...prices)} coins.`,
        `Battle moves, bought once for all your creatures: quick moves, guards, power-ups, heals, delays, interrupts, charges and moves that change the squares. They cost ${Math.min(...SHOP_MOVES.map((m) => m.price))} to ${Math.max(...SHOP_MOVES.map((m) => m.price))} coins. They give new tricks, not bigger numbers.`,
        "Things to wear and decorations are for looks only.",
      ],
      where: `The Shop. It offers ${SHOP_SIZE} things to wear or put out and ${MOVE_SHOP_SIZE} battle moves a day, and changes every day.`,
      go: [{ label: "Open the shop", pic: "nav_shop", tab: "shop" }],
    };
  },
  freeze(game) {
    return {
      title: "Streak freeze", pic: icon("freeze_badge", 27), // (the snowflake; 9px art at 3x)
      now: `You have ${plural(game.items.freeze || 0, "streak freeze")}.`,
      get: [
        feature("one_streak") ? "Every 7th day in a row of finishing your flashcards gives one (up to 3 held this way)."
          : "Every 7th day in a row of reaching your daily goal gives one (up to 3 held this way).",
        "Now and then one drops as a surprise when you look up a word.",
        "You started with one.",
      ],
      use: [
        "It covers one missed day, so your streak carries on as if you had studied.",
        "It is used by itself the next time you open the app after a missed day. Two missed days need two.",
      ],
      go: [],
    };
  },
  glow(game) {
    const g = garden(game);
    const waiting = g.plots.reduce((n, p) => n + p.stored, 0);
    return {
      title: "Glow", pic: "glow",
      now: `You have ${fmt(g.glow)} glow${waiting >= 1 ? `, and ${fmt(waiting)} more is waiting in your buildings` : ""}. Your buildings make ${fmt(totalRate(game))} an hour.`,
      get: [
        `Buildings in your garden make it all day, even while the app is closed (up to ${OFFLINE_HOURS} hours' worth waits for you).`,
        feature("one_streak") ? `Tap a building with a light bobbing over it to gather its glow. After ${AUTO_GOALS} days of finished flashcards it gathers itself.`
          : `Tap a building with a light bobbing over it to gather its glow. After ${AUTO_GOALS} daily goals it gathers itself.`,
        feature("one_streak") ? "Finish the day's flashcards: every building makes half as much again for the rest of the day, and two hours of glow arrive at once."
          : "Reach your daily goal: every building makes half as much again for the rest of the day, and two hours of glow arrive at once.",
        `Clear the day's flashcards in the vocab reviewer (${REVIEW_CLEAR_CARDS} cards or more, with none left due): an hour of your garden's glow at once, and never less than ${CARDS_GLOW_MIN}. Battles pay coins instead.`,
        "Remember a card in the vocab reviewer: each one rolls for a reward, most often glow. The rarer the roll, the more of your garden's glow it brings, from a minute's worth to half a day's, so a bigger garden makes every card worth more. Tap the luck chip in the reviewer to see your chances.",
        "Each kind of building makes more for one study habit, and each heart on your creature adds a little.",
      ],
      use: [
        "New buildings, and growing a building to its next tier so it makes more.",
        `Food for your creature (${FOODS[0].glow} glow each), which fills its hearts.`,
        `Potions (${SUPPLIES.find((s) => s.id === "potion").glow} glow) for wild battles.`,
      ],
      where: "Buildings are on the Garden page. Food and potions are on the Supplies page.",
      go: [{ label: "Open the garden", pic: "glow", tab: "garden" }, { label: "Open supplies", pic: "potion", tab: "supplies" }],
    };
  },
  gem(game) {
    return {
      title: "Gems", pic: "gem",
      now: `You have ${plural(game.gems || 0, "gem")}.`,
      get: [
        "Earn a badge: 2 each.",
        "Your guild beats the weekly raid boss: 3.",
        feature("one_streak") ? "Rise a league (finish your flashcards on 5 days of a week): 2." : "Rise a league (reach your daily goal on 5 days of a week): 2.",
        "Full bloom, when every garden plot holds a fully grown building: 10.",
        "A rare roll in the vocab reviewer: a card you remember now and then finds a gem or more (a Legendary roll or better).",
        "Gems only come from things you do. They are never sold for money.",
      ],
      use: SUPPLIES.filter((s) => s.gems).map((s) => `<strong>${esc(s.name)}</strong> (${plural(s.gems, "gem")}): ${esc(s.text)}`),
      where: "The Supplies page.",
      go: [{ label: "Open supplies", pic: "potion", tab: "supplies" }],
    };
  },
  heart(game) {
    const c = game.creature;
    const n = hearts(c);
    const favourite = FOODS.find((f) => f.loves === c.type);
    return {
      title: "Hearts", pic: "heart_full",
      now: `${esc(c.name || "Your creature")} has ${n} of 5 hearts.`,
      get: [
        `Feed the creature in your habitat. Food costs ${FOODS[0].glow} glow, and it eats up to ${FEEDS_PER_DAY} times a day.`,
        "Cards you remember in the vocab reviewer sometimes find food too.",
        `Two feedings fill one heart. Its favourite food counts double${favourite ? `: for a ${TYPES[c.type].name} creature that is ${favourite.name.toLowerCase()}` : ""}.`,
        "Hearts belong to each creature, and they never go down.",
      ],
      use: [
        "Each heart makes all your buildings 4% faster while that creature is in the habitat.",
        "Hearts change nothing in battles.",
      ],
      where: "Feed it on the Supplies page.",
      go: [{ label: "Open supplies", pic: "potion", tab: "supplies" }],
    };
  },
};

/** Explain one of the things the home card counts: "xp", "streak", "coin", "freeze", "glow", "gem"
 * or "heart". `go(tab)` opens a page of the game sheet. `opts.over`: on top of the game sheet (see sheet). */
export function openEarned(id, game, go, opts = {}) {
  const c = EARNED[id](game);
  const { body, close } = sheet(c.title, c.pic, opts);
  body.append(h(`<p class="info-now">${c.now}</p>`));
  if (c.ready) body.append(h(`<p class="muted">${c.ready}</p>`));
  body.append(h(`<div><strong>How you get it</strong>${list(c.get)}</div>`));
  body.append(h(`<div><strong>What it does</strong>${list(c.use)}</div>`));
  if (c.where) body.append(h(`<div><strong>Where</strong><p class="info-where">${c.where}</p></div>`));
  if (c.details) body.append(h(`<details class="info-details" style="font-size: var(--fs-14)"><summary style="cursor:pointer;font-weight: 600">All the numbers</summary>${list(c.details)}</details>`));
  if (c.go.length) body.append(links(close, c.go.map((l) => ({ ...l,
    run: () => (l.info ? openEarned(l.info, game, go, opts) : l.tab === "evolve" ? openEvolution(game, go, opts) : go(l.tab)) }))));
}

// ---------- a currency, in brief ----------

/** The small popup a currency's counter opens when tapped: its name, how to get it and what it is for, in a few
 * lines (currencies.js), with a button to where it is spent and one to the longer explanation above. `kind`:
 * "coins", "gems", "glow", "pearls" or "stardust" (or the icon's name: "coin"). `go(tab)` opens a page of the game
 * sheet; `here`: the page already showing, which gets no button. It opens on top of whatever is showing (the game
 * sheet, the fishing pond) and closing it goes back there. */
export function openCurrency(kind, game, go = null, { here = null } = {}) {
  const c = currencyOf(kind);
  if (!c) return null;
  const { body, close } = sheet(c.name, c.icon, { over: true });
  body.closest(".game-sheet").classList.add("cur-sheet");
  const shown = (l) => !l.prototype || feature(l.prototype); // (a prototype's line only while it is on)
  body.append(h(`<div><strong>How to get it</strong>${list(c.get.filter(shown).map((l) => esc(said(l))))}</div>`));
  body.append(h(`<div><strong>What it's for</strong>${list(c.use.filter(shown).map((l) => esc(said(l))))}</div>`));
  const more = [];
  if (c.open && go && c.open.tab !== here) more.push({ label: c.open.word, pic: c.icon, run: () => go(c.open.tab) });
  if (c.more && EARNED[c.more]) more.push({ label: "Tell me more", pic: lineIcon("question", 18), run: () => openEarned(c.more, game, go || (() => {}), { over: true }) });
  if (more.length) body.append(links(close, more));
  return close;
}

// ---------- how a creature grows ----------
const STAGE_NAME = { egg: "Egg", hatchling: "Hatchling", juvenile: "Juvenile", grown: "Fully grown" };
const HABIT = {
  listener: { name: "Listening", how: "time spent listening to podcasts, audio and videos (not YouTube)" },
  reader: { name: "Reading", how: "time spent reading web pages" },
  collector: { name: "Collecting", how: "saving words, right answers in battles, cards in the vocab reviewer, Anki reviews" },
  curious: { name: "Curiosity", how: "looking words up" },
};
const EGG_LEANS = "Ember for curiosity, Tide for listening, Grove for collecting, Stone for reading, Spark for early mornings and Dusk for late nights";

/** The page behind the creature's own chip: how it grows up and what the owner's habits shape. */
export function openEvolution(game, go, opts = {}) {
  const g = game.creature;
  const look = describe(g);
  const stage = stageOf(g.growth);
  const egg = stage.id === "egg";
  const grown = isGrown(g);
  const pct = (t) => Math.round((g.traits[t] || 0) * 100);
  const { body, close } = sheet("How your creature grows", "evolve", opts);

  // (prototype "creature_names_new": a kind's new name is a proper name, so it keeps its capital: beastnames.js)
  const kind = `${TYPES[look.type].name} ${egg ? "egg" : namesNew() ? kindName(look.beast) : beastById(look.beast).name.toLowerCase()}`;
  body.append(h(`<p class="info-now">${esc(g.name || (egg ? "Your egg" : "Your creature"))} is a ${kind}. Creatures stay young and
    cute: they grow up to juveniles and never become adults.</p>`));

  // Growing up: three stages and then fully grown, reached with XP.
  const xp = g.growth * ADULT_XP;
  const marks = [...STAGES.map((s) => ({ id: s.id, from: s.from })), { id: "grown", from: GROWN }];
  const at = grown ? "grown" : stage.id;
  const next = marks[marks.findIndex((m) => m.id === at) + 1];
  const steps = marks.map((s) => `<span class="info-step${s.id === at ? " on" : ""}"><b>${STAGE_NAME[s.id]}</b><span class="small">${s.from ? `${fmt(s.from * ADULT_XP)} XP` : "start"}</span></span>`);
  body.append(h(`<div><strong>1. Growing up</strong>
    <div class="info-steps">${steps.join(icon("arrow"))}</div>
    <p class="small muted">${next ? `${fmt(Math.max(1, Math.ceil(next.from * ADULT_XP - xp)))} more XP until it ${next.id === "hatchling" ? "hatches" : next.id === "grown" ? "is fully grown" : `is a ${next.id}`}.`
      : "It is fully grown."}
      A creature that becomes fully grown leaves you a new egg and ${FULLY_GROWN_COINS} coins, and can be released in the garden.
      All the XP you earn goes to the creature that is out in the habitat. The others wait, so who you bring out is your first choice.</p></div>`));

  // The four habits: what the owner actually does, measured.
  const bars = TRAITS.map((t) => `<div class="info-habit">${icon(`trait_${t}`)}<span><b>${HABIT[t].name}</b> <span class="small muted">${HABIT[t].how}</span></span>
    <span class="hud-bar"><i style="width:${pct(t)}%"></i></span><span class="info-pct">${pct(t)}%</span></div>`);
  body.append(h(`<div><strong>2. Your four habits</strong>
    <p class="small muted">Each creature keeps a record of how you studied while it was out. A habit rises when you earn XP that way and the
      others fade a little, so the bars follow what you have been doing lately. About ${fmt(HABIT_XP.listener)} XP of one kind fills a bar.
      Curiosity takes ${fmt(HABIT_XP.curious)}, because looking words up pays so much more XP.</p>
    ${bars.join("")}</div>`));

  // Special forms: earned by something other than growth.
  const specials = variantOptions(game, g).map((v) => `<div class="info-form${v.open ? " on" : ""}">${icon(`form_${v.id}`, 32)}
    <span><b>${v.name}</b> <span class="small muted">${VARIANTS[v.id].blurb}</span>
    <span class="small">${v.open ? `${icon("check")} Earned` : `${icon("lock")} ${VARIANTS[v.id].how}`}</span>${v.open || !v.progress ? ""
      : ` <span class="small muted" translate="no">${esc(progressText(v))}</span>`}</span></div>`);
  body.append(h(`<div><strong>3. Special colourings</strong>
    <p class="small muted">A juvenile can wear one, chosen on the Creatures page. They come from when you study, who it grows up beside,
      what you pull off in battle, and what you do while it is the creature out: words saved, hours of listening, cards reviewed, a whole
      book read, Netflix or podcast episodes followed to the end, a raid boss beaten. They change colours and features, never strength.</p>
    ${specials.join("")}</div>`));

  body.append(h(`<div><strong>What else your habits change</strong>${list([
    "Its horn, which comes in as a juvenile, leans toward antennae for listeners and a gem for collectors.",
    `The element of every new egg leans toward how you study: ${EGG_LEANS}.`,
    "The shop offers more of what suits your habits, such as headphones for listeners and books for readers.",
    "Each garden building makes more glow for one habit.",
    "Battles ignore all of this. In Last 100 words battles every creature fights at the same level, and you win by knowing your words. In All-time battles creatures grow stronger with how many cards their owner has saved.",
  ])}</div>`));

  body.append(links(close, [{ label: "Open your creatures", pic: "nav_roster", run: () => go("creatures") }]));
}

/** Any counter marked data-cur="<kind>" (a button) opens the brief popup above when tapped, from anywhere in the game
 * (the garden's stardust, the pond's pearls). `game()` gives the game state, `go(tab)` a game sheet's page. */
export function currencyTaps(game, go) {
  if (currencyTaps.on) return;
  currencyTaps.on = true;
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cur]");
    if (!b || b.dataset.curOwn != null) return; // (one with its own handler: the head's counters, shop.js)
    e.preventDefault();
    openCurrency(b.dataset.cur, game(), go, { here: b.dataset.curHere || null });
  });
}
