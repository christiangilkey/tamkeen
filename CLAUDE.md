# Tamkeen: rules for every chat

Read `HANDOFF.md` first. Several chats edit this checkout at once: check `git status` before editing shared files.

**When you finish a piece of work, message "Temkeen Main Chat"** (SendMessage; ListAgents shows it). Give
what it does in one or two plain sentences, the commit hashes (or the files changed if not committed),
whether pytest and the JS tests pass, and what's unfinished. That chat commits and releases; without the
message new work gets lost between versions. Never tag or release yourself.

**Every new feature starts as a prototype** (the owner, 2026-11-18). Add a row to `PROTOTYPES` in
`web/js/prototype.js` with `released: false`, and have the feature's code check `feature("<id>")` before it shows
itself or changes how something old behaves. Only the owner's devices see it: five quick taps on the version in
Settings (the About heading in the web app) switch prototype mode on. Ordinary users get the app as before. When the
owner says to release ("merge it to live"), set `released: true`, and only then add its CHANGELOG line and its
`whatis-special.md` bullet. Bug fixes don't need this.

**Before any visual change, read `DESIGN.md`** (the owner's design rules, 2026-11-27: colours, type, spacing,
squircle corners, no box inside a box, one main thing per screen) and run its checklist before you say you're done.

**When a feature is released or a clever workaround lands, add it to `web/whatis-special.md`** ("What makes Tamkeen
special" in Settings; the owner wants it kept up to date). One bullet in the right section, in the page's style:
a bold title, the problem in *italics*, then how Tamkeen solves it in plain words, with real numbers where there
are any. Bug fixes and small tweaks don't go there (they go in CHANGELOG.md). The main chat checks it at every release.

## Access control matrix (who may do what)

Keep this true when you add a feature: enforce it where marked (database rules, the desktop server), never only
in the page. The online part is `supabase/v8-safety.sql` (written 2026-11-06; applied to the live database
on 2026-11-27, with every later file up to v22). Full rules: HANDOFF "Online safety" and
"Local server".

**People.** *Me* = the signed-in user acting on their own data. *Friend* = an accepted friendship. *Guild-mate* =
in a guild with me, not a friend. *Known* = friend, guild-mate, or anyone I share a pending request, invite,
battle, gift, message or shared folder with. *Stranger* = any other signed-in user. *Blocked* = either of us
blocked the other (it ends the friendship and beats every other row). *Under 16 / not asked* = the age check in
`web/js/onlineage.js` (agegate.js until v0.88.5: blockers stop that name) hasn't passed: no online access at all (no sign-in, signed out on the device). *Admin* = the
service role or the Supabase SQL editor.

| Online data (Supabase) | Me | Friend | Guild-mate | Stranger | Blocked | Admin |
|---|---|---|---|---|---|---|
| Profile: username, photo | edit, delete | see | see | find by exact username only (`find_user`) | no | all |
| Email address | see (from Google) | no | no | no | no | all |
| Friend request | send (20/day), cancel | accept, remove | send | send | no | all |
| Messages and voice notes | send, unsend, read own | send, read own chat | no | no | no | all (not end-to-end encrypted) |
| "What I'm studying", online status, game team | edit | see | see | no | no | all |
| Battles, gifts | send (limits) | send | send | no | no | all |
| Guild | create (5), leave, invite friends | can invite me to theirs | see members | see name and tag | no | all |
| Shared folders and words | edit if member | added by a member | no | no | no | all |
| Reports | file (20/day) | no | no | no | no | read, act |
| Blocks | add, remove, list mine | no | no | no | no | all |
| Delete account (`delete_my_account`) | yes, everything | no | no | no | no | anyone (`private.delete_user`) |
| Helper checks (`private.*`) | through rules only | no | no | no | no | all |

| DLI classes (`supabase/v10-dli-classes.sql`) | DLI student (me) | Teacher of a class I'm in | Another teacher | Owner | Anyone else signed in | Signed out |
|---|---|---|---|---|---|---|
| My username (shown in place of a name: no real name is asked for or kept since v11), DLI language, day I agreed and first joined | see, delete (stop sharing) | see | no | see, delete | no | no |
| My weekly numbers (days, flashcard minutes, listening/watching/reading minutes per device (v11), reviews, remembered, new words, words, known; the activity level made from them) | see, send | see, from the week I joined their class | no | see | no | no |
| My words, meanings, library, recordings | never sent | no | no | no | no | no |
| A class: name, teachers' usernames | see if I'm in it; leave | rename, new codes, delete, remove a student | no | see name and counts | no | no |
| A class's teachers (`supabase/v13-dli-class-teachers.sql`, prototype `class_teachers`) | see their usernames under the class | list; add another DLI teacher by username; take out one who joined after them | no | as before | no | no |
| An invitation to a class (`supabase/v15-dli-class-tab.sql`, prototype `class_tab`) | see mine; accept or decline | send by username (wrong names capped at 20 a day), see who hasn't answered, take back; sees nothing of the student until they accept | no | no | no | no |
| Classmates: username and activity level (one word, never the numbers) | see, and be seen, only after agreeing to it in the Class tab (wording 3) | see those who agreed | no | no | no | no |
| Something sent to a class: title, kind, link, its words as a file (bucket `dli-class`); with v17 kept until removed (300 a class) | see, add to my library | send (100 a day; 30 before v17), remove | no | no | no | no |
| The Classroom (`supabase/v17-dli-classroom.sql`, prototype `classroom`): a class's folders; on each item the teacher's notes on its words (important, the teacher's meaning, a note, the sentence) | see; the notes show in my word popup; adding the important words to my cards happens on my device only | make, rename and remove folders; move, change in place (transcript, notes), remove items | no | no | no | no |
| Classroom stages (`supabase/v24-dli-class-content.sql`, prototype `class_start`): draft, viewable, review | no drafts; a viewable item without its transcript file (audio, video) or the teacher's notes, only a reading item's text and an audio item's shape (line lengths, never words); everything at review. Words I save for later stay on my device | add at any stage; draft and viewable back and forth; review is final; give an item's shape | no | no | no | no |
| Joining a class by its code (`dli_join_class`, v24, prototype `class_start`) | type the code and agree on the screen that lists what is shared: in at once, with the class's DLI language | give the code; set the class's DLI language | no | no | anyone signed in may join this way; wrong codes capped at 20 a day | no |
| A class guest (`dli_guest_join`, `_me`, `_rename`, `_classroom`, `_leave`, v24, prototype `class_start`; decisions 20-26, 42 B): a made-up name ("Guest Falcon 12") and a pass kept in their browser (only its sha256 is stored, `private.dli_guests`); the class's files through the storage rule "dli-class: guests read" | no | turn "Let guests join" on or off (`dli_set_guests`), see the guests (`dli_class_guests`), remove one (`dli_remove_guest`; the pass stops at once) | no | no | as signed out | with the link (learntamkeen.com/join/CODE) while it is on: join (60 a class, 20 new an hour, 20 wrong codes a day an address), see what a student sees at each stage, roll a new name, leave. **No age question** (the owner's choice 21 B: deliberate, keep it). Saved and added words stay in that browser |
| Class battles (prototype `class_start`, decisions 4 A, 16 A, 17 A, 27-33; `components/classbattle.js`): the battle room is Realtime presence on `class-<class id>` (username or guest name, how grown the team is), challenges on the same channel, the battle on `ranked-class-<match id>` | in the room only after pressing "Enter the battle room"; challenge and battle the others in it; no rating, the usual battle XP on my device | picks the battle words: one shared word list (`dli_set_battle_words`); none picked, no battles | no | no | no (the class id is never shown outside the class; the channel is not checked by the database, so nothing secret goes over it) | a guest of the class, as a student, with three of the six first creatures |
| A teacher's own audio or video file (prototype `class_start`, decisions 44 A via Drive, 45 A, 46 A, 47 A; `app/classmedia.py`, `mobile/src/js/classmedia.js`, `web/js/drivekey.js`): a copy in "Tamkeen class files" in the teacher's own My Drive, open to anyone with its link; the class item (kind `recording`) keeps only the copy's Drive id and type | plays it in Tamkeen's own player, fetched from Drive with Tamkeen's public Drive-only API key; never shown as a link; its transcript waits for review, like other audio | adding one of their own files puts the copy there (Google's drive.file, asked the first time: only files Tamkeen makes); removing the item takes the link sharing back (the copy stays in their Drive) | no | no | only with the copy's id, which is never shown outside the class | a guest of the class, as a student |
| A class's codes | no | see | no | no | no | no |
| Teacher code | no | no | no | see, replace | no | no |
| Becoming a teacher / the owner | tick "I'm a DLI teacher" (v24: no teacher code; before v24, the teacher code) | already one | the tick, or another teacher's class code | by the one-time owner code (shown when the SQL file is first run) | the tick (v24), making a class, or another teacher's class code; before v24 the teacher code, wrong codes capped at 20 a day | no |
| A teacher's note on a student | no | on that teacher's device only, never sent | no | no | no | no |
| A lesson sent to a class (`supabase/v12-dli-lessons.sql`): title, questions, passage, audio files, corrected transcripts | see, once sent | add, correct, take back | no | no | no | no |
| A lesson's answer key | never | see, change | no | no | no | no |
| My answers to a lesson (sent only when I press Hand in) and the study words a teacher gave me | see, hand in again | see; give study words | no | no | no | no |

The DLI tables have row-level security on and **no** reading or writing rule: everything goes through the `dli_*`
functions, each of which checks who is asking (`tests/js/dliweeks.test.mjs` fails if a rule or an unlisted call
appears). A student must agree on a screen that lists what is shared (`web/js/components/dlishare.js` SHARE_TEXT;
raise `WORDING` in `dliclass.js` if what is shared changes). Applied to the live database on 2026-11-27.

| The creator's view (`supabase/v14-creator.sql`, prototype `creator_bar`) | Creator (a row in `private.creators`) | Anyone else signed in | Signed out |
|---|---|---|---|
| Am I a creator? (`am_creator`) | yes | told no | no |
| People online now, accounts, active users, database and file sizes, biggest tables (`creator_stats`: counts and sizes only, nothing about any one person) | see | no | no |
| Who the creators are | SQL editor only | no | no |
| People who don't sign in to Friends (`supabase/v25-anonymous-count.sql`, `creator_visitors`): online now, today and the last 14 days, counts only | see | no | no |
| A device's daily random code (`here`, `private.anon_here`; kept a day after last seen, nothing else with it but "synced with Google"; daily totals 90 days) | sends its own when not signed in to Friends | sends its own when not signed in to Friends; never when signed in (counted by the heartbeat) | sends its own (under 16: nothing); reads nothing |
| A gift to a user's game (`supabase/v16-owner-gifts.sql`, prototype `owner_gifts`): coins, gems, XP, glow (added or taken away), items, moves, unlocks, creatures | give to anyone by username, see the record of all gifts, take back one not yet collected | see and collect only their own (never who gave it); the app adds it to their game once | no |
| Anyone's game itself (kept on their devices and in their own Google Drive) | cannot see or change it | their own only | no |

| Ranked battles (`supabase/v18-ranked.sql` + `v19-ranked-no-pair-limit.sql`, prototype `ranked`; the champion: `v22-ranked-champion.sql`) | Me | The player I'm matched with | Anyone else signed in | Blocked (either way) | Under 16 / signed out | Admin |
|---|---|---|---|---|---|---|
| My rating, ranked battles, wins, place (`ranked_me`) | see | my rating and games, during the match | the rating, on the leaderboard if in the top 50; also battles and wins if I'm the champion | not on their leaderboard | no | all |
| The queue (`ranked_join`, `ranked_poll`, `ranked_leave`) | join, stay (polled), leave | is paired with me only when within the window and not blocked (as often as we like) | never sees who is waiting | never paired | no | all |
| A match: our usernames, ratings, arena seed | see (only my own matches) | see | no | never made | no | all |
| A match's result (`ranked_report`, `ranked_result`) | report once (won, lost, quit, broken); the server decides from both reports | reports once too | no | no | no | all |
| The live battle itself (Realtime broadcast channel `ranked-<match id>`, `web/js/game/rankedlive.js`): my team (as sent to friends), my card count, my moves, whether each answer was right and fast (never the words) | send, and see the other's | sends theirs, sees mine; whatever arrives is checked before use (team as a friend's, moves it has, numbers in range) | only with the match id, which is never shown to them | never matched | no | not stored anywhere |
| Leaderboard (`ranked_top`): usernames and ratings of the top 20-50, nothing else | see | see | see | left out | no | all |
| The champion in the championship hall (`ranked_champion`, `supabase/v22-ranked-champion.sql`, prototype `ranked_champion`): the best player's username, rating, wins and battles, and the team they last took into a ranked battle (kept by `ranked_showcase_set` when a ranked battle starts; checked again on arrival as a friend's team) | if I'm the best, all of it shows to everyone signed in; the Settings switch "Show my team if I'm the ranked champion" (on unless switched off) hides my team, leaving my username and rating | as anyone | sees the best player neither of them has blocked: username, rating, record, team (unless hidden) | left out (each sees the next best instead) | no | all |
| Ratings themselves | changed only by the server's settling of a match | no | no | no | no | all |

| Live raid bosses (`supabase/v23-raid-live.sql`, prototype `raid_live`; `web/js/raidsync.js`, `game/partylive.js`, `game/crowdbattle.js`) | Me | A friend or guild-mate (connected) | Another member of the same raid | Anyone else signed in | Blocked (either way) | Under 16 / signed out | Admin |
|---|---|---|---|---|---|---|---|
| A gathering raid (`raid_open`, `raid_invites`, `raid_join`, `raid_poll`, `raid_start`, `raid_leave`): the boss, the opener's and members' usernames, how long it has gathered | open one (100 a day), see mine, leave; start it if I opened it (2 to 8 players) | sees mine in `raid_invites` and may join while it gathers (3 minutes, 8 at most) | sees the members' usernames | never sees it, can't join | can't join a raid with anyone who blocked them or whom they blocked; never shown it | no | all |
| A raid's arena seed and who runs the battle | see (a member) | after joining | see | no | no | no | all |
| The live battle itself (Realtime broadcast channel `party-<raid id>`, `partylive.js`): my team (as sent to friends; boss moves stripped), my card count, my controls, whether each answer was right and fast (never the words); the host's pictures of the battle | send, and see the others' | as a member | sends theirs, sees mine; whatever arrives is checked before use (sender a member, team as a friend's, moves it has, numbers in range) | only with the raid id, which is never shown to them | never in a raid with me | no | not stored anywhere |
| How it ended (`raid_report`: won, lost, quit, broken) | report once | as a member | reports once too; the server settles it (won when someone says won and more say won than lost) | no | no | no | all |
| Who beat this week's boss (`raid_week`, table `raid_wins`) | see mine | sees my username in their list | as a friend or guild-mate, if they are one | no | left out | no | all |
| The week's raid reward, battle XP | on my device only (rules.claimRaid once a week, after the server says won; finishBattle mode `raid`, no rating) | no | no | no | no | no | cannot see or change it |
| Boss-only moves (`raid.js` BOSS_MOVES) | never on any creature: kept out of `data.js` MOVES, so levels, the shop, gifts, merging and teams arriving from others can't hold them | no | no | no | no | no | no |

| The trophy fish at the pier (`supabase/v21-trophy-fish.sql`, prototype `trophy_fish`) | Me | Anyone else signed in | Blocked (either way) | Under 16 / signed out | Admin |
|---|---|---|---|---|---|
| This week's biggest catch (`trophy_fish`): the catcher's username and the fish (kind, rarity, length), read from the "best catch this week" my app keeps in my game profile (v9) | see; if it's mine, everyone signed in sees it (no switch to hide: the owner's choice, 2026-11-28) | sees the biggest catch from someone neither of them has blocked | left out (each sees the next biggest instead) | no | all |
| A catch longer than its kind grows, a kind the game lacks, a rarity between steps | never shown (`private.fish_kinds`, the cheat guard) | never shown | no | no | all |
| The rest of my game profile and aquarium | as before: friends and guild-mates only (v9) | no | no | no | all |

| Voice calls with an AI (prototype `voice_call`; `web/js/callage.js`, `web/js/voicecall.js`, `web/js/onlineage.js`) | 18 or over by their date of birth | Under 18 by it | Not asked yet (also a bare 16+ "ok") | A DLI student (Settings: "I'm a DLI student") | Another account, or signed out, on the same device | Admin |
|---|---|---|---|---|---|---|
| Start a call: the microphone, the connection to Google | yes, with their own key | no: told Google's rules allow only 18 and over, when calls open, and "Wrong date of birth? Change it" | no: asked the month and year of birth first (the 16+ question's form; one answer fills both) | yes, never asked, unless an answer already says under 18 | asked for themselves; another account's yes never counts | no |
| The calls key box in Settings, and checking a key with Google | yes | no: the same reason and change link | no: a button that asks | yes | as not asked | no |
| The date of birth itself | never kept: only the month they turn 16 (`online_from`, synced, as before) and, on this device, "ok" or the month calls open (localStorage `tamkeenCallAge`, per account) | the same | none kept | the same | a signed-out answer goes when somebody signs in | cannot see it |
| Changing the date | in Settings, or by the change link; updates both answers (a date under 16 also closes the online features) | the same | answering is the change | the same | for themselves | no |
| My own words written down during a call, and the mistakes marked in them (prototype `call_script`) | on my screen only, until it closes: never saved, synced or logged (a word I save as a card keeps its sentence); each turn goes once more to Google with the same key while Corrections is on | no calls | no calls | as 18 or over | no | cannot see them |
| "Use my own AI app" and the Live helper | yes | yes | yes | yes | yes | no |

Enforced in the app's code at the start of a call, at every connection and before the key is sent; not by a server, as
the call goes straight from the device to Google. Two people on one device and one account can't be told apart. The 16+
online rule and the class guests' exception (no age question) are unchanged.

Message size, uploads and daily counts are capped in SQL. `created_at` is set by the server. Friends' game
data is validated again on arrival (`web/js/game/remote.js`) and drawn without raw HTML.

| Desktop app's local server (`app/guard.py`) | Tamkeen's own page | Other websites | Other programs on the computer | Anki add-on |
|---|---|---|---|---|
| Any request (Host must be the app's own, Origin exact) | yes | refused | only with a right Host | yes |
| Read settings without keys (GET) | yes | no | yes | as other programs |
| Read AI, Azure and transcription keys | yes, with the session token | no | no | no |
| Google refresh token, Anki token | never sent to any page | no | no | no |
| Change anything (non-GET `/api/*`) | yes, with the session token | no | no | only its own routes, with its own token |
| Sign-in, device id, Anki settings | not from the page | no | no | no |

| Your own data | Where it lives | Who can read it |
|---|---|---|
| Library, transcripts, words, settings, keys | the device | you (and Tamkeen's page) |
| The same, synced | your own Google Drive (hidden app folder) | you; never Tamkeen's developer |
| A recording a teacher shares with a class (prototype `class_start`) | a copy in their own My Drive, folder "Tamkeen class files" | the teacher; anyone with its link (Tamkeen keeps it inside the class item, never shown); never Tamkeen's developer |
| Web app storage | the browser, at `christiangilkey.github.io` | that address, which other sites of Chris's share (a known risk; moving is "later") |
| Web app fetches | Cloudflare go-between server | sees addresses and internet address; stores nothing |
| YouTube captions the extension reads (prototype `extension_youtube`), from a video page the learner opened and pressed Add on | the browser's extension, until the web app takes them into the library | you; never Tamkeen's developer |
