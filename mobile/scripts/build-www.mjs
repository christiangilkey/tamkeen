// Assemble mobile/www: shared screens from ../web, then phone-specific files from ./src on top.
//   node scripts/build-www.mjs
// Shared files are copied (not linked) so the Android build has a self-contained web bundle.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const mobile = join(here, "..");
const web = join(mobile, "..", "web");
const out = join(mobile, "www");

// Files shared verbatim with the desktop app.
const SHARED = [
  "css/app.css",
  "css/media.css",
  "css/reels.css",
  "css/review.css",
  "css/libraryhome.css",
  "css/converse2.css",
  "css/convprompt.css",
  "css/picturereview.css",
  "css/gamelook.css",
  "css/notescard.css", // (the release notes card after an update, notes_card: loaded when it shows)
  "css/stone.css", // (the battles' stone and bronze look, prototype battle_stone)
  "fonts",
  "anki-card",
  "icons",
  "js/wordlookup.js",
  "js/correction.js",
  "js/fixword.js",
  "js/languages.js",
  "js/wordface.js",
  "js/lexicon",
  "js/icons.js",
  "js/pixelicons.js", "js/gamelook.js", // (the game's look on its popups and cards)
  "js/squircle.js",
  "js/nozoom.js",
  "js/scrollhint.js",
  "js/vowels.js",
  "js/wordclip.js",
  "js/sentencestart.js",
  "js/phrase.js",
  "js/components/phrasepick.js",
  "js/whatsnew.js",
  "js/versionbanner.js",
  "js/notescard.js",
  "js/webupdate.js", // (the web app's check for a new build while it stays open)
  "js/components/brandhat.js", "js/components/changelog.js",
  "changelog.md",
  "js/components/whatis.js",
  "js/components/aboutpage.js",
  "whatis-howto.md",
  "whatis-special.md",
  "whatis-studies.md",
  "js/vowelmarks.js",
  "js/game",
  "game-art",
  "screenshots/notes", // (the release notes' pictures: web/screenshots/README.md)
  "js/components/langpicker.js",
  "js/definer.js",
  "js/defsource.js",
  "js/meanings.js",
  "js/components/wordbubble.js",
  "js/popupplace.js", "js/popupask.js", "js/components/popupask.js",
  "js/components/lookupmode.js",
  "js/components/tapswitch.js",
  "js/components/account.js",
  "js/components/safetyui.js",
  "js/components/ankisync.js",
  "js/components/gameswitch.js",
  "js/components/tasktarget.js",
  "js/components/resetapp.js",
  "js/components/langswitch.js",
  "js/social.js",
  "js/onlineage.js",
  "js/safety.js",
  "js/syncpace.js",
  "js/syncnudge.js",
  "js/components/refreshbutton.js",
  "js/vendor/supabase.js",
  "js/pages/library.js",
  "js/pages/player.js",
  "js/pages/vocab.js",
  "js/pages/review.js",
  "js/review",
  "js/pages/search.js",
  "js/pages/friends.js",
  "js/pages/chat.js",
  "js/updatenotice.js",
  "js/pages/home.js",
  "js/progress.js",
  "js/watched.js",
  "js/favourites.js",
  "js/components/favbutton.js",
  "js/components/itemmenu.js",
  "js/folderlang.js",
  "js/playcover.js",
  "js/pages/reader.js",
  "js/pages/book.js",
  "js/pages/books.js",
  "js/books.js",
  "js/bookpages.js",
  "js/blockmarks.js",
  "js/readerlayout.js",
  "js/textsize.js",
  "js/bookfiles.js",
  "js/vendor/pdfjs",
  "js/extract.js",
  "js/pageimport.js",
  "js/ytcaptions.js",
  "js/ytgemini.js",
  "js/ytblocked.js",
  "js/ytpaste.js",
  "js/ytcaptiontag.js",
  "js/youtube.js",
  "js/applink.js",
  "js/ytmedia.js",
  "js/ytpreview.js",
  "js/libsort.js",
  "js/reelerror.js",
  "js/netflix.js",
  "js/nfmedia.js",
  "js/netflix-ttml.js",
  "js/netflix-common.js",
  "js/extbridge.js",
  "js/prime-common.js",
  "js/primevideo.js",
  "js/disney-common.js",
  "js/disneyplus.js", "js/streaming.js",
  "js/components/addonlink.js",
  "js/components/extcaptions.js",
  "js/youtube-browser.js",
  "js/cardtext.js",
  "js/contexttrim.js",  // the example sentence a saved word keeps (prototype context_trim)
  "js/cardvoice.js",
  "js/dialectvoice.js",
  "js/devicevoice.js",
  "js/voiceplay.js",
  "js/snippetplayer.js",
  "js/oggjoin.js",
  "js/components/voicesetup.js",
  "js/addwords.js",
  "js/examples.js",
  "js/cardaudio.js",
  "js/listenrec.js",
  "js/components/listenbox.js",
  "js/components/wordbuilder.js",
  // Add words → Which meaning? (prototype sense_choice)
  "js/senses.js",
  "js/components/sensechoice.js",
  "js/components/wordchoice.js",
  "js/components/dictpick.js",
  "js/components/savefolder.js",
  "js/components/wordeditor.js",
  "js/components/wordtools.js",
  "js/components/wordscan.js",
  "js/scanwords.js",
  "js/scanread.js",
  "js/ocr.js",
  "js/ocrprep.js",
  "js/ocrread.js",
  "js/ocrwords.js",
  "js/vendor/tesseract",
  "js/youtube-home.js",
  "js/ytfollow.js",
  "js/igcollections.js",
  "js/aikeys.js",
  "js/learnlist.js",
  "js/pages/reels.js",
  "js/reel-embed.js",
  "js/reel-page.js",
  "js/browser-home.js",
  "js/browser-sites.js",
  "js/trending.js",
  "js/podcast-picks.js",
  "js/pages/discover.js",
  "js/pages/websites.js",
  "js/components/studycard.js",
  "js/components/sendmedia.js",
  "js/sharetext.js",
  "js/components/avatar.js",
  "js/components/modal.js",
  "js/components/steady.js",
  "js/components/geminicaptions.js",
  "js/components/fixit.js",
  "js/fixes.js",
  "js/toaster.js",
  "js/pageretry.js",   // (a page whose files didn't arrive: asked again, the app loaded again once, then a Reload card)
  "js/padmap.js",
  "js/gamepad.js",
  "js/gameback.js",
  "js/padcursor.js",
  "js/padscreens.js",
  "js/components/controllerpanel.js",
  "js/components/paddiagram.js",
  "js/coursedata.js",
  "js/coursenames.js",
  "js/courseknowndata.js",
  "js/libraryhome.js",
  "js/tabnames.js",
  "js/pagefacts.js",
  "js/listening.js",
  "js/listensync.js",
  "js/reelcover.js",
  "js/components/continuecard.js",
  "js/components/homemap.js",
  "js/doors.js",  // Content as doors (prototype content_doors)
  "js/components/doorspage.js",
  "js/coursepacks.js",
  "js/coursecards.js",
  "js/wordlists.js",
  "js/wordlistrule.js",
  "js/components/coursepanel.js",
  "js/components/courseknown.js",
  "js/grammardata.js",
  "js/grammarstore.js",
  "js/dualsubs.js",
  "js/dualstore.js",
  "js/components/dualline.js",
  // Prototype mode: new features the owner tries first (five taps on the version)
  "js/prototype.js",
  "js/newbadge.js",  // a New badge on a tile until it is opened once (prototype battle_new_badge)
  // Type what you hear (dictation), in every player with sound
  "js/dictation.js",
  "js/components/dictation.js",
  "js/components/mediawait.js",  // a video still loading: the spinner, then Try again
  "js/components/dubtip.js",  // a YouTube video with a dubbed track in the language learned: how to choose it
  // lesson bundles: a teacher's PDF / Word file with its audio as a passage, tracks and questions
  "js/lessons.js",
  "js/filefolders.js",  // folders in My files (prototype my_files_folders)
  "js/components/myfiles.js",
  "js/lessonparse.js",
  "js/lessonfiles.js",
  "js/lessonocr.js",
  "js/lessonai.js",
  "js/quizai.js",
  "js/components/contenttest.js",
  "js/lessonstore.js",
  "js/dlilessons.js",
  "js/transcriptedit.js",
  "js/components/lessonpanel.js",
  "js/components/lessonview.js",
  "js/components/lessonedit.js",
  "js/components/lessonteach.js",
  "js/components/lessonbar.js",
  "js/components/lessonwords.js",
  "js/lessonwordlist.js",
  "js/pagelayout.js",  // a file shown as its real pages (prototype file_pages)
  "js/pagefiles.js",
  "js/pagestore.js",
  "js/pageprint.js",   // (its pages with their answers as a PDF, made on the device)
  "js/pagepack.js",    // (its pages sent with it to a class, the owner's 27A)
  "js/components/pagesheet.js",
  "js/components/transcripteditor.js",
  "js/saytext.js",
  // Settings → Sound volume: the level of the app's own sounds (not the media)
  "js/appvolume.js",
  "js/components/soundvolume.js",
  "js/components/grammarpanel.js",
  "js/components/coursewords.js",
  // Library → Conversation: speaking practice (the phone's own hear-service.js is in src/)
  "js/conversedata.js",
  "js/converse.js",
  "js/convprompt.js",                // (Conversation as a prompt builder: prototype converse_prompts)
  "js/grammarladder.js",             // (speaking and grammar points per language: prototype grammar_ladder)
  "js/hearcheck.js",                 // (does the transcription key work? asked before the live helper listens)
  "js/callage.js",                   // (voice calls: only for learners who answered 18 or older)
  "js/callideas.js",                 // (which ideas for what to say stand on the call's screen, and when)
  "js/callscript.js",                // (what both sides of a call say, and the learner's mistakes: prototype call_script)
  "js/callwords.js",                 // (the learner's own words in a call's suggestions: prototype call_folder_words)
  "js/voicecall.js",                 // (a voice call with an AI: prototype voice_call; its sound and its microphone)
  "js/callaudio.js",
  "js/micmeter.js",                  // (the microphone's bars on the call's screen: prototype call_mic_meter)
  "js/callworklet.js",
  "js/livehelp.js",                  // (the live conversation helper's words: prototype live_helper)
  "js/liveideas.js",                 // (its ideas with no AI: prototype live_helper)
  "js/chatwords.js",                 // (its words saved in an AI chat, read back into Add words)
  "js/converse2.js",                 // (Conversations v2: prototype conversations_v2)
  "js/rails.js",                     // (its offline scripts on rails, and the understanding model)
  "js/rails/es.js",
  "js/rails/ar.js",
  "js/rails/ar-lev.js",
  "js/understand.js",
  "js/localstt.js",                  // (listening on this device: Whisper in the page, prototype local_stt)
  "js/localstt-worker.js",
  "vendor/transformers/transformers.min.js",
  "vendor/transformers/ort-wasm-simd-threaded.jsep.mjs",
  "js/hearmic.js",
  // The microphone in the notes boxes (prototype notes_mic): review card, word editor, Add words
  "js/components/notesmic.js",
  "js/notestyping.js",
  "js/micturn.js",                   // (one microphone at a time)
  "js/livehear.js",                  // (words as you speak in Conversation: the browser's or the phone's recogniser)
  // Vocab → Ask by voice, the microphone beside Add words (how do I say colorful in Spanish?)
  "js/voiceask.js",
  "js/voiceask-native.js",  // (questions in the learner's own language: prototype voice_ask_native)
  "js/components/voiceask.js",
  // A pronunciation score from Azure for Say it (review/pronounce.js) and Conversation
  "js/pronscore.js",
  "js/components/pronresult.js",
  "js/components/conversepanel.js",
  "js/components/conversepanel2.js",
  "js/components/convpromptpanel.js",
  "js/components/callscript.js",     // (that script on the call's screen: prototype call_script)
  "js/components/callfolders.js",    // (the folders they come from: prototype call_folder_words)
  "js/components/callask.js",        // (type your own, over its suggestions: prototype call_ask)
  "js/components/voicecall.js",      // (the call's screen and its key field)
  "js/components/livehelper.js",     // (the live conversation helper's screen: prototype live_helper)
  "js/components/selectsheet.js",
  "js/filedrop.js",
  "js/mediaproblem.js",
  "js/videoconvert.js",
  "js/videoconvert-core.js",
  "js/videoconvert-worker.js",
  "js/vendor/mediabunny",
  "js/components/troubleshoot.js",
  "js/components/tour.js",
  "js/components/firstlines.js", // (three lines on the first visit)
  "js/components/ordinary.js", // (an ordinary screen, or the middle of a game or review?)
  "js/components/firsttips.js", // (one-line tips at the moment of need)
  "js/components/knowsome.js", // (Already know some, on the Words page)
  "js/components/knowabout.js", // (how much of each item you know, prototype know_about)
  "js/components/modeloffer.js", // (the speech model on the computer, offered when first needed)
  "js/components/guideart.js",
  "js/components/helpbutton.js",
  "js/chatnotify.js",
  "js/trouble.js",
  "js/components/addsheet.js",
  "js/audiobooks.js",
  "js/components/audiobooksheet.js",
  "js/components/keyhelp.js",
  "js/components/aisetup.js",
  "js/components/freehelpers.js",
  // DLI students (dli.js): the card in Settings, the Library tab, and the encrypted material itself
  "js/dli.js",
  "js/dlicontent.js",
  "js/dliwords.js",
  "js/dlicleanup.js",
  "js/components/dlicard.js",
  "js/components/dlipanel.js",
  "js/components/dlitips.js",
  // DLI classes: the sharing step, the teacher's and the owner's screens, the weekly numbers
  "js/dliweeks.js",
  // the creator's bar on Home: people online and the online service's limits
  "js/pages/class.js",
  // the Classroom in the Library: a class's shared material and the teacher's notes on its words
  "js/classnotes.js",
  "js/components/classroompanel.js",
  // the Class tab's content in stages, saved words, glossaries, class guests and class battles (prototype class_start)
  "js/classwords.js",
  "js/classguest.js",
  "js/components/classroomview.js",
  "js/components/classeditor.js",
  "js/components/classbattle.js",
  // a teacher's own recording played from their Drive (47 A): Tamkeen's Drive API key, which the owner fills in
  "js/drivekey.js",
  "js/creatorstats.js",
  // gifts from the creator to a chosen user (game/gifts.js is with the game)
  "js/giftsync.js",
  "js/components/giftpanel.js",
  // ranked battles: the rating, the queue, the leaderboard (game/ranked.js and ranked-ui.js are with the game)
  "js/rankedsync.js",
  "js/raidsync.js",
  "js/components/creatorbar.js",
  "js/dliclass.js",
  "js/dlitime.js",
  "js/components/dlishare.js",
  "js/components/dliteach.js",
  "dli",
  "js/helpersource.js",
  "js/components/settingsui.js",
  "js/components/licenses.js",
  "js/components/contact.js",
  "js/components/problemlink.js",
  "js/tokenuse.js",
  "js/stt.js",
  "js/sttjob.js",
  "js/soundcopy.js",
  "js/retimecards.js",
  "js/sttmend.js",
  "js/components/sttsetup.js",
  "js/components/localsttpanel.js",
  "js/components/ownmodel.js",
  "js/components/onboarding.js",
  "js/commonwords.js",
  "js/wordlists",
  "js/i18n.js",
  "i18n",
  // Pictures on the backs of cards (prototype card_pictures)
  "js/cardpicture.js",
  "js/picturesafe.js",
  "js/picturecheck.js",
  "js/vendor/picturecheck",
  "js/picturebatch.js",
  // Grammar notes (prototype grammar_notes)
  "js/grammarfields.js",
  "js/grammarwiki.js",
  "js/grammarai.js",
  "js/grammarfill.js",
  "js/components/grammarnotes.js",
  "js/components/grammarsheet.js",
  "js/picturereview.js",                // (Check my pictures: prototype picture_review)
  "js/components/picturereview.js",
  "js/components/cardpic.js",
  "js/components/readingshare.js", // (Settings, Review cards and the reviewer: how many reading checks)
  "js/components/picturesettings.js",
];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const rel of SHARED) {
  const src = join(web, rel);
  if (!existsSync(src)) throw new Error(`Missing shared file: ${src}`);
  cpSync(src, join(out, rel), { recursive: true });
}
// The open-source licences the phone and web app are built on (Settings → Data & updates → About):
// licenses/index.json, the list the computer's About page reads too, and each one's text.
const licenses = join(mobile, "..", "licenses");
const licenseList = JSON.parse(readFileSync(join(licenses, "index.json"), "utf8"))
  .filter((l) => !l.on || l.on.includes("phone"));
mkdirSync(join(out, "licenses"), { recursive: true });
writeFileSync(join(out, "licenses", "index.json"), JSON.stringify(licenseList, null, 1));
for (const l of licenseList) cpSync(join(licenses, l.file), join(out, "licenses", l.file));
// Capacitor's core library (a single self-contained module) so plain <script type="module">
// code can reach native plugins without a bundler.
cpSync(join(mobile, "node_modules", "@capacitor", "core", "dist", "index.js"), join(out, "js", "vendor", "capacitor-core.js"));
// Phone-specific files (index.html, app shell, storage, sync, settings) override shared ones.
cpSync(join(mobile, "src"), out, { recursive: true });
// This build's version (set by the release workflow), so the app can tell when a newer one exists.
const version = process.env.APP_VERSION || "0.0.0-dev";
writeFileSync(join(out, "js", "version.js"), `export const APP_VERSION = ${JSON.stringify(version)};\n`);
console.log(`Built ${out} (version ${version})`);
