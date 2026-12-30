// What the games' word card shows and does (finishcard.js), worked out from the learner's words: the goal and what to do next, the
// folders with what is due and new in each, Content's lists, and adding words. In one place for the two that lay it: the
// cards, once all are done under a game (pages/review.js finishInGame), and "Change words" (game/changewords.js).

import { studyLanguage } from "../languages.js";
import { openList, wordLists } from "../wordlists.js";
import { forecast, plan } from "./deck.js";
import { folderRows } from "./folderrows.js";
import { dayNumber } from "./fsrs.js";
import { looks } from "./goal.js";
import { goalToday } from "./longgoalview.js";
import { habits, recommendNext } from "./recommend.js";
import { addTicked } from "./startwords.js";

/**
 * finishcard.js's `o`, all but what is the place's own (finds, content, leave).
 *   words, allWords   what the games deal from, and every word of the learner's
 *   cards, log        deck.js states and the review log; `perDay`: new words a day
 *   keepGoing         keepgoing.js; `pickFolder`: {now(), set(id), added(cards)}, or null
 *   deal(words)       these new words come next; `begin()`: go on with the cards; `open()`: is it still on screen
 */
export function gameWords({ words, allWords, log, cards, perDay, keepGoing, pickFolder, folders, deal, begin, open, setGoal }) {
  const today = dayNumber(), canPlay = Boolean(keepGoing.next(cards, log)), lang = studyLanguage();
  const aim = goalToday(allWords, log), all = [...new Set([...words, ...allWords])], started = plan([], cards, today, perDay).startedToday;
  const mine = aim && aim.active && aim.kind === "learned" ? aim : null; // (it says today's number; else the new words a day do)
  const advice = recommendNext({ perDay, started, canPlay, goal: mine, goalOther: Boolean(aim && aim.active && !mine && aim.left > 0), tomorrow: forecast(all, cards, today, 1)[0], ...habits(looks(log), today) });
  const part = mine || (perDay > 0 ? { kind: "learned", done: started, target: perDay } : aim && aim.active ? aim : null);
  const fresh = () => plan(words, cards, today, 1e9).fresh, first = () => fresh().slice(0, Math.max(1, advice.count));
  const [one, two] = forecast(all, cards, today, 2);
  return {
    canPlay, advice, empty: !allWords.length, lang, icon: keepGoing.icon, setGoal,
    folders: pickFolder ? folderRows({ all, cards, folders, now: pickFolder.now(), lang, today }) : [],
    goal: part && { key: `${lang}/${today}/${part.kind}/${part.target}`, kind: part.kind, done: part.done, target: part.target },
    long: aim && { text: aim.text, state: aim.state },
    saved: fresh().length,
    learn: () => deal(first()),
    folder: (id) => { if (pickFolder.set(id)) begin(); else deal(first()); }, // (nothing there but words never asked: the first of them)
    load: (n) => (one + two + n > advice.limit * 2 ? Math.round((one + two + n) / 10) * 10 : 0), // (a new word is asked again within two days)
    lists: () => wordLists(lang),
    open: (l, onPart) => openList(l, lang, onPart),
    add: async (from, section, chosen) => {
      const made = await addTicked(from, section.unit, chosen, lang);
      if (made.length && open()) {
        allWords.push(...made);
        if (pickFolder) pickFolder.added(made);
        if (!words.includes(made[0])) words.push(...made);
        deal(made);
      }
      return made.length;
    },
    play: begin,
  };
}
