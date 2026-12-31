// "What's new" in the web app's update banner (mobile/src/js/app.js versionBanner): a short list
// of the new features in plain words, per version, instead of a link to GitHub (the owner's wish).
// Add an entry with every release; versions without one fall back to the release page.
//
// Each list is made with notes(…) rather than written inside [ ]: the translation collector
// (tools/i18n/extract.mjs) skips text right after a "[", so it would stay English.

const WHATS_NEW = new Map();
// (A version named twice gets both lists, in order: a feature can add its line before the release notes are written.)
const notes = (version, ...lines) => WHATS_NEW.set(version, [...(WHATS_NEW.get(version) || []), ...lines]);

// (1.0.0: the New Year update, the owner's number and the owner's words, 2026-12-29; the first three and their order, 2026-12-30)
notes("1.0.0",
  "A fully built true main game with 12 unique bosses all with different mechanics, 8 mini bosses, and tons of new enemies.",
  "Completely rebuilt combat system. (More fun features building on this being worked on)",
  "A mountain of new textures. (Many more being worked on and will release soon)",
  "Updated creature designs based on the folklore they come from (info on each one inside of a creature's card).",
  "Much more aesthetically pleasing Content tab.",
  "Grammar notes on cards fill in automatically and are significantly better (old cards can have these added in groups).",
  "Popup includes an Ask AI section for when you want further clarification (requires API key).",
  "All 10 zones completely remade and 2 new zones added.",
  "Rebuilt the keep playing screen for when you run out of cards.",
  "Various menu design fixes.",
  "Conversations tab has had a huge overhaul (worth trying out, it's insane).",
  "A million bug fixes.");
notes("0.99.11",
  "Podcast transcripts stay in step with the audio, even when the podcast changes its ads.",
  "The transcribing percentage appears sooner.",
  "Transcribe again, under the pencil.");
notes("0.99.10",
  "Transcribing no longer sits at 0%. It says what it's doing, like loading the listening model, and then the percentage moves steadily.");
notes("0.99.9",
  "In a call, “Type what you want to say” now translates exactly what you typed. If it can't, it says the message was refused.",
  "The AI in a call stays on the subject, even a hard one, and background noise is no longer marked as a mistake.");
notes("0.99.8",
  "Live call overhaul: bars at the top move with your voice, so you can see your microphone is working.",
  "Type what you want to say in a call, and Tamkeen shows you how to say it.",
  "Suggestions in a call can use words from folders you choose, and they match how formal the conversation is.",
  "A correction in a call now lights up as a whole, not one word at a time.",
  "The chest button in Adventure stays easy to read under the mouse.");
notes("0.99.7",
  "The voice call now fills the whole screen and writes down what you both say. You can tap any word right away.",
  "Your mistakes in a call get a line through them. Tap one to see why, or turn corrections off.",
  "There's now a microphone in your notes boxes, so you can speak your notes.",
  "Popups and card icons in the game now match its pixel look.");
notes("0.99.6",
  "The voice call screen now shows you how to get a Gemini key.");
notes("0.99.5",
  "More snow: it now lies on the fences, the village well, the lighthouse and the house on stilts.");
notes("0.99.4",
  "Winter has come to Tamkeen. Snow falls on the village, Lantern Cove, the trail and the fishing spots. There's a snowman outside your home, and the Muffles are having a snowball fight.",
  "There's a Christmas tree in the square until January 6. You can turn all of it off in Settings under Winter decorations.");
notes("0.99.3",
  "Adventure foes now fight in two ways. Far attackers keep their distance and fall to about one attack at the start of a run. Close-up attackers have to reach you, and take about three.");
notes("0.99.2",
  "Reading checks have their own look. While one is up, the card, its border and the moving background turn copper, then wash back for your normal cards.",
  "Choose how many reading checks you get. Settings → Review cards has a slider from 0 to 50%. Only your normal cards set your review schedule.",
  "Reading is kept as a second skill. Each word has its own reading record, so a word you missed while reading comes back sooner.");
notes("0.99.1",
  "YouTube on the web app: paste a video link right on the YouTube tab, and if YouTube won't share the captions, use your own Gemini key to make them.");
notes("0.99.0",
  "Voice calls inside Tamkeen: talk out loud with an AI on your own Gemini key. Its words show as it speaks, every word can be tapped, and you get ideas for what to say next. 18+ only, and DLI students go straight in.",
  "Conversation checks your speech key first and explains problems in plain words.",
  "\"OPI practice\" is called \"Scenario based\" unless you're a DLI student.",
  "Reading checks: now and then a card in swapped colours shows a sentence with a word you know underlined. You say what it means. It's on at about 1 card in 15 and can be changed in Settings.",
  "Check my pictures: lists card pictures that may not fit their word, so you can remove them.",
  "New learners with no words get \"Start with the 50 most common words\".",
  "New menus as scenes: the raid gathering, the Cookbook with 15 new dish pictures, and Game words.",
  "Adventure fights now use your own flashcards instead of multiple choice.",
  "\"Press W A S D to move\" hint in battles on a computer.",
  "Raids: The Forgetting is back in three versions (Whiteout, Burning pages, Stolen gold).",
  "Farm on a sideways phone: the cards sit beside the farm and nothing is cut off. The screen no longer jumps in games.",
  "Rounder water edges in Adventure and the pond.",
  "Clearer messages when YouTube refuses to share captions, and pasted transcripts work in any language.",
  "A new logo: the hooded Muffle, on every app icon.",
  "Reset Tamkeen now really starts fresh and deletes your keys from the device.",
  "Contact shows the support address, and no personal details appear anywhere in the app.");
notes("0.98.1",
  "Saving vocab from words into folders, bug fix",
  "Card formatting in adventure mode bug fix",
  "Creature skin previews bug fix");
notes("0.98.0",
  "Test yourself on anything in Content, with questions from your own AI",
  "Practise one grammar point at a time in Conversation, and a live helper that listens to the AI and suggests what to say next",
  "A focus shield in battles against the game: no new attacks while you answer");
notes("0.97.0",
  "The Movies/TV tab is hidden for now, until it is finished");
notes("0.96.0",
  "Raid bosses with moods, colours, their own attacks and a trick at half health, and every Muffle with its own voice");
notes("0.96.0",
  "Hear words in their sentences in battles and on cards, sturdier scans, shorter saved sentences and Adventure items that stun");
notes("0.95.0",
  "Adventure: guardians in about a minute, chests and the Waystone take 10 cards, and letter capsules instead of hint cards");
notes("0.95.0",
  "One tap opens the battle X and the map buttons, the North Road opens at 1,000 words, and a stuck start fixes itself");
notes("0.94.0",
  "Type what you hear: coloured words after checking, drag across words to look up a phrase, and no keyboard popping up");
notes("0.94.0",
  "Your reels live in Content › Reels, raid bosses are tougher, and your own right answers light the word stones");
notes("0.93.0",
  "Adventure: shorter guardian fights, tap the strip over the map to see your items, and tap a foe to aim at it");
notes("0.93.0",
  "Raid bosses have half the health, and the web app no longer throws you out of a game");
notes("0.92.0",
  "Adventure mode: a run through Willow falls and beyond, with foes of the fog, chests, items and a guardian in every area");
notes("0.92.0",
  "A new Battle screen, Ranked without signing in (with a practice rival), and Lantern Cove comes alive");
notes("0.91.0",
  "Raid bosses are about 30% easier, and the battle move buttons are clearer and fit narrow phones");
notes("0.91.0",
  "A card's meaning no longer gives the word away, and long words on cards shrink to fit");
notes("0.90.4",
  "Card pictures are also checked on your device, and four new raid bosses take turns each day");
notes("0.90.4",
  "Fill Muffle orders and sell without leaving the farm, and paste YouTube's transcript when its captions are blocked");
notes("0.90.3",
  "A safety filter keeps explicit and graphic pictures off your cards, and you can select several folders in My files at once");
notes("0.90.3",
  "Keep making cards without AI, Disney+ with the browser extension, and the old DLI deck folders cleared out");
notes("0.90.2",
  "Two new study tips: read your textbook in Tamkeen, and get each word's meaning in its own sentence");
notes("0.90.1",
  "Reels from your Instagram saves list again, and new cards get a picture by themselves");
notes("0.90.0",
  "Aim your attacks in raids, and the farm beside your cards explains a full barn");
notes("0.89.9",
  "Settings → About: Best practices for DLPT and OPI scores, each backed by a study");
notes("0.89.8",
  "Live raid bosses (Experimental): fight the week's boss together with up to 8 friends");
notes("0.89.7",
  "Paste text in My files: it's kept as a text file with tappable words");
notes("0.89.6",
  "Practise again: go over any folder's cards as often as you like, without changing when they come due");
notes("0.89.5",
  "DLI Arabic students get the Arabic101 podcast, every episode transcribed, even on networks that block the app");
notes("0.89.4",
  "Friends and the online counter recover by themselves on a weak connection");
notes("0.89.3",
  "In raids on a phone, the word to stand on is no longer cut off");
notes("0.89.2",
  "Words you save show in teal and fade as you remember them");
notes("0.89.2",
  "Friends no longer gets stuck on Loading");
notes("0.89.2",
  "Farm crops keep growing when the season changes");
notes("0.89.2",
  "Arabic in some PDF fonts no longer reads backwards");
notes("0.89.1",
  "YouTube videos no longer get stuck on Getting captions");
notes("0.89.1",
  "DLI chapter cards show their whole name");
notes("0.89.1",
  "PDF pages in My files show cleanly, without doubled print");
notes("0.89.1",
  "Every word on a PDF page in My files opens its popup");
notes("0.89.0",
  "A PDF in My files shows its real pages, with words to tap and boxes for your answers");
notes("0.89.0",
  "Folders in My files, with your videos, audio and lessons together");
notes("0.89.0",
  "A big Add words button on the Vocab page");
notes("0.89.0",
  "Join a class by typing its code, and Start class for teachers");
notes("0.89.0",
  "Share a reel from Instagram straight to Tamkeen");
notes("0.88.5",
  "The web app opens with an annoyance blocker on");
notes("0.88.5",
  "A clearer hint in the Memorization notes box");
notes("0.88.5",
  "The web app opens faster again on return visits");
notes("0.88.4",
  "The Content tab opens again with an ad blocker on");
notes("0.88.3",
  "The Content tab opens again in the web app");
notes("0.88.2",
  "Screens that did not load now try again by themselves");
notes("0.88.2",
  "Change your date of birth any time in Settings");
notes("0.88.1",
  "The web app opens much faster");
notes("0.88.1",
  "Close any message with its X, or swipe it away");
notes("0.88.1",
  "Adding a reel from its link shows its progress, with Cancel");
notes("0.88.0",
  "Speaking practice with the AI you already use, and your words come back");
notes("0.88.0",
  "A shorter Vocab page that shows your words straight away");
notes("0.88.0",
  "An easier start, and a Content map that fills the screen");
notes("0.87.0",
  "Words you mark Known now count on the Wellspring Glyph");
notes("0.87.0",
  "Answers no longer jump when you pick one");
notes("0.87.0",
  "DLI students get their decks right after the password");
notes("0.86.0",
  "Decorate your creature's cottage");
notes("0.86.0",
  "Fairer battle moves: hold a move to hit harder");
notes("0.85.0",
  "Choose who writes your transcripts: this device, your computer or the cloud");
notes("0.85.0",
  "New art for the market, gems, eggs and battle moves");
notes("0.84.0",
  "Daily stamps, with gifts and Keepsake chests to open");
notes("0.84.0",
  "Transcripts written on your device, with no key");
notes("0.84.0",
  "A bigger farm, less rain, and your words as you speak");
notes("0.83.0",
  "Conversations rebuilt, with practice that works offline");
notes("0.83.0",
  "Six fishing spots redrawn, with their own weather");
notes("0.83.0",
  "Choices at the farm and the pond: where to cast, bait and planting with friends");
notes("0.83.0",
  "Your creature makes rounds on the farm");
notes("0.83.0",
  "Light inside the cottage, the hall and the tavern");
notes("0.83.0",
  "Lighting and weather in battles too");
notes("0.82.0",
  "Warm lighting, day and night, outdoors");
notes("0.82.0",
  "A new aquarium and redrawn fish");
notes("0.82.0",
  "A waterfall on the Wellspring Trail");
notes("0.81.0",
  "Muffles talk only when you tap them");
notes("0.81.0",
  "A new look for the hall and the fortresses");
notes("0.81.0",
  "Content's map follows what you use");
notes("0.81.0",
  "Clearer Add words and Known labels");
notes("0.80.0",
  "Lantern Cove, its lighthouse and four new Muffles");
notes("0.80.0",
  "Muffle quests and a knock at the door");
notes("0.80.0",
  "One streak: finish your flashcards each day");
notes("0.80.0",
  "Copy a conversation prompt into any AI");
notes("0.80.0",
  "A trophy shelf and feeding your creature");
notes("0.79.5",
  "The seasonal festival every Sunday");
notes("0.79.5",
  "Favourites and a hold menu in Content");
notes("0.79.5",
  "The glyph's chapters bring rewards");
notes("0.79.5",
  "Keep playing when the cards are done");
notes("0.79.4",
  "A new logo: the purple-hooded Muffle");
notes("0.79.4",
  "Spot checks get an arcade look");
notes("0.79.4",
  "Muffle orders look like the game");
notes("0.79.3",
  "The Wellspring Trail and the glyph cave");
notes("0.79.3",
  "Spot checks fit every phone");
notes("0.79.3",
  "Dig up a growing plant on the farm");
notes("0.79.3",
  "The streak flame grows with your streak");
notes("0.79.2",
  "The steam boat takes you to the other ponds");
notes("0.79.2",
  "The week's biggest fish hangs at the pier");
notes("0.79.2",
  "The ranked champion stands in the championship hall");
notes("0.79.2",
  "Tagalog Frequency words go up to 3,000");
notes("0.79.2",
  "Cards under a game take the game's look");
notes("0.79.1",
  "Frequency words now go up to 3,000");
notes("0.79.1",
  "Movies/TV: Netflix and Prime Video side by side");
notes("0.79.1",
  "The farm and the pond follow day and night");
notes("0.79.1",
  "Spot checks give you 8 seconds");
notes("0.79.1",
  "Basics shows its words again");
notes("0.79.0",
  "Review while you play: flashcards beside the pond and the farm");
notes("0.79.0",
  "The Market: every village stall in one place");
notes("0.79.0",
  "Farm plants grow with every word you study");
notes("0.79.0",
  "Sell your harvest from the barn, and dig plants up");
notes("0.79.0",
  "Saved words keep the whole sentence, with an AI translation");
notes("0.79.0",
  "Fishing rods are bought one after another, like upgrades");
notes("0.78.0",
  "A fresh look across the whole app, with new fonts");
notes("0.78.0",
  "Home is now Games, and Library is now Content");
notes("0.78.0",
  "Content opens on a map of everything, sized by what you use");
notes("0.78.0",
  "Farming: a full farm screen, and each word is said aloud");
notes("0.78.0",
  "One row of filters instead of two");
notes("0.78.0",
  "The village: nothing overlaps, and pictures load reliably");
notes("0.77.0",
  "A calmer, clearer look, with a new font");
notes("0.77.0",
  "Library: Courses is now Basics, and DLI has its own place");
notes("0.77.0",
  "Farm: planting asks a word too, and taps work first time");
notes("0.77.0",
  "Your creature walks twice as fast, and starts at home");
notes("0.77.0",
  "Muffles show words you've looked up, and their orders pay coins");
notes("0.77.0",
  "A new Word Sprout, a fence with a gate, and a longer pier");
notes("0.76.0",
  "A cozy cottage and a village to explore, with the Muffles");
notes("0.76.0",
  "Your own farm: water the crops by answering your words");
notes("0.76.0",
  "Cook 15 dishes, fill the Muffles' orders, sell at the fruit stall");
notes("0.76.0",
  "Creature talents and a new creature card");
notes("0.76.0",
  "Ranked battles against players online");
notes("0.76.0",
  "Pond guardians, and pictures for your cards from Openverse");
notes("0.75.0",
  "Hungry creatures: feed yours every day, or it fights weaker");
notes("0.75.0",
  "Buy gems with glow in Supplies");
notes("0.75.0",
  "Set a long-term goal per day, week or month");
notes("0.75.0",
  "Add words: a picture on each card, and lists in just one language");
notes("0.75.0",
  "Easier battles, and the question says who is attacking");
notes("0.75.0",
  "36 more kinds of fish, and a badge for feeding a Legendary one");
notes("0.74.0",
  "Choose your battle team and the order your creatures come out");
notes("0.74.0",
  "Add words from the meaning: type it, and Tamkeen finds the word");
notes("0.74.0",
  "Class and Classroom for DLI teachers and students, with folders and teacher's notes");
notes("0.74.0",
  "The word popup scrolls, so a long selection always shows its meaning");
notes("0.74.0",
  "Selecting words scrolls the text when you reach the edge");
notes("0.72.0",
  "Pictures on cards: add your own photo to the back of a card");
notes("0.72.0",
  "Reels show two lines of words, so there is time to tap one");
notes("0.72.0",
  "Tapping a word in a reel stops the reel at that word");
notes("0.71.0",
  "Fishing goes through every word of your folder, and remembers where it was");
notes("0.70.0",
  "My files: every word of your document can be tapped right where it is");
notes("0.69.0",
  "Find an older game: bring back creature game progress that went missing");
notes("0.69.0",
  "Your game on two devices is combined, so progress is never lost to an older copy");
notes("0.69.0",
  "Game pictures load even on a slow connection, in battles especially");
notes("0.69.0",
  "A Tap words button turns words into plain text to select and copy");
notes("0.69.0",
  "Watched reels move to the bottom of the list");
notes("0.68.0",
  "The word popup shows a word's meanings as bubbles, and Save keeps the one you pick");
notes("0.68.0",
  "A folder button beside Save chooses where the word goes");
notes("0.68.0",
  "Mark a word Important with the ! so it comes first in reviews");
notes("0.68.0",
  "Find a podcast by its name in Add, Podcast");
notes("0.68.0",
  "Library: one-tap buttons for listened or not, transcribed or not");
notes("0.68.0",
  "New words turn purple straight away, and covers no longer flicker");
notes("0.67.0",
  "Prime Video with clickable subtitles, in the Tamkeen browser extension on a computer");
notes("0.67.0",
  "Every Library tab looks like YouTube, with a Filter button");
notes("0.67.0",
  "Ask by voice understands questions in your own language");
notes("0.67.0",
  "Saving a word with no AI asks which meaning the card is for");
notes("0.67.0",
  "While Type what you hear is open, Play works like the check mark");
notes("0.66.0",
  "Every player's bar now matches YouTube's, with Type what you hear beside the speed");
notes("0.66.0",
  "Long podcast episodes survive a dropped connection on phones and in the web app");
notes("0.66.0",
  "The built-in dictionary gives a translation, not a grammar description");
notes("0.66.0",
  "Type what you hear shows what was said, with no marks and no score");
notes("0.66.0",
  "Ask by voice shows what you can say");
notes("0.65.0",
  "A spinner while a video loads, and long YouTube videos start sooner");
notes("0.65.0",
  "Type what you hear: tap a word in the checked sentence to look it up");
notes("0.65.0",
  "Type what you hear: the check button stays in sight with a phone's keyboard up");
notes("0.65.0",
  "Lessons made before can find their file's sound buttons: add the file again");
notes("0.65.0",
  "Lessons find more of a file's questions, such as ones ending in a colon");
notes("0.65.0",
  "The Vocab folder bar is now blue, so it's clear you can tap it");
notes("0.64.0",
  "Drag files onto any place that takes them, in the desktop app and the web app on a computer");
notes("0.64.0",
  "Lessons from a PDF or Word file keep its sound buttons: add the sound files and each one finds its question");
notes("0.64.0",
  "A lesson's sounds sit in a bar at the top that stays while you scroll");
notes("0.64.0",
  "Add words asks which meaning you want when a word has several");
notes("0.64.0",
  "An X in the corner of every battle to leave it");
notes("0.64.0",
  "A tidier YouTube player bar, with Type what you hear beside the speed");
notes("0.64.0",
  "Cards without a recording now play in full in Safari on a Mac");
notes("0.63.0",
  "Type what you hear: a keyboard button in every player plays a word, a sentence or a few, and you write what you heard");
notes("0.63.0",
  "One card per word: a word you already have says which folders it is in, and can go in another");
notes("0.63.0",
  "Live battles: aim your own attacks, and race the rival to the right answer");
notes("0.63.0",
  "Ten new kinds of battle moves in the shop, each with its own art");
notes("0.63.0",
  "A guild tavern on Home, where your guild-mates' favourite creatures gather");
notes("0.63.0",
  "Without an AI key, a word's everyday meaning now comes first");
notes("0.63.0",
  "The Mnemonic maker now gives just the sound-alike, like MUR-DER");
notes("0.63.0",
  "The play button always stays in the middle of the player's bar");
notes("0.62.1",
  "Your own audiobooks and audio from Google Drive now play straight away in the web app");
notes("0.62.1",
  "A word typed without its accents (vacio) now finds its meaning (vacío), and the card is spelled right");
notes("0.62.0",
  "Ask by voice: a microphone beside Add words answers “How do I say … in …?” and makes the card");
notes("0.62.0",
  "More free meanings and example sentences without an AI key, from Wikipedia and a Japanese dictionary too");
notes("0.62.0",
  "The sound volume sliders are now at the top of Settings");
notes("0.62.0",
  "Library → Lessons is now called My files");
notes("0.62.0",
  "The games' words have their own button on Home, beside Fishing");
notes("0.61.0",
  "One word list for every game: the words you pick for battles now fill the fishing pond too");
notes("0.61.0",
  "Sound volume: one slider for podcasts, videos and lessons, another for the app's own sounds");
notes("0.61.0",
  "Lessons: a teacher's PDF or Word file with its audio becomes a lesson with questions to answer");
notes("0.61.0",
  "Correct the transcript: a pencil button in the player lets you fix any line");
notes("0.61.0",
  "DLI classes show everyone by username, never a real name, with listening, watching and reading time");
notes("0.60.0",
  "Listen in My audio: record from the microphone and get a transcript");
notes("0.60.0",
  "Scan now puts all the text in a photo into a box you can edit, then make cards from");
notes("0.60.0",
  "The line under Review fades where it is cut off, and waits less before sliding");
notes("0.59.0",
  "Mark words Important with a flag: they come first in reviews and among new words");
notes("0.59.0",
  "Out of new words for your goal? The Review box turns purple, with a Get words button");
notes("0.59.0",
  "Buy a bigger aquarium with pearls, and swap a new fish in when it is full");
notes("0.59.0",
  "Library tabs that need a key now say what is needed and why, with a button to add it");
notes("0.59.0",
  "Contact in Settings: send a problem, a question or an idea");
notes("0.59.0",
  "Pasting a list into Add words no longer opens Scan: fix it in the list box, then use it");
notes("0.59.0",
  "In the web app, Get the app in Settings, with a download for every device");
notes("0.58.0",
  "Each language now has its own long-term goal: set one for Spanish and one for Arabic");
notes("0.58.0",
  "Course audio now comes in one download per unit and is kept on your device");
notes("0.57.0",
  "Learn the new words your long-term goal asks for, straight from the goal card");
notes("0.57.0",
  "Type your own number for new words a day and for the card times");
notes("0.57.0",
  "Pick several folders at once on the Vocab page and for battles");
notes("0.57.0",
  "Find a real one looks for sentences in your own books and transcripts first");
notes("0.57.0",
  "The Mnemonic maker keeps working when your AI key fails, and shows who made each set");
notes("0.57.0",
  "Guild raids in the Guilds tab, with a damage leaderboard and how to hit the boss");
notes("0.56.0",
  "Set a long-term goal: a bar shows how far you are and the pace still needed, even after missed days");
notes("0.56.0",
  "A review calendar: a square for every day, darker the more cards you answered");
notes("0.56.0",
  "The flashcard time bar is now a speed streak, with +10 s time boosts");
notes("0.56.0",
  "Search tools on the Vocab page: folder:, is:due, reviewed:7 and more");
notes("0.56.0",
  "A pronunciation score for Say it and Conversation, with an Azure key");
notes("0.56.0",
  "Tap any word in a course to hear it, see what it means and save it");
notes("0.56.0",
  "Vocab folders show only in the language they were made in");
notes("0.55.0",
  "ICPT prep decks for DLI students in all seven DLI languages, by topic and level");
notes("0.55.0",
  "Words you already have from your DLI basic course are filed in the ICPT folders, not added twice");
notes("0.55.0",
  "Mock OPI for DLI students: a full practice interview, with an estimated level at the end");
notes("0.54.0",
  "Conversation: practise speaking in the Library, with your own AI playing the other person");
notes("0.54.0",
  "38 situations in five levels, from ordering at a café to defending an opinion");
notes("0.54.0",
  "Tap any word in a conversation, get quiet corrections and hints, and a debrief at the end");
notes("0.54.0",
  "Answer by voice: on the computer your voice is written down there and never leaves it");
notes("0.54.0",
  "DLI teachers can make classes and follow their students' practice; it switches on for everyone soon");

notes("0.53.1",
  "The flashcards' answer buttons work again once a card is turned over");

notes("0.53.0",
  "Pick the part of a word the Mnemonic maker works on, right on the word");
notes("0.53.0",
  "Flashcard rewards show in the card's empty corner, never over the word");
notes("0.53.0",
  "Your aquarium shows on Home, and fishing says the right answer's word");
notes("0.53.0",
  "Shirts fit creatures properly, with a collar at the neck");

notes("0.52.0",
  "Every card you remember rolls for a reward, in ten rarities");
notes("0.52.0",
  "Fishing: the creature game's first mini-game, where reviewing words is how you fish");
notes("0.52.0",
  "Friends can see your aquarium and this week's biggest catch");
notes("0.52.0",
  "Battles say the right answer's word when you choose");
notes("0.52.0",
  "Live battles: area attacks a little smaller, lunges quicker");
notes("0.51.0",
  "Creatures walk, breathe and blink, and the winged ones fly");
notes("0.51.0",
  "Seven special colourings to earn, and 46 new things to wear");
notes("0.51.0",
  "Battle questions show the meaning and you pick the word");
notes("0.51.0",
  "Live battles: a steady camera, wider area attacks, and hint cards to find on the arena");
notes("0.51.0",
  "A smoother start for new learners, with Start here on Home");
notes("0.51.0",
  "YouTube videos say when they have a soundtrack in the language you are learning");

notes("0.50.0",
  "Arabic dialect words are read in their own accent: Iraqi, Levantine, Egyptian and Gulf card voices");
notes("0.50.0",
  "Common words get an example sentence without an AI key, in all 16 course languages");
notes("0.50.0",
  "A Battle button on each friend, and the guild raid on Home");
notes("0.50.0",
  "The back of a review card has the Mnemonic maker, a new example sentence and Folders");
notes("0.50.0",
  "Eggs wear hats and wings");
notes("0.50.0",
  "YouTube videos without captions are tagged before you open them");

notes("0.49.0",
  "Battle maps with buildings: a village with a town hall and tavern, a dungeon with traps and hidden rooms, and a fortress with a keep");
notes("0.49.0",
  "Challenge a friend on one of your folders: you each battle the other's team with its words");
notes("0.49.0",
  "Battles can ask the words due for review, or the words in one folder");
notes("0.49.0",
  "Battles pay 25 XP for each word they make well known. Battle tickets are gone: any you had came back as gems");
notes("0.49.0",
  "Three Arabic classics on the free book shelf: the Mu'allaqat, the Thousand and One Nights and the Muqaddimah");

notes("0.48.1",
  "The Mnemonic maker stresses Bisaya words where Wolff's dictionary does: palit is pa-LIT, hatag HA-tag");

notes("0.48.0",
  "The word popup shows each word's grammar: noun or verb, gender, the Arabic root and plurals, and key verb forms such as the Spanish subjunctive");
notes("0.48.0",
  "Tagalog words show their root and affix, and Tagalog and Bisaya verbs their focus forms");
notes("0.48.0",
  "New Plain and Striped shirts, and every shirt follows your creature's light and shadow");
notes("0.48.0",
  "Friends see your creature wearing everything it wears on Home");
notes("0.48.0",
  "Battles unlock at 20 saved words");
notes("0.48.0",
  "Library → + → Podcast opens Trending in your language straight away");
notes("0.48.0",
  "The review screen fits on every phone");

notes("0.47.1",
  "Signing in on the welcome screen takes you straight to Home");
notes("0.47.1",
  "A book file you add goes under the language it is written in: if one didn't show up, add it again");

// Added with the feature, ahead of the release (rename the version if the release is numbered otherwise).
notes("0.47.0",
  "DLI students: unlock your course in Settings → Languages, with its whole vocabulary in Vocab, a folder for each chapter");
notes("0.47.0",
  "The Mnemonic maker learns from the sound-alikes you write in CAPITALS, and leaves out little words such as al-, el and to");
notes("0.47.0",
  "Add words takes whole phrases, such as por favor or إن شاء الله, as one card");
notes("0.47.0",
  "The creature game: every part has a screen of its own, and the Creatures page reads like a creature guide");

notes("0.46.0",
  "Your creature's card on Home: a goal ring round your creature, rewards that fly to their counter, and four big tiles with a dot when something waits");
notes("0.46.0",
  "Vocab: an opened word gets every review-card tool, one tidy row for folders and sorting, and Select to change many words at once");
notes("0.46.0",
  "Choose free or AI for example sentences and memory tricks in Settings, each with a How it works button");
notes("0.46.0",
  "What is Tamkeen is now three pages: How to use Tamkeen, What makes Tamkeen special, and Supporting studies");

notes("0.45.0",
  "Iraqi Arabic: pick Iraqi in Basics for its own grammar and words, with the Baghdad g and ch");
notes("0.45.0",
  "Thai transcripts on your computer now use Pathumma, with about a quarter fewer mistakes on everyday talk");
notes("0.45.0",
  "Latin: learn it from podcasts, audiobooks, books and videos, with each word's dictionary form and meaning a tap away");
notes("0.45.0",
  "Champions: beat ten champions in live battles, one after another, each quicker and sharper than the last");
notes("0.45.0",
  "No AI key needed for mnemonics and example sentences: English sound-alike keywords with a picture, and real sentences from Tatoeba and Wiktionary");
notes("0.45.0",
  "Without AI: example sentences you can already read, sound-alike keywords in your own language that fit the meaning, your dialect course's sentences, and many more Bisaya sentences");

notes("0.45.0",
  "What is Tamkeen in Settings: everything the app can do, and the studies behind its design");

notes("0.45.0",
  "Safer Friends: block and report people, delete your online account, and chat only with friends (16 and older)");

notes("0.44.0",
  "Battles are now live: run your creature around a new arena every time with the stick, the keys, the mouse or your finger, and answer a word question in 5 seconds to land each move",
  "Hatchlings have a baby look of their own",
  "Hold a word to mark it known without opening the popup, or press ? in the popup to keep it amber as not known yet",
  "A Sound effects switch in Settings → Game features",
  "Transcribing shows a scan bar and a writing bar, each with its percentage");

notes("0.43.0",
  "Arabic dialects: pick Levantine, Egyptian, Gulf or Moroccan in Basics for their own grammar and words");

notes("0.43.0",
  "18 new hand-drawn creatures: three for each element, original, cyberpunk and fantasy",
  "Netflix on the computer: switch its audio and subtitles, and use a game controller on its pages",
  "Memorization notes on review cards, with a Use button for each Mnemonic maker keyword",
  "The Library's + button opens on the way to add for the tab you're on");

notes("0.42.0",
  "Your controller works like an Xbox: A selects, B goes back, LB and RB switch tabs",
  "A drawing of the controller in Settings shows what every button does",
  "Creature battles on a grid, with a timeline and new moves to buy in the shop");

notes("0.41.1",
  "Audiobooks in the Library: free LibriVox books in your language, or add your own audiobook files",
  "An Xbox-style controller works on every screen, with a button guide",
  "YouTube videos without captions: Gemini can write them for you");

notes("0.40.0",
  "A fresh look: new fonts for the app's text, titles and numbers",
  "A ? on every screen shows how to use it",
  "Look up any run of words together, across lines, up to 30 words",
  "The Library remembers which kind you were looking at",
  "Reels from your Instagram saves download far more reliably",
  "A tidier word popup and reels page on phones");

notes("0.39.0",
  "Better mnemonics: keywords that really sound like the word, linked to its meaning, each with a picture",
  "Game controller support for videos and review cards",
  "A final read-through of every grammar course",
  "Grammar lessons are marked done on phones and the web app");

notes("0.38.0",
  "Grammar courses for learning English, explained in your own language",
  "Review cards: the translation on the back, tap any text to fix it, hold a word to highlight it",
  "The basics courses highlight each word in the right place",
  "XP for hearing grammar examples and adding Basics words",
  "Problems you can fix open one clear popup with a button to the fix",
  "Basics opens on Grammar first");

notes("0.37.0",
  "Basics in the Library: the 1000 most common words of your language, with sentences and natural audio",
  "A grammar course, explained step by step",
  "Scan words: photograph a vocab list or a single word and add it as cards",
  "Spotify karaoke was removed from the browser extension");

notes("0.36.0",
  "Add words: type or paste many new words at once, with meanings, sentences and audio filled in for you",
  "Look up several words together: drag across them, or hold and slide on a phone",
  "Card voices: every flashcard can be read aloud, including natural Azure voices",
  "Your daily streak on Home and beside your friends' names",
  "Spotify karaoke: tap any word in a song's lyrics (with the browser extension)",
  "Netflix extension: Audio and Subtitles menus, and it follows the language you're learning",
  "A button that goes back to the start of the sentence",
  "Pages and books: one clean text size, full pages, and headings and bold kept from the original",
  "The Word button plays the whole word instead of cutting it short",
  "Dictionary first downloads your language's dictionary by itself",
  "Combos last your whole study session, with no timer",
  "Listening & transcripts settings redesigned, with an accuracy comparison for Thai and Bisaya",
  "The word popup's source selector is at the top right");

notes("0.35.0",
  "Learn German, Persian, Hindi and Korean, and use Tamkeen in them",
  "One Web page screen: paste an address, your saved sites and the news",
  "YouTube topics: news, music, comedy and more, in the language you learn",
  "Netflix with tappable subtitles, in the desktop app or with the Tamkeen extension",
  "Send today's review to Google Calendar at a time you pick",
  "Changes reach your other devices within seconds, and a refresh button in the top bar");

/** Compare two version numbers ("0.35.0"): negative, zero or positive. */
export function compareVersions(a, b) {
  const pa = String(a).split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

// Only a major release is announced in the app (the owner, 2026-12-24: "only major releases should get notifications in
// the app"). Every release after 0.99.5 is quiet unless it is named here: no "Updated to version …" notice
// (versionbanner.js), and its GitHub release isn't marked "latest", which is what the installed apps ask before they
// say "Tamkeen … is available" (.github/workflows/release.yml). Its lines still go in the changelog, and in the list
// the next major release shows.
const MAJOR = new Set(["0.99.8", "1.0.0"]); // (0.99.8: the call overhaul, the owner, 2026-12-26)
const ALL_ANNOUNCED_TO = "0.99.5";

/** Is `version` one the app announces? */
export const isMajor = (version) => MAJOR.has(String(version)) || compareVersions(version, ALL_ANNOUNCED_TO) <= 0;

/** One version's own lines. */
export const linesOf = (version) => [...(WHATS_NEW.get(version) || [])];

/** The newest version the app announces. */
export const newestMajor = () => [...WHATS_NEW.keys()].filter(isMajor).sort(compareVersions).pop();

/** Did a major release come out after `last`, up to `current`? (Someone who skipped it still hears of it.) */
export const majorSince = (last, current) => isMajor(current)
  || [...WHATS_NEW.keys(), ...MAJOR].some((v) => isMajor(v) && compareVersions(v, last) > 0 && compareVersions(v, current) <= 0);

/** What is new since `last` up to `current`, newest version first, at most `max` lines. */
export function whatsNew(last, current, max = 16) {
  return [...WHATS_NEW.keys()]
    .filter((v) => compareVersions(v, current) <= 0 && (!last || compareVersions(v, last) > 0))
    .sort((a, b) => compareVersions(b, a))
    .flatMap((v) => WHATS_NEW.get(v))
    .slice(0, max);
}
