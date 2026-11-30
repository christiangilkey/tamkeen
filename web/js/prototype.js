// Prototype mode: new features wait here until the owner has tried them (the owner, 2026-11-18: "when I
// enter in new features I want them to go into a prototype version which activates through a secret means so that
// way I can test it myself before I then tell you to merge it to the live version for everybody").
//
// How it works:
//   - Every new feature gets a row in PROTOTYPES with `released: false`, and its code asks `feature("<id>")`
//     before it shows itself (or before it changes how something old behaves).
//   - The secret: five quick taps on the version in Settings (the About heading in the web app, which shows no
//     version) switch prototype mode on or off for that one device (prototypeTaps). Nothing shows it is there.
//   - With prototype mode on, every unreleased feature is on. Everyone else gets the app as it was.
//   - To release one ("merge it"): set `released: true` (or, once it has been out a while, take its row and its
//     `feature()` checks out). Same for every version: desktop, Android, iPhone and the web app share this file.
// No screen code here (the game's rules import it, and the tests run it without a browser).

export const PROTOTYPES = {
  decision_cues: { name: "Optional decisions in the mini-games: the game still plays itself as you answer cards, and a small gold ring on the thing itself (an empty plot, the bait, where you cast) shows when a tap would clearly pay, two at most; a tap opens a small box in the game's part of the screen with the choices and Not now; left alone, nothing changes", released: false, since: "2026-11-30" },
  fish_spots: { name: "Where to cast and which bait at the pond: Open water (the usual mix), Shallows (small fish), Deep water (big fish) or Reeds (the rarer kinds, smaller); root, berry or grain bait, made from the farm's crops by their kind, pulls bottom feeders, surface fish or the ones in between. Only which kind of fish bites changes: never the word, its order, the rarity, coins or pearls", released: false, since: "2026-11-30" },
  farm_companions: { name: "Planting with friends: crops grow faster beside their friends (herbs and flowers help anything +15%; roots with leafy greens, vines with stalks, trees with leafy greens +25%) and a few pairs slow each other (two gourds, bulbs with roots −20%), at most +50% / −30%; the plot's card shows it, and an empty plot's ring suggests a friend for the next card to plant", released: false, since: "2026-11-30" },
  hd_lighting: { name: "Lighting and atmosphere over the outdoor scenes (village, Lantern Cove, farm, trail), done in code over the art, each art pixel lit as one: the time of day's colour (rose dawn, golden afternoon, orange-rose dusk), a cool blue night where every lamp, lantern and lit window really lights the ground near it, soft halos and glow, light shafts, leaf shadows and a distance haze by day, a soft top edge, a faint lens fringe and sun glint, a vignette, dust by day and fireflies at night; Settings → Lighting effects: Full, Simple or Off (a device that can't keep up steps down by itself); with reduce motion nothing drifts or blinks", released: true, since: "2026-11-29" },
  daily_stamps: { name: "Daily stamps and Keepsake chests: a stamp the first time the game opens each day (a 7-day loop of days in a row, day 7 a chest; the month's total, 14 days a chest, 28 days the month's own piece and a chest); chests hold a thing to wear, a decoration or a cottage piece of one of six rarities at published odds, with pity, no repeats until a rarity is complete, and spools for the spool shelf", released: false, since: "2026-11-29" },
  cottage_decor: { name: "Decorate the cottage: a Decorate button in the room opens a tray of what you own; drag a piece onto the floor's spots or tap it and then a spot (green where it fits, red in front of the fire or the door), turn it, put it away; choose the floor (dark oak, flagstones, red and cream tiles), the wall (sprig wallpaper, wood panelling, fieldstone) and the curtains (moss velvet); Dory the carpenter sells the pieces and styles in the market for coins; the glyph's chapters give the chandelier (1,000), the bookshelf (1,500) and the velvet curtains (3,000); candles and the chandelier glow after dark; up to 16 floor pieces, 4 rugs, 2 hanging lights", released: false, since: "2026-11-29" },
  trophy_shelf: { name: "A trophy cabinet in the cottage, against the back wall between the hearth and the window: every badge earned puts its own small trophy on a shelf (a quill and inkwell, a golden egg, bronze, silver and gold cups for the streaks, a gold fish for Legendary feast...), in the order earned from the bottom shelf, four to a shelf; it grows a shelf taller every four badges, up to five; a trophy earned since the badge case was last opened twinkles; tapping it walks the creature over and opens the badge case", released: true, since: "2026-11-29" },
  glyph_rewards: { name: "The Wellspring Glyph's chapter rewards: songbirds and the Muffles' music back in the village at 500 known words, the Story Circle and the elder's stories at 1,500, the North Road's steps up to the Overlook at 2,000, the glyph's ring risen at 3,000 (each kept once reached, a card once)", released: true, since: "2026-11-29" },
  lantern_cove: { name: "Lantern Cove: a path south off the village road leads to the Muffles' seaside village, two screens wide (hand-drawn houses in the game's own style, a stream with a waterwheel, a beach with a boathouse and a boat, a stilt house over the shallows); its lighthouse, dark until the glyph's chapter 2, The Lantern Tower, lights at 1,000 known words (a spark climbs the tower, the lamp catches, and after dark its beam sweeps the bay)", released: true, since: "2026-11-29" },
  fog_wisps: { name: "The Forgetting's last wisps: faint plum mist over the places not opened yet (the hidden North Road steps on the trail, the cave's dark corners, the dark lighthouse in Lantern Cove), fewer and fainter as the learner gets close, gone when the chapter opens; only drawn, nothing blocked", released: true, since: "2026-11-29" },
  glyph_cave: { name: "The Wellspring Trail and the glyph cave: a path north from the village to a two-screen trail and a cave where the Wellspring Glyph counts the known words of the 3,000 most common (its card, the word wall, the coverage line, the chapters, the Arabic dialects' mini glyphs)", released: true, since: "2026-11-28" },
  farm_loop: { name: "A farm that never stalls: each plot remembers what to replant (or a crop you choose), seeds topped up with glow, and a full barn sells just enough common crops for the next harvest, so every card has a farm job", released: true, since: "2026-11-28" },
  seasons_festival: { name: "The seasonal festival: on Sundays the market square dresses up for the week's season (bunting, paper lanterns, the season's table) and a Muffle asks for three of the season's crops, for 25 coins and the season's lantern for home", released: true, since: "2026-11-28" },
  review_play: { name: "Review while you play: on the fishing pond and the farm page, your flashcards docked over the game on a phone and beside it on a computer; each answer lands a fish or tends a plot, the same for either answer; spot checks on about 1 in 6 Remembered cards (four meanings) and a memory calls meter that raises the odds of rare finds; the cards are the only way to play there (no Quick play since 2026-11-28)", released: true, since: "2026-11-28" },
  games_content: { name: "Home is Games and Library is Content (the tabs' names), and Home without the greeting", released: true, since: "2026-11-27" },
  library_physics: { name: "Content's Home: drag the bubbles about, and the others make room (kept on this device)", released: true, since: "2026-11-27" },
  library_chips: { name: "Library: one row of on/off chips (Not listened to · Transcribed) instead of two rows with All", released: true, since: "2026-11-27" },
  library_home: { name: "Library home: a bubble map of everything in the Library, bigger the more you use it, a plum ring on what needs your own key", released: true, since: "2026-11-27" },
  dli_basics: { name: "DLI students: no Basics, except the Arabic dialects for a DLI Arabic student", released: true, since: "2026-11-27" },
  dictation: { name: "Type what you hear", released: true, since: "2026-11-17" },
  open_weeks: { name: "Weekly battle rules without the element-only weeks", released: true, since: "2026-11-18" },
  move_variety: { name: "More kinds of battle moves: slams, sky dives, burrows, throws, waves, orbs, slashes, strikes from above", released: true, since: "2026-11-17" },
  guild_tavern: { name: "Guild tavern: guild-mates' creatures in a tavern on Home and the Guilds page", released: true, since: "2026-11-17" },
  battle_aim: { name: "Aim your own attacks in battles (mouse, a second finger, the right stick)", released: true, since: "2026-11-18" },
  battle_race: { name: "Answer race in battles: the rival answers too; out-answered attacks do half damage", released: true, since: "2026-11-18" },
  key_fallback: { name: "A refused AI key: Add words fills the cards in without it, and a popup offers No AI", released: true, since: "2026-11-18" },
  word_pool: { name: "One card per word: a word you have already says which folder it is in and can go in another; DLI decks and study words use the card you have", released: true, since: "2026-11-18" },
  class_teachers: { name: "DLI classes: a class's teachers listed in the class, add another teacher by username, remove one", released: true, since: "2026-11-18" },
  sense_choice: { name: "Add words asks which meaning a word with several meanings is for (one screen for all the words)", released: true, since: "2026-11-19" },
  drag_drop: { name: "Drag and drop files onto My audio, My videos, My files, Books, Audiobooks, a lesson, Import data and your profile photo", released: true, since: "2026-11-19" },
  lesson_links: { name: "Lessons: a PDF's or Word file's links to sound files (\"Audio Files/1.mp3\") become sound spots, filled by adding the files (several, a folder, or dropped), matched by name", released: true, since: "2026-11-19" },
  dict_sense_pick: { name: "Saving a word with no AI: a word with several meanings asks which one the card is for (word popup, Ask by voice)", released: true, since: "2026-11-21" },
  card_pictures: { name: "Your own picture on the back of a flashcard (Add picture / tap the picture: take or choose a photo, remove it); synced, offline, in the Anki export", released: true, since: "2026-11-23" },
  card_pictures_openverse: { name: "Pictures on cards from Openverse: the picker's search by the card's meaning, a Settings switch for new cards and \"Add pictures\" for the cards you have (Openverse's search kept failing, 2026-11-23)", released: true, since: "2026-11-23" },
  card_pictures_commons: { name: "Pictures on cards: Wikimedia Commons as the backup when Openverse is down or finds nothing (commercial-use licences only, no pictures of people or unsuitable ones, the word's meaning through Wikidata), and cards stopped by an outage tried again later", released: true, since: "2026-11-29" },
  library_feed: { name: "The Library like YouTube: every tab in big pictures (a YouTube video in the middle of the screen plays silently), in progress first, then new, then finished, with a Filter button", released: true, since: "2026-11-21" },
  creator_bar: { name: "Creator bar on Home (the creator only): people online now and every limit as used / limit", released: true, since: "2026-11-20" },
  voice_ask_native: { name: "Ask by voice in your own language: questions (\"¿cómo se dice perro en árabe?\"), \"add it\" and the examples in the app's language; with no AI, your own language's dictionary is downloaded once (only yours)", released: true, since: "2026-11-21" },
  old_games: { name: "Find an older game: bring back a creature game lost before the sync combined copies, from Google Drive's older versions (Settings → Game features, and a note on Home)", released: true, since: "2026-11-23" },
  lesson_words: { name: "My files: every word of a lesson (all its passages, headings, questions and options) can be tapped right on the lesson page, with the usual popup and purple new words; no separate reader", released: true, since: "2026-11-23" },
  tap_switch: { name: "Tap words on or off: a button at the bottom of transcripts, books, webpages and My files makes the words plain text (no popup, no purple) to select and copy", released: true, since: "2026-11-23" },
  prime_video: { name: "Prime Video with the Tamkeen browser extension (now \"Tamkeen for Netflix & Prime Video\"): \"Get the Tamkeen extension\" and a Prime Video note on the Library's Netflix tab and the + sheet's Netflix step", released: true, since: "2026-11-21" },
  class_tab: { name: "Class tab for DLI students and teachers: invite by username, classmates with activity levels, send to a class", released: true, since: "2026-11-24" },
  classroom: { name: "Classroom in the Library for DLI teachers and students: folders, the teacher's transcript, important words, meanings and notes", released: true, since: "2026-11-24" },
  owner_gifts: { name: "Gifts from the creator: give a chosen user coins, gems, XP, glow, items, moves, unlocks and creatures", released: true, since: "2026-11-24" },
  add_word_picture: { name: "Add words: a Picture field on each card (take or choose a photo), kept on the card when it is added", released: true, since: "2026-11-25" },
  list_kinds: { name: "Add words, Paste a list: a list of words in your own language finds their words in the one you learn; a list of words in that language fills in the rest and asks which meaning when a word has several (Fill in asks too)", released: true, since: "2026-11-25" },
  fish_guardians: { name: "Fishing: a pond guardian's own moment (its shadow glows, sparkles and a big reveal when caught, a glow in the aquarium, a mark in the Fishdex)", released: true, since: "2026-11-25" },
  aquarium_art: { name: "The aquarium redrawn to the game's art guide: clean water drawn by code with soft moving light, faint light shafts and a shimmering surface line (smooth, looping with no seam, still with reduce motion), a sandy floor with pebbles and shells, a heap of mossy rocks, and kelp and sea grass outlined and swaying smoothly; at every size (the Basket, the habitat's bar, a friend's box, the bigger tanks)", released: true, since: "2026-11-29" },
  trail_waterfall: { name: "The Wellspring Trail's waterfall: the stream comes over the hill's ledge as a hand-drawn moving waterfall (falling streaks, foam and spray where it lands) and flows on down its channel past the bridge (still with reduce motion)", released: true, since: "2026-11-29" },
  legend_feast: { name: "Badge: Legendary feast, for feeding your creature a fish of Legendary rarity or better", released: true, since: "2026-11-25" },
  goal_rate: { name: "Long-term goal set per day, week or month (\"20 new words a day\"), worked out over the goal's time; shown again as typed, and scaled when the time changes", released: true, since: "2026-11-25" },
  habitat_room: { name: "The habitat is the creature's cozy cottage: tap the floor and it walks there (round the furniture), indoor decorations inside; out its door, a yard seen from above like the battle arenas, where it walks anywhere among the outdoor decorations and the garden", released: true, since: "2026-11-25" },
  gem_glow: { name: "Gems for glow in Supplies: the day's first gem 5,000 glow, each more that day twice the price before; it starts again each day", released: true, since: "2026-11-25" },
  small_battlers: { name: "Smaller creatures in live battles: drawn at about two thirds of their size next to the arena's houses, trees and props (the battle plays the same)", released: true, since: "2026-11-25" },
  hunger: { name: "Hungry creatures: a creature that hasn't eaten for a day shows it is hungry and fights at 85% attack and defence until fed (Feed first? before a battle)", released: true, since: "2026-11-25" },
  talents: { name: "Creature talents and the Element card: each creature's talent for health, attack, defence and speed (grades C to S in blue on its card, no stars), counting up to +15% only in battles against the game; stardust, a release and Warm porridge raise new eggs' odds; a quiet Perfect talent badge; the card in its element's colour with the creature walking on it", released: true, since: "2026-11-26" },
  pond_rework: { name: "The fishing spots redrawn as places in the village's style, seen from above, with the lighting and each spot's own weather: Lantern bay (the cove's shore and lighthouse), Willow falls, Stormwatch tarn (mist, more rain, lightning), Crystal grotto (lit by its crystals), Mistmere (purple fog, new mushrooms) and Ember springs (a dark mineral spring under a rock crag, lava and steam on the far side); new names, and Storm angelfish, Thunder lionfish, Spark shrimp and the Lantern rod", released: false, since: "2026-11-30" },
  trophy_fish: { name: "The trophy fish: the week's biggest catch from anyone signed in hangs on a post at the village pier (the pier now reaches inland), the very fish caught; tap it for who caught it, how long and how rare (needs supabase/v21-trophy-fish.sql; before it, your friends' biggest catch)", released: true, since: "2026-11-28" },
  ranked_champion: { name: "The ranked champion in the championship hall: the best player's name, rating and team on a dais on the right, a crown over the lead creature; tap for their card. A Settings switch hides your team if you're the champion (needs supabase/v22-ranked-champion.sql for the team)", released: true, since: "2026-11-27" },
  ranked: { name: "Ranked battles: live against another player online, a rating from 0, matched with players of a similar rating, a leaderboard and tiers (needs supabase/v18-ranked.sql)", released: true, since: "2026-11-25" },
  farm_page: { name: "The farm page: Home's Garden tile becomes Farm and opens a full-screen farm (and so does tapping the field in the village): big plots, the seed tray and seed stand, what needs doing today, every planting, watering and harvest asking one of your words with its own moment, a watering chain (a sound only), a harvest's rarity reveal", released: true, since: "2026-11-27" },
  farm: { name: "The farm: a fenced field west of the cottage; plant seeds bought with glow; every word you study grows every plant and watering one (a word) grows it more, right or wrong alike; dig up gives the seed back; a plant left a day looks wilted (never dies), harvests by rarity into the barn; the seasons turn weekly", released: true, since: "2026-11-26" },
  market: { name: "The Market: Home's Shop tile is the Market, one sheet with every stall of the village market (the tailor, the herald's moves, the baker, the florist's seeds and farm things, the grocer, the cook, the fisher's rods, today's orders), each with its Muffle; My things is a dresser in the cottage, and the aquarium stands on a table", released: true, since: "2026-11-27" },
  boat: { name: "The steam boat: a small wooden paddle steamer moored at the end of the village pier (one plank longer); tap it and your creature goes aboard to the other ponds and fishes from its foredeck, at the village's size; changing pond, the boat steams off and comes in again (Lantern bay is still fished from the pier's chair)", released: true, since: "2026-11-28" },
  meaning_first: { name: "Add words from the meaning: leave the word empty and type its meaning (or paste \"= library\"), and Tamkeen finds the word in the language you're learning, then fills in the rest", released: true, since: "2026-11-25" },
  favourites: { name: "Favourites: a heart at the top of every player and reader (podcasts, YouTube, reels, books and audiobooks, Movies/TV, webpages, your own files and lessons) and a Favourites place in Content with all of them, the one marked last first, with chips for one kind; synced to your other devices through your own Google Drive", released: true, since: "2026-11-28" },
  mark_watched: { name: "Hold for a menu: press and hold anything in Content (or a reel on the Reels page), or right-click it on a computer, for a sheet with Mark as watched (listened to, read; or not), Add to favourites and Share; marked, it goes down among the finished ones under a small Watched heading, with Undo; synced to your other devices, the un-marking too", released: true, since: "2026-11-28" },
  course_known: { name: "Known in Basics: a Known button on every word of a Frequency list (it goes in the words you have met, drawn white in every text, and counts in the unit's progress) and a box in each unit's corner to mark all of it known after a check on up to 20 of its words, 80% right needed; no reward for it", released: true, since: "2026-11-28" },
  practice_round: { name: "Keep playing: when the cards are done under a game, the summary offers practice on words already learned (the word and four meanings, the weakest and the ones just missed first, until Done); marked as practice; it changes no schedule, memory calls, goal or streak; at the pond one answer casts and the next reels in, on the farm a right answer tends a plot, Common or Uncommon at most", released: true, since: "2026-11-28" },
  one_streak: { name: "One streak: the flashcard streak, with its animated flame, sits in the game's bar beside coins and gems (the pill at the top of Games goes); streak freezes guard it, the snowflake on the flame when you hold one; the game's daily minutes goal (the \"4 / 10 min\" chip and its ring) and its goal streak are gone: finishing the day's flashcards is the day's big reward, counts toward the league, the badges, the garden and the Muffles' quests, and every 7th day in a row earns a freeze", released: true, since: "2026-11-29" },
  dress_feed: { name: "Dress up and Feed, easy to find: tap your creature and three boxes beside it say Feed, Dress up and Pat; Dress up shows it big with its slots round it, what you own for each (one tap puts it on) and its colourings; Feed shows its hearts and today's meals and every food you have in one grid (the baker's, the farm's crops, the basket's fish), its favourite starred; the dresser and the Hungry tag open them too", released: true, since: "2026-11-28" },
  move_labels: { name: "Move labels: every move says what it is for (attack, defence, boost or ground), its shape (shot, beam, slam, shield...) and its range (short, medium or long, from how far it really lands) with a line on how it works, in the creature's move lists, the move popups and the shop; in battles each move button shows a small tag such as ATK · Beam · Long", released: true, since: "2026-11-28" },
  muffle_quests: { name: "The Muffles' quests and stories: a scroll over a Muffle's head is a quest (listen for 15 minutes, learn 10 new words, review 100 cards, read 10 pages, add something to your Library, finish your flashcards on some days, catch fish, bring grain); say yes and it counts what you study from then on; it pays 10-30 coins, and a story's last step a decoration for home and that Muffle's story (Pip's festival loaf, Tuck's quiet singing hall, Nell's lantern across the bay, Kip's something new); 3 on the go, a story's next step the next day; listed under Quests in the market's Orders stall", released: true, since: "2026-11-28" },
  door_knock: { name: "A knock at the door: once your creature has hatched (never for an egg), until it has walked out of its cottage once, a Muffle knocks on the door (it rattles, with a soft knock); opening it plays a short scene: the Muffle waiting outside tries to talk but only its forgotten glyphs come out, a \"?\" box pops up over your creature and fades, and the Muffle runs off; a small Skip in the corner. Once per player, never for someone who has been outside before. While it is a prototype, hold (or right-click) the cottage door to see it again", released: true, since: "2026-11-28" },
  converse_copy: { name: "Conversation: Copy prompt. Every conversation (and the DLI mock OPI) has a copy button that puts one prompt on the clipboard to paste into any AI chat (ChatGPT, Claude, Gemini…): the role, the situation and facts, the goals, the level, the complication and when it comes, the rules, hints on \"?\" and a debrief at the end in the app's language. With no AI key, tapping a conversation opens it with Copy prompt as the main button", released: true, since: "2026-11-29" },
  conversations_v2: { name: "Conversations v2: Content → Conversation for intermediate learners and above, on the calm study side (no game art). A scenario goes warm-up (one phrase or grammar point, two examples) → practice (three things to say, Show me how, Can't speak right now?) → the conversation (a setting line with a line icon, the other person's line large, a big reply button) → feedback; a better version after every reply, the changed words worked out by the app (yours purple struck through, the new ones blue underlined), the AI's reasons labelled as possibly wrong, with Play, Meaning, Say it, Save as a card and Not right; Free chat with a topic or just chat, and words from the folders you pick, showing which came up and which you used (never counted as flashcard reviews); a little XP for a finished conversation; with no key, Copy prompt and Paste the conversation back for the same feedback page", released: false, since: "2026-11-29" },
  more_words: { name: "Get more words: on the flashcards' \"All caught up\" (on the Vocab page and under the pond and the farm) a Get more words button opens a small box of two ways: Choose another folder (the Vocab page's folders; under a game, the games' word choice) or Find words in Content (the reviewer and the game close, and Content opens on Frequency words at the next unit); it never adds words by itself", released: true, since: "2026-11-29" },
};

const KEY = "tamkeenPrototype";
const OLD_KEY = "tamkeenTryDictation"; // (the first hidden switch, for "Type what you hear" alone)

/** Whether prototype mode is on for this device. */
export function prototypeOn() {
  try { return localStorage.getItem(KEY) === "1" || localStorage.getItem(OLD_KEY) === "1"; } catch { return false; }
}

/** Switches prototype mode on or off for this device; false if the browser keeps no storage. */
export function setPrototype(on) {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else { localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); }
    return true;
  } catch { return false; }
}

/** Whether a feature is on here: released for everyone, or this device is in prototype mode. An id with no row
 *  is a mistake in the code: it stays off, so an unfinished feature never leaks out by a typo. */
export function feature(id) {
  const f = Object.prototype.hasOwnProperty.call(PROTOTYPES, id) ? PROTOTYPES[id] : null;
  if (!f) return false;
  return f.released === true || prototypeOn();
}

/** The features still waiting for the owner's go-ahead. */
export const waiting = () => Object.entries(PROTOTYPES).filter(([, f]) => f.released !== true).map(([id, f]) => ({ id, ...f }));

/** The secret switch: five quick taps on `el` turn prototype mode on or off, and say which features it covers.
 *  `say` shows a short message (the app's toast). */
export function prototypeTaps(el, say) {
  if (!el) return;
  let taps = 0, timer = null;
  el.addEventListener("click", () => {
    taps += 1;
    clearTimeout(timer);
    timer = setTimeout(() => { taps = 0; }, 1500);
    if (taps < 5) return;
    taps = 0;
    const on = !prototypeOn();
    if (!setPrototype(on)) return;
    const names = waiting().map((f) => f.name);
    if (typeof say === "function") say(on
      ? (names.length ? `Prototype mode is on for this device: ${names.join("; ")}.` : "Prototype mode is on for this device. Nothing is waiting to be tried just now.")
      : "Prototype mode is off for this device.");
  });
}
