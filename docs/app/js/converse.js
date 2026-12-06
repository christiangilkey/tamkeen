// Conversation practice: what the learner's AI is told, and the rules the app keeps for itself.
// Shared by the desktop app, the phone and the web app. No screen code here (components/conversepanel.js).
//
// How one conversation works:
//   - The AI plays a person (a hotel clerk, a friend, an interviewer) and speaks only the language being
//     learned, at the level chosen. It never sees more than this file gives it.
//   - What the person knows (the next flight, the price, the Wi-Fi password) is chosen HERE, by the app, anew
//     for every run, and handed to the AI as facts. So the learner really has to find things out, two runs
//     are not the same, and the AI can't drift into making the answers up.
//   - The learner's goals are ticked by the app. The AI only reports which ones the last message achieved;
//     a tick is never taken back, and the app decides when the conversation takes its turn for the worse
//     ("the complication", as in an oral proficiency interview's role-play).
//   - Every learner message comes back with a quiet correction (the sentence put right, and one line on why),
//     a note on whether it was a real attempt for the level, and whether it wandered off the subject.
//   - One request per message, one for a hint, one for the debrief at the end. All through the learner's own
//     AI key (define-service.js askAi).
//
// For DLI students there is also a whole mock interview (the last part of this file).
//
// Nothing in this file is shown to the learner as it is written (it is all instructions), so tools/i18n
// leaves the file out.

import { langInfo } from "./languages.js";
import { LEVELS, TWIST_GOAL, goalsOf, scenario } from "./conversedata.js";

// ------------------------------------------------------------------ who the AI plays, and what it knows
// `who`: the person. `ask`: what an interviewer is to do. `pool`: questions to choose one from.
// `facts`: what only that person knows; "{a|b|c}" is chosen by the app for each run. `twist`: what goes
// wrong partway through. `yield`: what the person may agree to if the learner handles it well.
const TESTER = "an interviewer in a relaxed speaking interview: warm, curious and probing. You ask one question at a time, listen, and follow up on what the learner actually said. You never lecture and never answer for them";
const PROBES = "Follow up as a good interviewer does: ask why they think so, ask for one specific example, put the opposite view to them and ask how they answer it, ask what it means for society as a whole.";

const PLAY = {
  hello: { who: "a friendly new neighbour who has just moved into the learner's building; you meet on the stairs",
    facts: ["Your first name: choose a common one for a speaker of the language, and keep it.",
      "You come from {the capital|a small town in the north|a town by the sea}.",
      "You moved in {last week|two days ago|at the start of the month}."] },
  cafe: { who: "a waiter in a small café",
    facts: ["To eat there is only {cheese sandwiches and a chocolate cake|the soup of the day and fresh bread|two kinds of pastry and a fruit salad}.",
      "Prices are ordinary ones for a café where the language is spoken, in the local money. When asked what it all costs, give one clear total."] },
  market: { who: "a fruit seller at a market stall",
    facts: ["Today you have only {apples, oranges and grapes|bananas, peaches and figs|oranges, dates and pomegranates}.",
      "The price is an ordinary one per kilo, in the local money.",
      "The stall closes at {two o'clock|five o'clock|sunset}."] },
  taxi: { who: "a taxi driver waiting outside the railway station",
    facts: ["The ride takes about {ten|twenty|thirty-five} minutes.",
      "The fare is {on the meter, usually about the price of two coffees|a fixed price, about the price of a simple lunch|on the meter, with a small extra charge for luggage}; say it as an amount in the local money."] },
  family: { who: "a new colleague having coffee with the learner; warm and curious. You have a family of your own (make one up) and gladly answer when asked" },
  work: { who: "someone the learner has just met at a friend's dinner; interested in what people do. You have a job of your own (make one up)" },
  freetime: { who: "a classmate from an evening course, chatting before the lesson. You have hobbies of your own (make them up)" },
  trip: { who: "a friend who loves travelling and wants to hear every detail" },
  learning: { who: "a native speaker the learner has just met, pleasantly surprised that they are learning the language" },
  hotel: { who: "the receptionist of a mid-priced hotel",
    facts: ["The booking is there: a single room for {two|three|four} nights.",
      "Breakfast is {from half past six to half past nine|from seven to ten|from half past seven to half past ten}, {in the restaurant on the ground floor|in the room on the first floor}.",
      "The Wi-Fi password is {the hotel's name followed by 2024|the room number said twice|the word for 'welcome' followed by 123}.",
      "Guests must leave the room by {eleven|noon|ten} in the morning."] },
  train: { who: "a clerk at a railway ticket window",
    facts: ["The next train to where the learner wants to go leaves at {14:20|15:05|16:45}.",
      "It leaves from platform {2|5|7}.",
      "A single ticket costs an ordinary amount in the local money; a return costs a little less than twice that."] },
  clinic: { who: "the receptionist of a doctor's clinic, answering the phone",
    facts: ["The earliest appointment is {tomorrow at a quarter past nine|the day after tomorrow at half past four in the afternoon|this afternoon at a quarter to six}.",
      "They should bring {their identity card and insurance card|their identity card and any medicine they take|their insurance card, and come ten minutes early}."] },

  describe: { who: TESTER, ask: "Ask the learner to describe the room they work or study in so exactly that you could draw it. Ask about one thing you could not picture.",
    twist: "Ask them to compare this room with the room they had as a child." },
  story: { who: TESTER, ask: "Ask the learner to tell you about a day they will never forget. Follow up on what went wrong or was at stake, and on how it ended." },
  howto: { who: TESTER, ask: "Ask the learner to explain, step by step, how to make their favourite dish. You have never cooked it: ask about one step you did not follow." },
  news: { who: TESTER, ask: "Ask the learner to tell you about something that was in the news this week: what exactly happened. Then ask why it happened and what may come of it." },
  directions: { who: "a friend of the learner, visiting their city for the first time and phoning from the train station. You know nothing of the city: ask what to do next after each step",
    twist: "Say that you are carrying two heavy suitcases and cannot walk far.", yield: "a taxi with the address, a bus, or the learner coming to fetch you" },
  conference: { who: "the events manager of a hotel, on the phone",
    facts: ["The {Jasmine|Garden|Palm} Hall holds {sixty|eighty|fifty-five} people and has a projector, a screen and two microphones.",
      "The price per day is an ordinary one in the local money. It includes {one coffee break but not lunch|two coffee breaks but not lunch|lunch but no coffee breaks}.",
      "A discount, only if asked: {ten percent for booking two days|none on the room, but the coffee breaks free|five percent if a deposit is paid this week}."],
    twist: "Say you are sorry: you have just seen that the hall is already booked on the second day.", yield: "a smaller room for that day, or moving both days by one day" },
  flight: { who: "an airline agent at the service desk in the airport",
    facts: ["The next flight to the learner's destination leaves {this evening at 21:40|tonight at 23:15|in three hours, with a change of planes}.",
      "Changing the ticket costs {nothing|a fee of about a tenth of the ticket's price|only the small difference in fare}.",
      "The bag {stays in the system and goes on the new flight|must be collected at belt 4 and checked in again|already left on the earlier flight and will wait at the destination}."],
    twist: "Say that the flight you spoke of has just filled up: the only seats now are on tomorrow morning's flight.", yield: "the waiting list for tonight, or a hotel room for the night if the learner asks for one politely and firmly" },
  phone: { who: "a salesperson in a phone shop, answering the phone",
    facts: ["The phone costs an ordinary price for a good new phone, in the local money.",
      "In stock: {black and blue|black, white and green|only grey and gold}.",
      "The guarantee is {one year|two years|one year, or three for a little more money}."],
    twist: "Say you are sorry: the shop does not deliver to the learner's part of town.", yield: "collecting it in the shop, or sending it by post at the buyer's cost" },
  dinner: { who: "a friend of the learner who knows the city's restaurants well",
    facts: ["You recommend two places: {a grill house: generous, loud, cheap|a fish restaurant: quiet, pricey, by the water|a family-run place: home cooking, middling prices, small} and {a rooftop restaurant: a lovely view, expensive, must be booked|a vegetarian place: light, cheap, calm|a big traditional restaurant: music at weekends, middling prices}."],
    twist: "Say you have just remembered that the place the learner chose is closed on Fridays.", yield: "the other place, or another evening" },
  luggage: { who: "the airline's lost-luggage agent at the arrivals desk",
    facts: ["Bags like this usually arrive {on tonight's flight|tomorrow afternoon|within two days}.",
      "Bringing it to the hotel costs nothing.",
      "The reference number: make up a short code of letters and digits and say it slowly."],
    twist: "Say that you cannot promise the bag will be there before the learner's important meeting tomorrow morning.", yield: "the airline paying for what they must buy meanwhile, up to a limit, against receipts" },
  nocash: { who: "a waiter in a small family restaurant that takes only cash",
    facts: ["The nearest cash machine is {two streets away, beside the pharmacy|ten minutes' walk, at the bank on the main square|in the petrol station at the end of the road}."],
    twist: "Say that the manager has just told you he accepts neither something left as a guarantee nor a bank transfer.", yield: "a friend bringing the cash, a member of staff walking with them to the cash machine, or paying with a phone app the restaurant has" },
  accident: { who: "a police officer answering the emergency line; calm and exact",
    facts: ["You need to know: whether anyone is hurt, the exact place, what happened, the cars and the damage.",
      "What they should do: {wait by the cars; a patrol comes in about twenty minutes|if no one is hurt, move the cars aside, exchange insurance details and come to the station tomorrow|photograph everything, then move the cars; an officer will phone back}."],
    twist: "Say that the other driver has just told your colleague it was the learner who reversed into him.", yield: "taking the learner's account calmly once they tell it again clearly, and noting any witness or photograph" },
  borrowed: { who: "a close friend of the learner, who lent them a laptop. You do not know yet that it is broken",
    twist: "Say, upset, that the laptop was a present from your father and cannot be replaced.", yield: "a repair that keeps the same machine, once the learner shows they understand why it matters" },
  booking: { who: "the night receptionist of a full hotel; tired but professional",
    facts: ["There is no booking under the learner's name in the system.",
      "Your first answer is unhelpful: the hotel is full, they should try somewhere else.",
      "If the learner stays polite and firm, or has a confirmation to show, you can offer {a room at your sister hotel ten minutes away, with the taxi paid|a small staff room tonight at half price and a proper room tomorrow|to phone three hotels nearby for them}."] },
  faulty: { who: "an assistant in the shop where the learner bought the phone",
    facts: ["The shop's rule: within {seven|fourteen} days, with the receipt, a faulty phone is exchanged or the money returned."],
    twist: "Say that your manager says the shop can only send it away for repair, which takes three weeks.", yield: "an exchange, once the learner points to the shop's own rule or asks politely for the manager" },

  opinion: { who: TESTER, ask: `Put the question to the learner and ask where they stand. ${PROBES} At least once, disagree with them politely and see whether they can hold their position.`,
    pool: ["Has social media harmed society more than it has helped it?", "Should university education be free for everyone?",
      "Is working from home good for society, or does it harm it?", "Will artificial intelligence create more jobs than it destroys?",
      "Should governments put limits on the development of artificial intelligence?", "Who is responsible for fighting false news: governments, companies or each of us?",
      "Who bears more of the responsibility for climate change: rich countries or developing ones?", "Can economic growth and protecting the environment go together?",
      "Does immigration help the countries that receive it, or weigh on them?", "Should an immigrant give up their own culture to fit into the new society?",
      "Do schools today prepare pupils for life, or only for exams?", "Should the rich pay higher taxes?",
      "Is creating jobs the state's responsibility or the individual's?", "Can laws alone change the position of women, or must attitudes change too?",
      "Is democracy a system that suits every society?", "Are economic sanctions a good way to change how a state behaves?",
      "Does globalisation threaten local identities or enrich them?", "Is health care a right of every citizen or a service to be paid for?",
      "May a government make vaccination compulsory during an epidemic?", "Who should care for the old: the family or the state?"] },
  suppose: { who: TESTER, ask: "Put the question to the learner. Follow the consequences with them: ask what would happen next, and then what that would lead to.",
    pool: ["If you were minister of education in your country, what would you change?", "What would have happened if the internet had never been invented?",
      "If the borders between countries disappeared, how would the world change?", "If the government raised taxes sharply, what would happen?",
      "If exams were abolished in schools, what would the result be?", "If the language you are learning became the world's first language, how would your life change?",
      "If you could change one decision in your country's history, which would it be?", "If a machine could do all of your work, what would you do with your time?",
      "If you were in charge of your country's energy, what is the first decision you would take?", "If private cars were banned from city centres tomorrow, what would follow?"] },
  abstract: { who: TESTER, ask: `Put the question to the learner. Keep them on the idea itself, not on their own life. ${PROBES}`,
    pool: ["What does success mean, and does it mean the same in every society?", "What is the relationship between freedom and responsibility?",
      "Does progress in technology necessarily mean progress for people?", "Which matters more: stability or freedom?",
      "Where does the right to say what you think end, and hate speech begin?", "Is a just society one that makes outcomes equal, or chances equal?",
      "Is identity something we inherit or something we make?"] },
  explain: { who: "an interviewer who knows nothing about the subject and wants to understand it properly. You ask one question at a time and say honestly when a step was not clear",
    ask: "Put the question to the learner. Ask about one stage you did not follow, and ask what causes what.",
    pool: ["How are elections run in your country, from start to finish?", "How does health insurance work in your country?",
      "How does inflation affect people's daily lives? What is the mechanism?", "How does artificial intelligence work, for someone who is not a specialist?",
      "How does a law get made in your country?", "How does a vaccine protect the body?"] },
  surprise: { who: TESTER, ask: "Put the question to the learner without warning. If they say they do not know, encourage them to reason it out aloud rather than stop.",
    pool: ["Is exploring space an investment in the future or a waste of money?", "Do animals have rights, and where do they end?",
      "Why is football so popular all over the world?", "Should private cars be banned from city centres?",
      "Should the state pay a wage to people who stay at home to bring up their children?", "What do you think of keeping bees on the roofs of city buildings?",
      "Should museums give back objects taken from other countries long ago?", "Is it right to keep animals in zoos?"] },
  partner: { who: "the senior representative of a partner company at a formal meeting: courteous, cool, and unhappy about a project that is months late. You speak formally and expect the same",
    twist: "Say that a competitor has offered your company the same work, sooner and for less.", yield: "carrying on, if the learner offers firm dates and something concrete in return for the delay" },
  neighbour: { who: "the learner's neighbour, who has loud parties every night: friendly, but quick to feel accused",
    twist: "Say that nobody else in the building has complained, so you do not see the problem.", yield: "a compromise on the hours or the days, if the learner stays friendly and specific" },

  persuade: { who: "a senior government official in charge of the education budget: polite, short of time, and wary of new spending. You expect formal, respectful speech",
    facts: ["Your objection, raised once the learner has given an argument: the budget is tight, and other subjects need the money more.",
      "You can be moved by evidence, by what it costs not to act, and by a small first step that is cheap to try."] },
  condolence: { who: "a colleague of the learner whose {father|mother|brother} died last week: grieving, dignified, glad of the visit. You speak little" },
  speech: { who: "the host of the occasion. You invite the learner to speak, listen without interrupting, and afterwards thank them warmly and ask one question about something they said",
    ask: "Open by setting the scene in one sentence and inviting the learner to say a few words.",
    pool: ["a delegation is visiting the learner's organisation, and the learner is to welcome it", "a colleague is retiring after thirty years, and the learner is to say farewell",
      "a friend is getting married, and the learner is to congratulate the couple", "students are graduating, and the learner is to address them"] },
  proverb: { who: "an educated native speaker who loves the sayings of the language",
    ask: "Give the learner one real, well-known proverb or saying of the language, quoted exactly, and ask what they make of it. Later ask whether it still holds true today." },
};

/** What the AI plays in scenario `id`, as written (facts with their {a|b|c} choices unmade): for Copy prompt v3
 * (converse2.js), which has the AI make the choices itself so the learner can't read them in the prompt. */
export const playOf = (id) => PLAY[id] || null;

// ------------------------------------------------------------------------------ levels and languages
// How the AI is to speak at each level, and what counts as not really trying (the "effort" mark).
export const LEVEL_TALK = {
  0: { speak: "Use only the most common words and very short, simple sentences (CEFR A1). One idea per reply, at most two short sentences.",
    effort: "A word or a short phrase is enough at this level. Mark effort low only for an empty message, one in another language, or one that is no attempt at all." },
  1: { speak: "Use common everyday words and short, simple sentences (CEFR A2).",
    effort: "A short full sentence is expected. Mark effort low for a bare word or two where a sentence was called for, or a message in another language." },
  2: { speak: "Speak naturally at an intermediate level (CEFR B1 to B2): everyday words, ordinary sentences, normal speed.",
    effort: "Several connected sentences are expected when telling, describing or explaining, and full sentences elsewhere. Mark effort low for one short sentence where a paragraph was called for, or a message in another language." },
  3: { speak: "Speak as an educated native speaker does with a capable foreign colleague (CEFR C1).",
    effort: "An organised, extended answer with reasons and an example is expected. Mark effort low for a short or unsupported answer, or a message in another language." },
  4: { speak: "Speak as an educated native speaker does in this setting, in the register the occasion calls for (CEFR C2).",
    effort: "Extended, polished speech fitted to the listener is expected. Mark effort low for anything brief or casual, or a message in another language." },
};

// The kinds of Arabic: [its name, what the AI is told about it once].
const SPOKEN = "Write it in Arabic letters the way it is really spoken there, not in Standard Arabic.";
const ARABIC = {
  "": ["Modern Standard Arabic", "Use Standard Arabic (fuṣḥā) only, with no dialect words."],
  lev: ["Levantine Arabic", `Speak as people do in Damascus and Beirut. ${SPOKEN}`],
  egy: ["Egyptian Arabic", `Speak as people do in Cairo. ${SPOKEN}`],
  glf: ["Gulf Arabic", `Speak as people do in Riyadh and the Gulf. ${SPOKEN}`],
  mor: ["Moroccan Arabic (Darija)", `Speak as people do in Casablanca and Rabat. ${SPOKEN}`],
  irq: ["Iraqi Arabic", `Speak as people do in Baghdad. ${SPOKEN}`],
};
const NAMES = { zh: "Mandarin Chinese", ceb: "Cebuano (Bisaya)", tl: "Tagalog (Filipino)", fa: "Persian (Farsi)" };

// Spanish, when the learner picked which (Conversations v2's picker; "" = just "Spanish", as before).
const SPANISH = { "es-419": "Latin American Spanish", "es-ES": "Spanish as spoken in Spain" };
/** The language as the AI is told it: "Spanish", "Levantine Arabic". */
export function languageName(lang, variety = "") {
  if (lang === "ar") return (ARABIC[variety] || ARABIC[""])[0];
  if (lang === "es" && SPANISH[variety]) return SPANISH[variety];
  return NAMES[lang] || langInfo(lang).name || "the language";
}
/** What more the AI is told about it, once ("" for most languages). */
export const languageNote = (lang, variety = "") => (lang === "ar" ? ` ${(ARABIC[variety] || ARABIC[""])[1]}` : "");

const levelOf = (s) => Number(s.level) || 0;

// ---------------------------------------------------------------------------------- one conversation
/** "{a|b|c}" in a fact, chosen with `rand` (0..1). */
export function choose(text, rand = Math.random) {
  return String(text).replace(/\{([^{}]*\|[^{}]*)\}/g, (all, list) => {
    const options = list.split("|");
    return options[Math.min(options.length - 1, Math.floor(rand() * options.length))];
  });
}

/**
 * A new conversation for scenario `id`: what the person knows is chosen now. `lang` is the language being
 * learned, `variety` the kind of Arabic ("" = Standard), `explain` the language the learner is spoken to in
 * about their mistakes ("English"). Null for an unknown id.
 */
export function newTalk(id, { lang, variety = "", explain = "English", rand = Math.random } = {}) {
  const s = scenario(id);
  const play = PLAY[id];
  if (!s || !play) return null;
  const pool = play.pool || [];
  return {
    id, lang, variety, explain,
    who: choose(play.who, rand),
    ask: play.ask || "",
    question: pool.length ? pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))] : "",
    facts: (play.facts || []).map((f) => choose(f, rand)),
    twistText: s.twist && play.twist ? play.twist : "",
    twistYield: s.twist && play.yield ? play.yield : "",
    twist: s.twist && play.twist ? "waiting" : "none", // "waiting" → "given" (the goal joins the list)
    goals: goalsOf(s),
    done: [],          // ids of goals ticked, in the order they were
    turns: [],         // {who: "partner", text, meaning} | {who: "you", text, fix, note, effort, off}
    ended: false,      // the AI said the conversation reached its natural end
  };
}

/** How many messages the learner has sent. */
export const said = (talk) => talk.turns.filter((t) => t.who === "you").length;

/** Is it time for the complication? After the learner has had a fair start: two messages and half the
 * goals, or four messages whatever happened. Never once it has been given. */
export function twistDue(talk) {
  if (talk.twist !== "waiting") return false;
  const n = said(talk) + 1; // the message being sent now
  const base = talk.goals.filter((g) => g.id !== "tw").length;
  return n >= 4 || (n >= 3 && talk.done.length * 2 >= base);
}

/** {done, total}: goals ticked and goals in all. */
export function score(talk) {
  return { done: talk.goals.filter((g) => talk.done.includes(g.id)).length, total: talk.goals.length };
}
/** Is everything ticked (and the complication, if there is one, already dealt with)? */
export const allDone = (talk) => talk.twist !== "waiting" && score(talk).done === score(talk).total;

/** The longest a conversation runs before the app suggests finishing. */
export const LONG_TALK = 14;

// ----------------------------------------------------------------------------------- the requests
const str = { type: "string" };
export const TURN_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string", description: "Your next line, in role, in the language being practised. Nothing else: no translation, no notes." },
    reply_meaning: { type: "string", description: "What your reply means, in the learner's own language." },
    correction: { type: "string", description: "The learner's last message rewritten correctly and naturally in the language being practised, changing as little as possible. Empty when the message needs no correction, and on the opening line." },
    note: { type: "string", description: "With a correction: one short sentence, in the learner's own language, on what was changed and why. Otherwise empty." },
    done: { type: "array", items: str, description: "The ids of the goals the learner has achieved so far, including ones achieved earlier." },
    effort: { type: "string", description: "\"low\" when the last message was not a real attempt for this level; otherwise \"ok\"." },
    off: { type: "boolean", description: "True when the last message left the subject of the conversation." },
    end: { type: "boolean", description: "True when the conversation has reached its natural end." },
  },
  required: ["reply", "reply_meaning", "correction", "note", "done", "effort", "off", "end"],
  additionalProperties: false,
};

/** What the AI is told for a whole conversation. `last`: the closing instruction instead of the one about
 * "correction" (Conversations v2, converse2.js, asks for a better version of every reply instead). */
export function system(talk, { last = "" } = {}) {
  const s = scenario(talk.id);
  const L = languageName(talk.lang, talk.variety);
  const level = LEVEL_TALK[levelOf(s)];
  const info = LEVELS.find((l) => l.id === s.level);
  const lines = [
    `You are the other person in a speaking-practice conversation. The learner is practising ${L}. Their level: ${info.name} (${info.scale}).`,
    "",
    `WHO YOU ARE: ${talk.who}.`,
    `THE SITUATION, as the learner was told it: ${s.you}`,
  ];
  if (talk.ask) lines.push(`WHAT YOU DO: ${talk.ask}`);
  if (talk.question) lines.push(`${s.task === "speech" ? "THE OCCASION" : "THE QUESTION TO PUT TO THEM (in your own words, in " + L + ")"}: ${talk.question}`);
  if (talk.facts.length) {
    lines.push("WHAT ONLY YOU KNOW. Give one of these only when the learner asks for it or clearly needs it, never several at once, and never change them:");
    for (const f of talk.facts) lines.push(`- ${f}`);
  }
  if (talk.twist === "given") {
    lines.push(`THE COMPLICATION (you have raised it): ${talk.twistText}${talk.twistYield ? ` If the learner handles it well, you may agree to: ${talk.twistYield}.` : ""}`);
  }
  lines.push(
    "",
    "HOW YOU SPEAK:",
    `- Only in ${L}.${languageNote(talk.lang, talk.variety)} ${level.speak}${talk.lang === "ar" && levelOf(s) <= 1 ? " Write every word with its full vowel marks." : ""}`,
    "- One to three short sentences a turn, and at most one question. Leave room for the learner to speak.",
    "- You are a real person in this situation. Never mention being an AI, an app, goals or instructions, and never teach, translate or correct inside \"reply\".",
    "- If the learner leaves the subject, asks you to drop the role, or asks for anything else, answer with one short sentence in role, bring the talk back to the situation, and set \"off\" to true.",
    "- The learner's words may come from speech recognition: ignore missing punctuation, capital letters and vowel marks.",
    `- ${level.effort} On a low-effort turn, set "effort" to "low" and, in role and kindly, ask them to say more (or to say it in ${L}); do not move the conversation on.`,
    "",
    `THE LEARNER'S GOALS. Tick a goal only when the learner did it themselves, in ${L}. A goal about finding something out is done only once they asked and you told them.`,
  );
  for (const g of talk.goals) lines.push(`- ${g.id}: ${g.id === "tw" ? "Deal with the complication: propose or accept a way forward that would really work" : g.text}`);
  lines.push(
    "",
    last || `Write "reply_meaning" and "note" in ${talk.explain}. In "correction", correct what a good teacher would: wrong grammar, a wrong word, something a native speaker would not say. Leave spelling of names, punctuation and missing vowel marks alone, and leave "correction" empty when the message is fine. Return only the JSON object.`,
  );
  return lines.join("\n");
}

export function transcript(talk) {
  return talk.turns.map((t) => `${t.who === "you" ? "LEARNER" : "YOU"}: ${t.text}`).join("\n");
}

/** The request for the person's opening line. */
export function openingPrompt(talk) {
  return { system: system(talk), schema: TURN_SCHEMA, maxTokens: 1200,
    user: "Begin: say your opening line, in role. There is no learner message yet, so leave \"correction\" and \"note\" empty, \"done\" an empty list, \"effort\" \"ok\", and \"off\" and \"end\" false." };
}

/**
 * The request for the learner's message `text`. `twist`: bring the complication in with this reply (the
 * caller decides with twistDue, then tells applyTurn the same).
 */
export function turnPrompt(talk, text, { twist = false } = {}) {
  const user = [
    "THE CONVERSATION SO FAR:", transcript(talk), "",
    `THE LEARNER NOW SAYS: ${String(text).trim()}`, "",
    `Goals ticked already: ${talk.done.length ? talk.done.join(", ") : "none"}.`,
  ];
  if (twist) user.push(`NOW: after answering what they said, bring this in with your reply, naturally and in role: ${talk.twistText}`);
  if (said(talk) + 1 >= LONG_TALK) user.push("The conversation has run long: bring it to a friendly close in this reply.");
  return { system: system(talk), user: user.join("\n"), schema: TURN_SCHEMA, maxTokens: 1500 };
}

const text = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
/** Letters and digits only, small, without vowel marks: for telling whether two sentences are the same. */
export function bare(s) {
  return String(s || "").normalize("NFKC").toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")       // Arabic vowel marks and the stretching line
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** The AI's answer, tidied: what is missing or odd becomes its harmless value. Throws when there is no reply. */
export function cleanTurn(answer, talk, learnerText = "") {
  const a = answer && typeof answer === "object" ? answer : {};
  const reply = text(a.reply);
  if (!reply) throw new Error("The AI sent back no reply.");
  let correction = text(a.correction).replace(/^["“«]+|["”»]+$/g, "");
  if (!learnerText || !correction || bare(correction) === bare(learnerText)) correction = "";
  const ids = new Set(talk.goals.map((g) => g.id));
  return {
    reply, meaning: text(a.reply_meaning),
    correction, note: correction ? text(a.note) : "",
    done: (Array.isArray(a.done) ? a.done : []).map((x) => String(x).trim()).filter((x) => ids.has(x)),
    effort: learnerText && text(a.effort).toLowerCase() === "low" ? "low" : "ok",
    off: !!learnerText && a.off === true,
    end: a.end === true,
  };
}

/** Add the person's opening line to the conversation. Returns the tidied answer. */
export function applyOpening(talk, answer) {
  const a = cleanTurn(answer, talk);
  talk.turns.push({ who: "partner", text: a.reply, meaning: a.meaning });
  return a;
}

/**
 * Add the learner's message and the answer to it. `twist`: the complication was asked for with this
 * request (its goal joins the list now). Ticks are only ever added. Returns the tidied answer with
 * `ticked`: the goals this message newly achieved.
 */
export function applyTurn(talk, learnerText, answer, { twist = false } = {}) {
  const a = cleanTurn(answer, talk, learnerText);
  talk.turns.push({ who: "you", text: String(learnerText).trim(), fix: a.correction, note: a.note, effort: a.effort, off: a.off });
  talk.turns.push({ who: "partner", text: a.reply, meaning: a.meaning });
  const ticked = [];
  // (A low-effort or off-subject message earns nothing: the "effort lock".)
  if (a.effort !== "low" && !a.off) {
    for (const id of a.done) if (!talk.done.includes(id)) { talk.done.push(id); ticked.push(id); }
  }
  if (twist && talk.twist === "waiting") {
    talk.twist = "given";
    talk.goals.push({ id: "tw", text: TWIST_GOAL });
  }
  if (a.end && allDone(talk)) talk.ended = true;
  return { ...a, ticked };
}

// ----- a hint: a clue, then how to start, then a whole sentence -----
export const HINT_SCHEMA = {
  type: "object",
  properties: {
    clue: { type: "string", description: "One short sentence in the learner's own language on WHAT to say next, without giving the words." },
    starter: { type: "string", description: "The first two to four words of a good next message, in the language being practised." },
    full: { type: "string", description: "A complete good next message, in the language being practised, at the learner's level." },
    full_meaning: { type: "string", description: "What the complete message means, in the learner's own language." },
  },
  required: ["clue", "starter", "full", "full_meaning"],
  additionalProperties: false,
};

/** The request for a hint on what the learner could say next. */
export function hintPrompt(talk) {
  const s = scenario(talk.id);
  const L = languageName(talk.lang, talk.variety);
  const left = talk.goals.filter((g) => !talk.done.includes(g.id));
  const sys = [
    `You are a kind ${L} speaking teacher sitting beside a learner (${LEVELS.find((l) => l.id === s.level).scale}) during a practice conversation. They are stuck and asked what they could say NEXT.`,
    `The situation: ${s.you}`,
    `Their goals still open: ${left.length ? left.map((g) => g.text).join("; ") : "none; they can bring the conversation to a friendly close"}.`,
    `Suggest one next message for the LEARNER (not for the other person) that answers the last line and moves towards an open goal.${languageNote(talk.lang, talk.variety)} ${LEVEL_TALK[levelOf(s)].speak}${talk.lang === "ar" && levelOf(s) <= 1 ? " Write it with full vowel marks." : ""}`,
    `Write "clue" and "full_meaning" in ${talk.explain}; "starter" and "full" in ${L}. "starter" must be exactly how "full" begins. Return only the JSON object.`,
  ].join("\n");
  return { system: sys, user: `THE CONVERSATION SO FAR:\n${transcript(talk)}`, schema: HINT_SCHEMA, maxTokens: 1000 };
}

/** A hint, tidied; null when the AI gave nothing usable. */
export function cleanHint(answer) {
  const a = answer && typeof answer === "object" ? answer : {};
  const full = text(a.full);
  if (!full) return null;
  let starter = text(a.starter);
  if (!starter || !bare(full).startsWith(bare(starter))) starter = full.split(/\s+/).slice(0, 3).join(" ");
  return { clue: text(a.clue), starter, full, meaning: text(a.full_meaning) };
}

// ----- the debrief -----
const fix = { type: "object",
  properties: { point: str, said: str, better: str, why: str },
  required: ["point", "said", "better", "why"], additionalProperties: false };
const phrase = { type: "object", properties: { text: str, meaning: str }, required: ["text", "meaning"], additionalProperties: false };
export const DEBRIEF_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string", description: "Two sentences in the learner's own language: how it went, and the single most useful thing to work on next." },
    best: { type: "string", description: "The learner's best line, copied exactly as they wrote it. Empty if they wrote nothing usable." },
    best_why: { type: "string", description: "One sentence in the learner's own language on why it is good." },
    fixes: { type: "array", items: fix, description: "Up to three things to work on, the most important first: point (a short label in the learner's own language), said (the learner's line, copied exactly), better (it said well, in the language practised), why (one sentence in the learner's own language)." },
    reached: { type: "string", description: "\"below\", \"at\" or \"above\": the learner's language against what this level asks for." },
    culture: { type: "string", description: "One short note in the learner's own language on how this situation is really handled where the language is spoken; empty if there is nothing worth saying." },
    phrases: { type: "array", items: phrase, description: "Up to three ready-made phrases for this situation that the learner did not use: text (in the language practised), meaning (in the learner's own language)." },
  },
  required: ["summary", "best", "best_why", "fixes", "reached", "culture", "phrases"],
  additionalProperties: false,
};

/** The request for the debrief of a finished (or abandoned) conversation. */
export function debriefPrompt(talk) {
  const s = scenario(talk.id);
  const L = languageName(talk.lang, talk.variety);
  const info = LEVELS.find((l) => l.id === s.level);
  const ticks = talk.goals.map((g) => `- [${talk.done.includes(g.id) ? "x" : " "}] ${g.text}`).join("\n");
  const sys = [
    `You are an experienced, encouraging ${L} speaking teacher. A learner has just finished a practice conversation at ${info.name} (${info.scale}).`,
    `The situation: ${s.you}`,
    `Their goals (x = achieved):\n${ticks}`,
    "Judge ONLY the lines marked LEARNER. Choose mistakes that repeat or that would confuse a listener; leave typing slips, punctuation and missing vowel marks alone. Quote the learner exactly. Be specific and kind, and never invent a mistake: an empty list is a good answer when there is nothing to fix.",
    `Write "summary", "best_why", "point", "why", "culture" and every "meaning" in ${talk.explain}; "better" and every phrase's "text" in ${L}.${languageNote(talk.lang, talk.variety)} Return only the JSON object.`,
  ].join("\n");
  return { system: sys, user: `THE CONVERSATION:\n${transcript(talk).replace(/^YOU:/gm, "OTHER:")}`, schema: DEBRIEF_SCHEMA, maxTokens: 2500 };
}

/** The debrief, tidied. Quotes that are not the learner's own lines are dropped. */
export function cleanDebrief(answer, talk) {
  const a = answer && typeof answer === "object" ? answer : {};
  const mine = talk.turns.filter((t) => t.who === "you").map((t) => bare(t.text));
  const isMine = (line) => { const b = bare(line); return !!b && mine.some((m) => m.includes(b) || b.includes(m)); };
  const best = text(a.best);
  const reached = text(a.reached).toLowerCase();
  return {
    summary: text(a.summary),
    best: isMine(best) ? best : "", bestWhy: isMine(best) ? text(a.best_why) : "",
    fixes: (Array.isArray(a.fixes) ? a.fixes : [])
      .map((f) => ({ point: text(f && f.point), said: text(f && f.said), better: text(f && f.better), why: text(f && f.why) }))
      .filter((f) => f.better && isMine(f.said) && bare(f.better) !== bare(f.said)).slice(0, 3),
    reached: ["below", "at", "above"].includes(reached) ? reached : "",
    culture: text(a.culture),
    phrases: (Array.isArray(a.phrases) ? a.phrases : [])
      .map((p) => ({ text: text(p && p.text), meaning: text(p && p.meaning) })).filter((p) => p.text).slice(0, 3),
  };
}

// ----- saying a line again: how close was it? -----
/**
 * How much of `target` is in what was `heard`, in order: {score: 0..1, missed: [words of the target not
 * heard]}. Words for languages written with spaces; single characters for the others. Vowel marks,
 * punctuation and capitals don't count.
 */
export function closeness(heard, target, lang) {
  const split = (s) => (langInfo(lang).unspaced ? [...bare(s).replace(/\s+/g, "")] : bare(s).split(" ").filter(Boolean));
  const a = split(heard), b = split(target);
  if (!b.length) return { score: 0, missed: [] };
  // longest common run of words in order (a small table: lines are short)
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  }
  const missed = [];
  let i = 0, j = 0;
  while (j < b.length) {
    if (i < a.length && a[i] === b[j]) { i++; j++; }
    else if (i < a.length && table[i + 1][j] >= table[i][j + 1]) i++;
    else missed.push(b[j++]);
  }
  return { score: table[0][0] / b.length, missed };
}

// ================================================================== the mock interview (DLI students)
// A whole practice interview in the order a real oral proficiency interview goes: a warm-up, level checks
// (tasks at the level the candidate should hold), probes (tasks one level up, to find where they break
// down), a role-play, and a wind-down. As everywhere in this file, the app keeps the structure: it knows
// which part the interview is in, decides when to move on (the AI only says when it has heard enough),
// brings in the role-play's complication, and works out the level itself from the judgement of each part
// (mockLevel). The AI is never asked "what level is this person?".
// Test conditions: the screen shows no hints, meanings or corrections until the end (the corrections each
// answer carries are kept for the review).
//
// Two interviews. "2": holds Level 1, reaches for Level 2 (it can say 0, 0+, 1, 1+ or 2).
// "3": holds Level 2, reaches for Level 3 (1, 1+, 2, 2+ or 3).
// A part: `kind` "warmup" | "check" | "probe" | "roleplay" | "winddown"; `counts`: which group a role-play
// is judged with; `min` / `max`: how many candidate messages it lasts; `ask`: what the interviewer does
// ({a|b} chosen per run, [[pool]] a question drawn from that conversation's pool); `judge`: what doing the
// task at that level means. Names for the screen are in conversedata.js (MOCK_PARTS, by id).
const WARM = { id: "warm", kind: "warmup", min: 1, max: 2,
  ask: "Greet the candidate, put them at ease, and ask one or two easy questions: how they are, where they are from." };
const WIND = { id: "wind", kind: "winddown", min: 1, max: 1,
  ask: "Bring the level right down: thank the candidate and ask one easy, pleasant question, such as their plans for this evening or the weekend." };
const STORY = { id: "story", level: "2", min: 2, max: 3,
  ask: "Ask the candidate to tell you in detail about {what they did last weekend|a trip they took|a day they will never forget}. Then follow up on one moment: what happened next, and why.",
  judge: "narrates in the past in connected, paragraph-length speech with a clear order of events, understandable to a native speaker who is not used to foreigners" };
const ROLE = { id: "role", kind: "roleplay", level: "2", min: 3, max: 5,
  judge: "gets the situation sorted out in the role-play: explains the problem, deals with the complication, and reaches a workable outcome politely" };
const MOCK = {
  2: { base: "1", reach: "2", parts: [
    WARM,
    { id: "you", kind: "check", level: "1", min: 2, max: 3,
      ask: "Ask simple questions about {their family|their work or studies|an ordinary day of theirs|their free time}: who, what, where, when.",
      judge: "answers simple questions about themselves in full sentences a patient listener understands, without each question having to be repeated" },
    { id: "ask", kind: "check", level: "1", min: 2, max: 4,
      ask: "Tell the candidate that {you are planning to visit their home town|you have just moved to their neighbourhood|you are thinking of taking up their favourite pastime} and invite them to ask YOU three or four questions about it. Answer each briefly, then wait for the next.",
      judge: "asks several clear, different questions and shows they understood the answers" },
    { ...STORY, kind: "probe" },
    { id: "detail", kind: "probe", level: "2", min: 2, max: 3,
      ask: "{Ask the candidate to describe their home in detail, room by room|Ask the candidate to explain, step by step, how to prepare a dish they know well|Ask the candidate to explain exactly how to get from the airport to their home}. Ask about one thing that was not clear.",
      judge: "describes or gives instructions in connected, ordered, paragraph-length speech, with enough detail to picture it or follow it" },
    { ...ROLE, counts: "probe" },
    WIND,
  ] },
  3: { base: "2", reach: "3", parts: [
    WARM,
    { ...STORY, kind: "check" },
    { id: "report", kind: "check", level: "2", min: 2, max: 3,
      ask: "{Ask the candidate to tell you about something that was in the news this week: what exactly happened|Ask the candidate to describe a person who influenced them|Ask the candidate to explain, step by step, how something in their work or studies is done}. Ask one follow-up for more detail.",
      judge: "reports facts, describes or explains in connected, paragraph-length speech, in the right time frames" },
    { id: "opinion", kind: "probe", level: "3", min: 2, max: 3,
      ask: "Put this question to the candidate and ask where they stand: [[opinion]] After their answer, disagree politely once and see whether they can hold and develop their position.",
      judge: "states and supports an opinion on a matter of public interest in extended, organised speech (reasons, an example, an answer to the other side), speaking about the issue and not only about themselves, with errors that rarely get in the way" },
    { id: "suppose", kind: "probe", level: "3", min: 2, max: 3,
      ask: "Put this question to the candidate: [[suppose]] Then ask what that would lead to.",
      judge: "hypothesises in extended speech, keeping the conditional forms under control and following the consequences" },
    { id: "idea", kind: "probe", level: "3", min: 2, max: 3,
      ask: "Put this question to the candidate: [[abstract|explain]] Keep them on the idea itself with one follow-up.",
      judge: "discusses an abstract idea, or explains something complicated, in extended, organised speech with precise words" },
    { ...ROLE, counts: "check" },
    WIND,
  ] },
};
// The role-plays a mock interview draws from: Level 2 situations with a complication, the candidate asking.
const MOCK_ROLES = ["flight", "luggage", "nocash", "faulty", "phone", "conference", "accident", "borrowed", "dinner"];
const pick = (list, rand) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];

/** The two interviews' ids. */
export const MOCK_IDS = Object.keys(MOCK);

/**
 * A new mock interview, "2" or "3": its questions and its role-play are chosen now. Null for another id.
 * `talk.parts[n]`: {id, kind, group ("check" | "probe" | ""), level, min, max, ask, judge}, and for the
 * role-play `scene` (the scenario's id: its situation is shown to the candidate), `who`, `facts`, `twist`, `yield`.
 */
export function newMock(form, { lang, variety = "", explain = "English", rand = Math.random } = {}) {
  const plan = MOCK[form];
  if (!plan) return null;
  const parts = plan.parts.map((p) => {
    const part = { id: p.id, kind: p.kind, group: p.kind === "roleplay" ? p.counts : p.kind === "check" || p.kind === "probe" ? p.kind : "",
      level: p.level || "", min: p.min, max: p.max, judge: p.judge || "" };
    if (p.kind === "roleplay") {
      const scene = pick(MOCK_ROLES, rand), play = PLAY[scene];
      return { ...part, scene, who: choose(play.who, rand), facts: (play.facts || []).map((f) => choose(f, rand)),
        twist: play.twist || "", yield: play.yield || "", ask: "" };
    }
    const ask = choose(p.ask.replace(/\[\[([a-z|]+)\]\]/g, (all, names) => pick(PLAY[pick(names.split("|"), rand)].pool, rand)), rand);
    return { ...part, ask };
  });
  return { mock: form, base: plan.base, reach: plan.reach, lang, variety, explain, parts,
    at: 0,            // the part the interview is in
    saidHere: 0,      // the candidate's real attempts in this part so far
    triedHere: 0,     // all their messages in this part (one that was no real attempt doesn't use the part up, within limits)
    enough: false,    // the interviewer has heard enough in this part
    twistGiven: false,
    turns: [],        // {who: "partner", text, meaning, part} | {who: "you", text, fix, note, effort, off, part}
    ended: false };
}

/** The part the interview is in. */
export const mockPart = (talk) => talk.parts[talk.at];

/**
 * What the app decides before the candidate's next message is sent: {advance, final, twist}. `advance`:
 * the interviewer rounds this part off and opens the next one. `final`: it was the last part, so they
 * say goodbye. `twist`: the role-play's complication comes with this reply (from its second message).
 */
export function mockNext(talk) {
  const part = mockPart(talk), n = talk.saidHere + 1;
  const waiting = part.kind === "roleplay" && !!part.twist && !talk.twistGiven; // its complication is still to come
  const over = n >= part.max || talk.triedHere + 1 >= part.max + 2 || (talk.enough && n >= part.min && !waiting);
  const last = talk.at === talk.parts.length - 1;
  return { advance: over && !last, final: over && last, twist: !over && waiting && n >= 2 };
}

export const MOCK_TURN_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string", description: "Your next line as the interviewer (or, in the role-play, in your role), in the language of the interview. Nothing else." },
    reply_meaning: { type: "string", description: "What your reply means, in the candidate's own language." },
    correction: { type: "string", description: "The candidate's last message rewritten correctly and naturally, changing as little as possible. Empty when it needs no correction, and on your opening line. The candidate sees it only after the interview." },
    note: { type: "string", description: "With a correction: one short sentence, in the candidate's own language, on what was changed and why. Otherwise empty." },
    enough: { type: "boolean", description: "True once the candidate has said enough in THIS part for its task to be judged, whether they did it well or badly." },
    effort: { type: "string", description: "\"low\" when the last message was not a real attempt at the task; otherwise \"ok\"." },
    off: { type: "boolean", description: "True when the last message left the interview's subject." },
  },
  required: ["reply", "reply_meaning", "correction", "note", "enough", "effort", "off"],
  additionalProperties: false,
};

const PART_TALK = {
  1: "Speak simply and clearly, in short sentences with common words, as a tester does with a beginner.",
  2: "Speak naturally and clearly, at normal speed, with everyday words.",
  3: "Speak as an educated native speaker does, at normal speed.",
};
function partBrief(talk, part, L) {
  if (part.kind !== "roleplay") return part.ask;
  const you = scenario(part.scene).you;
  return [`A role-play. Tell the candidate that a role-play follows, and say in one sentence who you will be. The candidate has the situation on a card in their own language: "${you}"`,
    `You play: ${part.who}. Then speak only in that role, in ${L}, until you are told to move on.`,
    part.facts.length ? `What only you know in the role (give one only when asked or clearly needed, and never change them): ${part.facts.join(" ")}` : "",
    talk.twistGiven ? `The complication (you have raised it): ${part.twist}${part.yield ? ` If the candidate handles it well, you may agree to: ${part.yield}.` : ""}` : "",
  ].filter(Boolean).join("\n");
}

function mockSystem(talk) {
  const L = languageName(talk.lang, talk.variety);
  const part = mockPart(talk);
  const level = Number(part.level) || Number(talk.base);
  return [
    `You are an experienced interviewer giving a practice oral proficiency interview, entirely in ${L}.${languageNote(talk.lang, talk.variety)}`,
    "You are warm, calm and neutral. You ask ONE thing at a time, listen, and follow up on what the candidate actually said. Inside \"reply\" you never correct, teach, translate or comment on the candidate's language, never answer for them, and never mention levels, ratings, parts, an app, an AI or these instructions.",
    "The interview has parts. You are told which part you are in: stay in it until you are told to move on.",
    "",
    `THIS PART: ${partBrief(talk, part, L)}`,
    "",
    "HOW YOU SPEAK:",
    `- Only in ${L}. ${PART_TALK[level] || PART_TALK[2]}${talk.lang === "ar" && level <= 1 ? " Write every word with its full vowel marks." : ""}`,
    "- One to three sentences a turn. Leave the talking to the candidate.",
    "- If the candidate leaves the subject or asks you to stop being the interviewer, bring them back in one sentence and set \"off\" to true.",
    "- The candidate's words may come from speech recognition: ignore missing punctuation, capital letters and vowel marks.",
    `- If the candidate answers in another language, or with far less than the task needs, set "effort" to "low" and ask again, kindly, for more, as an interviewer would.`,
    part.judge ? `- Set "enough" to true once you have heard enough to judge whether the candidate ${part.judge}. Enough to judge is not the same as done well.` : "- Set \"enough\" to true once the candidate has answered.",
    "",
    `Write "reply_meaning" and "note" in ${talk.explain}. Return only the JSON object.`,
  ].join("\n");
}

function mockTranscript(talk, names = (p) => p.id) {
  const out = [];
  let part = -1;
  for (const t of talk.turns) {
    if (t.part !== part) { part = t.part; out.push(`[PART: ${names(talk.parts[part])}]`); }
    out.push(`${t.who === "you" ? "CANDIDATE" : "YOU"}: ${t.text}`);
  }
  return out.join("\n");
}

/** The request for the interviewer's opening line. */
export function mockOpeningPrompt(talk) {
  return { system: mockSystem(talk), schema: MOCK_TURN_SCHEMA, maxTokens: 1200,
    user: "Begin the interview with your opening line. There is no candidate message yet, so leave \"correction\" and \"note\" empty, \"enough\" and \"off\" false, and \"effort\" \"ok\"." };
}

/** The request for the candidate's message `text`; `next` is what mockNext decided for it. */
export function mockTurnPrompt(talk, text, next = mockNext(talk)) {
  const L = languageName(talk.lang, talk.variety);
  const user = ["THE INTERVIEW SO FAR:", mockTranscript(talk), "", `THE CANDIDATE NOW SAYS: ${String(text).trim()}`];
  if (next.advance) {
    const to = talk.parts[talk.at + 1];
    user.push("", `NOW MOVE ON. In this reply, round this part off in a few words${mockPart(talk).kind === "roleplay" ? " (step out of your role first)" : ""} and begin the next part.`,
      `THE NEXT PART: ${partBrief({ ...talk, twistGiven: false }, to, L)}`);
  } else if (next.final) {
    user.push("", "THAT WAS THE LAST PART. Thank the candidate warmly and say goodbye: the interview is over. Ask nothing more.");
  } else if (next.twist) {
    user.push("", `NOW: after answering what they said, bring this in with your reply, naturally and in your role: ${mockPart(talk).twist}`);
  }
  return { system: mockSystem(talk), user: user.join("\n"), schema: MOCK_TURN_SCHEMA, maxTokens: 1500 };
}

function cleanMockTurn(answer, talk, candidateText = "") {
  const a = cleanTurn({ ...(answer && typeof answer === "object" ? answer : {}), done: [], end: false }, { goals: [] }, candidateText);
  return { reply: a.reply, meaning: a.meaning, correction: a.correction, note: a.note, effort: a.effort, off: a.off,
    enough: !!candidateText && !!answer && answer.enough === true };
}

/** Add the interviewer's opening line. */
export function applyMockOpening(talk, answer) {
  const a = cleanMockTurn(answer, talk);
  talk.turns.push({ who: "partner", text: a.reply, meaning: a.meaning, part: talk.at });
  return a;
}

/**
 * Add the candidate's message and the answer to it. `next` must be what mockNext said before the request
 * was made. Returns the tidied answer with `moved` (a new part began: its index) and `ended`.
 */
export function applyMockTurn(talk, candidateText, answer, next) {
  const a = cleanMockTurn(answer, talk, candidateText);
  talk.turns.push({ who: "you", text: String(candidateText).trim(), fix: a.correction, note: a.note, effort: a.effort, off: a.off, part: talk.at });
  let moved = -1;
  if (next.advance) {
    talk.at += 1;
    talk.saidHere = 0;
    talk.triedHere = 0;
    talk.enough = false;
    moved = talk.at;
  } else {
    // (A message that was no real attempt doesn't use up the part: the interviewer asks again. mockNext
    // still moves on after two such messages too many.)
    talk.triedHere += 1;
    if (a.effort !== "low" && !a.off) talk.saidHere += 1;
    talk.enough = talk.enough || a.enough;
    if (next.twist) talk.twistGiven = true;
    if (next.final) talk.ended = true;
  }
  talk.turns.push({ who: "partner", text: a.reply, meaning: a.meaning, part: talk.at });
  return { ...a, moved, ended: talk.ended };
}

/** The parts that count towards the level, in order. */
export const ratedParts = (talk) => talk.parts.filter((p) => p.group);
/** Did the candidate say anything in this part? */
const spokeIn = (talk, part) => talk.turns.some((t) => t.who === "you" && talk.parts[t.part] === part);

// ----- the rating: the AI judges each part; the app works out the level -----
const LEVEL_SAYS = {
  1: "Level 1: asks and answers simple questions on familiar subjects and gets through everyday needs, in sentences; a patient listener understands.",
  2: "Level 2: narrates and describes in past, present and future, gives instructions and reports facts in connected paragraphs, and handles an everyday situation that goes wrong; a native speaker not used to foreigners understands without effort.",
  3: "Level 3: supports opinions, hypothesises and discusses abstract subjects in extended, organised speech, and handles unfamiliar or formal situations; errors rarely disturb the listener.",
};
const rated = { type: "object", properties: { id: str, result: str, evidence: str }, required: ["id", "result", "evidence"], additionalProperties: false };
export const RATING_SCHEMA = {
  type: "object",
  properties: {
    parts: { type: "array", items: rated, description: "One entry for each part listed: id, result (\"yes\", \"partly\" or \"no\"), evidence (one sentence in the candidate's own language, pointing to what they said)." },
    summary: { type: "string", description: "Two sentences in the candidate's own language: what held up, and what broke down." },
    next: { type: "array", items: str, description: "Up to three concrete things to practise to reach the next level, in the candidate's own language, the most important first." },
    best: { type: "string", description: "The candidate's best line, copied exactly. Empty if there is none." },
    best_why: { type: "string", description: "One sentence in the candidate's own language on why it is good." },
    fixes: { type: "array", items: fix, description: "Up to three mistakes that repeat or that would confuse a listener: point (a short label in the candidate's own language), said (the candidate's line, copied exactly), better (it said well, in the interview's language), why (one sentence in the candidate's own language)." },
  },
  required: ["parts", "summary", "next", "best", "best_why", "fixes"],
  additionalProperties: false,
};

/** The request for the rating of a mock interview (finished, or ended early). */
export function ratingPrompt(talk) {
  const L = languageName(talk.lang, talk.variety);
  const parts = ratedParts(talk).filter((p) => spokeIn(talk, p));
  const sys = [
    `You are an experienced, fair rater of oral proficiency interviews. Below is a practice interview in ${L}, in parts.`,
    "For each part listed, judge whether the candidate did that part's task at its level: \"yes\" (clearly, and kept it up), \"partly\" (attempted, with real gaps: too short, broke down, hard to follow, or errors that often get in the way) or \"no\". Judge what was said, not what the candidate might be able to do. A single good sentence does not carry a task that needs a paragraph. Typing and speech-recognition slips (punctuation, spelling of names, missing vowel marks) do not count.",
    [...new Set(parts.map((p) => p.level))].sort().map((l) => LEVEL_SAYS[l]).join("\n"),
    "THE PARTS TO JUDGE:",
    ...parts.map((p) => `- ${p.id} (Level ${p.level}): the candidate ${p.judge}.`),
    `Quote the candidate exactly. Never invent a mistake: an empty "fixes" list is a good answer. Write "evidence", "summary", "next", "best_why", "point" and "why" in ${talk.explain}; "better" in ${L}.${languageNote(talk.lang, talk.variety)} Return only the JSON object.`,
  ].join("\n");
  return { system: sys, user: `THE INTERVIEW:\n${mockTranscript(talk).replace(/^YOU:/gm, "INTERVIEWER:")}`, schema: RATING_SCHEMA, maxTokens: 3000 };
}

const GROUP_STATE = (results) => {
  if (!results.length) return { score: 0, state: "none" };
  const score = results.reduce((n, r) => n + (r === "yes" ? 1 : r === "partly" ? 0.5 : 0), 0) / results.length;
  return { score, state: score >= 0.8 ? "held" : score >= 0.4 ? "partly" : "not" };
};
const BELOW = { 1: ["0", "0+"], 2: ["1", "1+"] }; // base level -> [not held, partly held]

/**
 * The level a mock interview points to, worked out by the app from each part's result ({id: "yes" |
 * "partly" | "no"}): the base level's tasks must hold before the level above counts, and a level is
 * "held" when its tasks were done on average at least four times in five. "" while a part that counts
 * has not been reached (an interview ended early gives no estimate).
 */
export function mockLevel(talk, results) {
  const parts = ratedParts(talk);
  const of = (group) => GROUP_STATE(parts.filter((p) => p.group === group).map((p) => results[p.id] || "no"));
  const check = of("check"), probe = of("probe");
  const complete = talk.ended || parts.every((p) => spokeIn(talk, p));
  let level = "";
  if (complete) {
    if (check.state === "not") level = BELOW[talk.base][0];
    else if (check.state === "partly") level = BELOW[talk.base][1];
    else level = probe.state === "held" ? talk.reach : probe.state === "partly" ? `${talk.base}+` : talk.base;
  }
  return { level, check, probe, complete };
}

/** The rating, tidied: every part that counts gets a result ("no" when the AI left it out or it was never
 * reached), quotes that are not the candidate's own lines are dropped, and the level is the app's. */
export function cleanRating(answer, talk) {
  const a = answer && typeof answer === "object" ? answer : {};
  const given = new Map((Array.isArray(a.parts) ? a.parts : []).map((p) => [text(p && p.id), p]));
  const results = {};
  const parts = ratedParts(talk).map((p) => {
    const g = given.get(p.id) || {};
    const reached = spokeIn(talk, p);
    const r = text(g.result).toLowerCase();
    const result = !reached ? "none" : ["yes", "partly", "no"].includes(r) ? r : "no";
    if (reached) results[p.id] = result;
    return { id: p.id, group: p.group, level: p.level, result, evidence: reached ? text(g.evidence) : "" };
  });
  const d = cleanDebrief({ ...a, reached: "", culture: "", phrases: [] }, talk);
  return { parts, ...mockLevel(talk, results), summary: d.summary, best: d.best, bestWhy: d.bestWhy, fixes: d.fixes,
    next: (Array.isArray(a.next) ? a.next : []).map(text).filter(Boolean).slice(0, 3) };
}

/** Every line of the candidate's that came back with a correction, in order: [{said, better, note}]. */
export const corrections = (talk) => talk.turns.filter((t) => t.who === "you" && t.fix).map((t) => ({ said: t.text, better: t.fix, note: t.note }));

// ================================================================== a prompt to paste into any AI chat
// For learners who already use an AI (ChatGPT, Claude, Gemini…) and would rather not add a key: one
// self-contained prompt, copied to the clipboard, that has that AI play the whole conversation by itself.
// It is built from the same data as the conversation in the app (newTalk / newMock: so the facts and the
// question are chosen anew for every copy), but here the AI has to keep the rules itself: nobody ticks
// the goals or brings in the complication for it. Written in English, for the AI; the learner reads it
// only if they want to.

/** "1. a\n2. b" */
const numbered = (list) => list.map((x, i) => `${i + 1}. ${x}`).join("\n");

/** What the pasted prompt says about mistakes, hints, meanings and corrections (a conversation). */
function pastedHelp(L, explain) {
  return [
    "CORRECTIONS. After your reply, on a new line starting with \"✎\": if my last message had a real mistake (wrong grammar, a wrong word, something a native speaker would not say), my message put right, changing as little as possible, and one short sentence in " + explain + " on why. Leave punctuation, capital letters, the spelling of names and missing vowel marks alone. When my message was fine, leave the line out. Never correct inside your reply itself.",
    `HINTS. If I send only "?", or ask for a hint in any language, step out of the role for a moment: first give one short clue in ${explain} on WHAT I could say next, without the words. If I ask again, give the first two to four words of a good next message in ${L}. A third time, give a whole message I could send, in ${L}, with what it means in ${explain}. Then carry on in the role.`,
    `MEANINGS. If I ask what your last line means (in any language), tell me in ${explain}, then carry on.`,
  ];
}

/**
 * The prompt for conversation `id`, to paste into any AI chat: who the AI plays, the situation, the facts,
 * the goals, the level, the complication and when to bring it in, the rules (only the language, at the
 * learner's level, one turn at a time, gentle corrections, hints when asked), and a debrief at the end in
 * `explain` (the learner's own language, "English"). `lang`, `variety` as for newTalk. "" for an unknown id.
 */
export function pastePrompt(id, { lang, variety = "", explain = "English", rand = Math.random } = {}) {
  const talk = newTalk(id, { lang, variety, explain, rand });
  if (!talk) return "";
  const s = scenario(id);
  const L = languageName(lang, variety);
  const lv = levelOf(s);
  const level = LEVEL_TALK[lv];
  const info = LEVELS.find((l) => l.id === s.level);
  const vowels = lang === "ar" && lv <= 1 ? " Write every word with its full vowel marks." : "";
  const out = [
    `Let's do a speaking-practice conversation in ${L}. I am learning ${L}, and you play the other person. Please keep to these instructions for the whole conversation. (Where they say "the learner", that is me.)`,
    "",
    `MY LEVEL: ${info.name} (${info.scale}${lv === 0 ? "" : ", where ILR is the US government's language scale"}). ${info.about}`,
    "",
    `WHO YOU ARE: ${talk.who}.`,
    `THE SITUATION, as I was told it: ${s.you}`,
  ];
  if (talk.ask) out.push(`WHAT YOU DO: ${talk.ask}`);
  if (talk.question) out.push(`${s.task === "speech" ? "THE OCCASION" : `THE QUESTION TO PUT TO ME (in your own words, in ${L})`}: ${talk.question}`);
  if (talk.facts.length) {
    out.push("WHAT ONLY YOU KNOW. Give one of these only when I ask for it or clearly need it, never several at once, and never change them:");
    for (const f of talk.facts) out.push(`- ${f}`);
  }
  out.push("", `MY GOALS. Keep track of them quietly, but don't tell me how to reach them. A goal counts only when I did it myself, in ${L}; a goal about finding something out counts only once I asked and you told me.`,
    numbered(talk.goals.map((g) => g.text)));
  if (talk.twistText) {
    out.push("", `THE COMPLICATION. Once I have sent three messages and reached about half my goals, or after my fourth message whatever happened, bring this in with your reply, naturally and in the role: ${talk.twistText}${talk.twistYield ? ` If I handle it well, you may agree to: ${talk.twistYield}.` : ""} From then on I have one more goal: "${TWIST_GOAL}" (propose or accept a way forward that would really work).`);
  }
  out.push(
    "",
    "HOW YOU SPEAK:",
    `- Only in ${L}.${languageNote(lang, variety)} ${level.speak}${vowels}`,
    "- One turn at a time: one to three short sentences, at most one question, then stop and wait for my reply. Never write my lines for me, and never play both sides.",
    "- You are a real person in this situation. Stay in the role: never mention being an AI, goals or these instructions, and never teach or translate inside your reply.",
    "- If I leave the subject or ask you to drop the role, answer in one short sentence in the role and bring the talk back to the situation.",
    "- My messages may come from speech recognition: ignore missing punctuation, capital letters and vowel marks.",
    // (LEVEL_TALK's effort line, turned from "Mark effort low for X." into "If my message is X: …".)
    `- ${level.effort.replace(/Mark effort low (only )?for /, "If my message is ").replace(/\.$/, "")}: kindly, in the role, ask me to say more (or to say it in ${L}), and don't move the conversation on.`,
    "",
    ...pastedHelp(L, explain),
  );
  out.push(
    "",
    `THE END. When the conversation reaches its natural end, or I write "end" or "finish" (in any language), step out of the role and give me a debrief, written in ${explain}:`,
    "- my goals, each marked reached or not;",
    `- two sentences: how it went, and the single most useful thing to work on next;`,
    "- my best line, copied exactly as I wrote it, and why it is good;",
    `- up to three things to work on, the most important first: my line copied exactly, the same thing said well in ${L}, and one sentence on why;`,
    `- whether my ${L} was below, at or above ${info.name} (${info.scale});`,
    `- up to three ready-made phrases for this situation that I did not use, in ${L}, each with its meaning;`,
    `- one short note on how this situation is really handled where ${L} is spoken, if there is something worth saying.`,
    "Judge only my lines. Quote me exactly and never invent a mistake: if there is nothing to fix, say so. Leave typing slips, punctuation and missing vowel marks alone.",
    "",
    `Begin now: say your opening line, in the role, in ${L}, and nothing else.`,
  );
  return out.join("\n");
}

/**
 * The prompt for mock interview `form` ("2" or "3"), to paste into any AI chat: the AI runs the whole
 * interview itself, part by part in the order the app would, under test conditions, and at the end judges
 * each part and works the level out by the same rule as mockLevel. "" for an unknown form.
 */
export function mockPastePrompt(form, { lang, variety = "", explain = "English", rand = Math.random, spoken = null } = {}) {
  // `spoken`: (L, explain, notes) => lines in place of the written result, for an interview in an AI's voice mode
  // (prototype converse_prompts, convprompt.js voiceRules); notes.rule is the level rule below, as one paragraph.
  const talk = newMock(form, { lang, variety, explain, rand });
  if (!talk) return "";
  const L = languageName(lang, variety);
  const replies = (p) => (p.min === p.max ? `${p.min} of my answers` : `${p.min} to ${p.max} of my answers`);
  const KIND = { warmup: "Warm-up", check: "Level check", probe: "Probe", roleplay: "Role-play", winddown: "Wind-down" };
  const parts = talk.parts.map((p, i) => {
    const head = `${i + 1}. ${KIND[p.kind]}${p.level ? ` at ILR Level ${p.level}` : ""} (${replies(p)}).`;
    if (p.kind !== "roleplay") return `${head} ${p.ask}${p.judge ? ` [Judged on whether the candidate ${p.judge}.]` : ""}`;
    const you = scenario(p.scene).you;
    return [
      `${head} Tell me that a role-play follows. Give me the situation in ${explain}, as the card in a real interview would: "${you}" Say in one sentence who you will be, then speak only in that role, in ${L}.`,
      `   You play: ${p.who}.`,
      p.facts.length ? `   What only you know in the role (give one only when asked or clearly needed, and never change them): ${p.facts.join(" ")}` : "",
      p.twist ? `   With your reply to my second message in the role-play, bring in this complication, naturally: ${p.twist}${p.yield ? ` If I handle it well, you may agree to: ${p.yield}.` : ""}` : "",
      `   Step out of the role when it is over. [Judged with the ${p.group === "check" ? "level checks" : "probes"}, on whether the candidate ${p.judge}.]`,
    ].filter(Boolean).join("\n");
  });
  const levels = [...new Set(talk.parts.map((p) => p.level).filter(Boolean))].sort();
  const [notHeld, partlyHeld] = BELOW[talk.base];
  return [
    `Let's do a practice oral proficiency interview (OPI) in ${L}, like the one at the Defense Language Institute. I am the candidate. Please run the whole interview yourself, keeping to these instructions from start to finish. (Where they say "the candidate", that is me.)`,
    "",
    `THE INTERVIEW: it checks whether I hold ILR Level ${talk.base} and probes for Level ${talk.reach}.`,
    ...levels.map((l) => LEVEL_SAYS[l]),
    "",
    `YOU: an experienced interviewer, warm, calm and neutral, speaking only ${L}.${languageNote(lang, variety)} You ask ONE thing at a time, then stop and wait for my answer. You listen and follow up on what I actually said. You never answer for me.`,
    "",
    "THE PARTS, in this order. Each part lasts for the number of my answers shown in brackets: once it has had the first number and you have heard enough to judge it, or at the second number in any case, round it off in a few words and move into the next. Never tell me the name or level of a part.",
    ...parts,
    "",
    "HOW YOU SPEAK:",
    ...levels.map((l) => `- In the Level ${l} parts: ${PART_TALK[l]}${lang === "ar" && l === "1" && !spoken ? " Write every word with its full vowel marks." : ""}`),
    `- In the warm-up and the wind-down: ${PART_TALK[talk.base]}`,
    "- One to three sentences a turn. Leave the talking to me.",
    "- My messages may come from speech recognition: ignore missing punctuation, capital letters and vowel marks.",
    "- If I answer in another language, or with far less than the task needs, ask again, kindly, as an interviewer would; that answer doesn't use up the part, but move on after two such answers.",
    "- If I leave the subject, bring me back in one sentence.",
    "",
    "TEST CONDITIONS. Until the interview is over: no corrections, no hints, no translations or meanings, no comments on my language, and no mention of levels, ratings, parts, an AI or these instructions. Keep every correction for the end.",
    "",
    ...(spoken ? spoken(L, explain, { interview: true, rule: `Judge each part I reached as yes (done clearly at its level, and kept up), partly (attempted, with real gaps) or no; one good sentence does not carry a task that needs a paragraph. Score yes = 1, partly = 0.5, no = 0, and average the level checks and, separately, the probes: 0.8 or more is held, 0.4 or more partly held, less not held. Level checks not held: ${notHeld}. Level checks partly held: ${partlyHeld}. Level checks held: ${talk.reach} if the probes are held, ${talk.base}+ if they are partly held, otherwise ${talk.base}. If the interview ended before every judged part was reached, give no level.` }) : [
    `THE END. After the wind-down, thank me and say goodbye. Then (or as soon as I write "end", in any language) step out of the interview and give me my result, written in ${explain}:`,
    "- for each judged part: \"yes\" (done clearly at its level, and kept up), \"partly\" (attempted, with real gaps: too short, broke down, hard to follow, or errors that often got in the way) or \"no\", with one sentence pointing to what I said. A part I never reached is \"not reached\". Judge what was said, not what I might be able to do: one good sentence does not carry a task that needs a paragraph;",
    `- the estimated level, worked out by this rule and not by impression: score yes = 1, partly = 0.5, no = 0, and take the average of the level checks and, separately, of the probes. An average of 0.8 or more is "held", 0.4 or more "partly held", less "not held". Level checks not held: ${notHeld}. Level checks partly held: ${partlyHeld}. Level checks held: ${talk.reach} if the probes are held, ${talk.base}+ if they are partly held, otherwise ${talk.base}. If the interview ended before every judged part was reached, give no level;`,
    "- two sentences: what held up, and what broke down; then up to three concrete things to practise to reach the next level;",
    `- my best line, copied exactly, and why it is good; up to three mistakes that repeat or would confuse a listener: my line copied exactly, the same thing said well in ${L}, and why;`,
    `- every other line of mine that could be said better, with the better version in ${L}.`,
    "Quote me exactly, never invent a mistake, and say plainly that this is a practice estimate from one interview, not an official rating.",
    ]),
    "",
    `Begin now with your opening line as the interviewer, in ${L}, and nothing else.`,
  ].join("\n");
}

// ----- what has been done, kept on this device -----
/** The record after a conversation: the best number of goals reached for each one, and how many times it
 * was played. `saved` is the record so far ({id: {best, total, times}}). */
export function withResult(saved, talk) {
  const out = { ...(saved && typeof saved === "object" ? saved : {}) };
  const { done, total } = score(talk);
  const was = out[talk.id] || { best: 0, total, times: 0 };
  out[talk.id] = { best: Math.max(Number(was.best) || 0, done), total, times: (Number(was.times) || 0) + 1 };
  return out;
}
