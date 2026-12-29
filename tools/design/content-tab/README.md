# Content tab redesign: mock-ups (2026-12-26)

Nothing here is in the app. `A.html`, `B.html` and `C.html` are the three mock-ups, each a page that opens on its own.
The owner picks one first; then it is built behind a switch in `web/js/prototype.js`.

- `node today.mjs OUT` photographs today's tab (the built web app, made-up data, a fresh browser profile).
- `node build.mjs OUT` writes the three pages, and `OUT/today.html`.
- `sh slot.sh SLOTS node shoot.mjs PICTURES OUT` photographs them, once there is memory and the heavy-work slot is free.

## What the tab holds today

**On every screen:** the language, add a word, help (?), sync, search; then a sideways strip: Home, Favourites, Words, Grammar,
Conversation, Podcasts, YouTube, My webpages, Books, Audiobooks, Reels, My files (and DLI and Classroom for those who have them;
Movies/TV is hidden while unfinished). The tab reopens on the section used last.

| Section | What is in it |
|---|---|
| Home | A map of 11 bubbles sized by time spent, with percentages, dragging and Reset layout; up to three things to continue; a plum ring where a key is missing, which opens an explanation |
| Favourites | Everything marked with the heart, chips by kind |
| Words | 3,000 common words in 60 sets of 50, progress, Continue, mark a set known, add all, type what you hear; a dialect or DLI deck picker |
| Grammar | Units of lessons, Continue, mixed review, lessons made in your own language |
| Conversation | Talk in Tamkeen or Use my own AI app; four choices; Start a call; free, scenario, grammar point; live helper; mock OPI for DLI |
| Podcasts | All episodes, one button per show, auto-transcribe, remove a show |
| YouTube | Paste a link, Recently watched, followed channels, more from a channel, unfollow |
| My webpages | Saved articles; saved sites and news sites are on a page of their own |
| Books | Free classics, a file of your own |
| Audiobooks | A shelf with Continue, LibriVox, files of your own |
| Reels | Watch all, watch the ticked ones, get reels from Instagram |
| My files | Folders, move, sort, paste text, record with Listen, lessons, "From your teachers" |
| DLI, Classroom | Chapters and ICPT decks; class folders with the teacher's notes |

**On the lists:** Filter (show, sort, transcription), Filter by title, two chips with counts, Select all, Transcribe selected,
Delete selected, sync again, Load more. **On each item:** a tick box, status, Transcribe / Cancel / Retry / Write it here, Send, Test,
Move, Delete, and a press-and-hold menu (watched, favourite, share). **Adding:** the round + (it opens on the section showing, or
lists nine ways; the map, Words, Grammar, Conversation and Favourites have no +), and dropping files. **States:** empty with a handwritten arrow, a
missing key, uploading, waiting for the computer, failed with a reason, a first-visit tour.

## Taps, from the Content tab

Counted from the code and the pictures. "Today" starts on the map; when the tab reopens on another section, add a swipe and a tap.

| Job | Today | A | B | C |
|---|---|---|---|---|
| Carry on where I left off | 1, on a small bubble | 1 | 1 | 2 |
| Paste a YouTube link | 2, then paste and Open | 3 (Everything, Add, Video) | 2 (Watch, Find) | 1 (Find) |
| Find something at my level | No way to | 1 (today's step) | 1 (Watch, easiest first) | 0 (it is the screen) |
| Start a conversation | 2, or 3 without a key | 1 when it is a step, else 3 | 2 | 3 |
| Open a class lesson | 3 or more, in one of three places | 1 when it is a step, else 3 | 2 | 2 (Mine) |

## Why it feels overwhelming

1. The first screen offers 11 choices of about the same weight, and the strip above repeats all of them.
2. Nothing says where to start. The one useful thing, Continue, is a small bubble squeezed in among the rest.
3. The sections are named after where things come from (YouTube, webpages, files), not what you want to do.
4. A section opens with its tools: on Podcasts, about 30 things to press come before the first episode is fully in view.
5. Percentages, rings and lines look important but don't help you choose; a new user sees the same map, all empty.

## The principles used

One clear next step per screen; few choices at a time; big targets; each screen does one job; progress you can see; everything
rarely needed one level down. No artwork, mascot, colours, wording or screen of another app is copied.

## Where everything goes

| Today | A: Today's steps | B: Five doors (the pick) | C: One thing at a time |
|---|---|---|---|
| The bubble map, percentages, dragging, Reset layout | Dropped (question 1) | Dropped (question 1) | Dropped (question 1) |
| The strip of sections | The Everything list | The five doors, then chips inside a door | Next, Mine, Find, then chips |
| Continue | The step in progress | The big picture on top | "Started" in Mine |
| Favourites | A row in Everything | The heart at the top | The heart chip in Mine |
| Words, Grammar (dialect and deck pickers stay on their pages) | Rows; also a daily step | Learn | Find, under Practise; Next offers them too |
| Conversation, live helper, mock OPI | A row; also a daily step | Speak | Find, under Practise |
| YouTube, followed channels | Videos | Watch; channels under the YouTube chip | Mine (Watch); new ones in Find |
| Reels, Watch all, Watch these | Reels | Watch, the Reels chip | Mine (Watch); new ones in Find |
| Movies/TV (hidden today) | A row when it is finished | Watch, a chip when it is finished | Mine and Find when it is finished |
| Podcasts, audiobooks | Rows of their own | Listen, with chips | Mine (Listen); new ones in Find |
| Books, webpages, saved and news sites | Rows of their own | Read, with chips | Mine (Read); new ones in Find |
| My files, folders, paste text, Listen recording | My files | Read, the My files chip; a video or recording also shows in Watch or Listen | Mine, a Files chip; adding in Find |
| Teachers' lessons, Classroom, DLI | One row, "My files and class lessons"; also a daily step | Learn, "From your class" (students and teachers only) | Mine, the Class chip |
| The round + and its nine ways | Add in Everything, one button in each section | One button in each door ("Find a video or paste a link") | The Find tab |
| Filter, sort, filter by title, chips with counts | Behind the filter icon in a section | Behind the filter icon in a door | Behind a filter icon in Mine |
| Select all, transcribe or delete several | "Choose several" behind the filter icon | The same | The same |
| Transcribe, Send, Test, Move, Delete on an item | Press and hold, or a ⋯ at the row's end; Transcribe stays on an item with no words yet | The same | The same |
| Auto-transcribe, remove a show, unfollow | The show's or channel's own page | The same | The same |
| The missing-key notes | Shown when you press something that needs it | The same | The same |
| Add a word, help, sync at the top | Behind the ⋯ at the top (question 3) | The same | The same |
| Search in all transcripts | The search icon | The search icon | The search icon (Find's box looks for new things) |
| Dropping files on a computer | On a section | On a door's page | On Mine and Find |
| Status, uploading, failed, waiting for the computer | A line under the item | The same | The same |
| The first-visit tour | Shorter, rewritten | The same | The same |

## Questions for the owner

1. The bubble map goes away in all three, with its percentages and the dragging. All right?
2. My videos, My audio and class lessons can show in two places (say, a video of your own in both Watch and My files). All right, or one only?
3. At the top, add a word, help and sync move behind a ⋯ button. This top bar is on every tab: change it everywhere, or only here?
4. B only: a colour for each door breaks DESIGN.md section 3 (each colour has one job, teal means "press this", plum means a new word).
   Allow five door colours, or keep the doors plain grey?
5. Should the tab always open on the new first screen? Today it reopens on the section used last (his choice, 2026-11-27).

## Rules in DESIGN.md this touches

- Section 3 (colours): B's five door colours are not on the list. The mock-up shows them anyway.
- Section 9 ("no uniform grids of icon + title + two lines"): B's doors come close; Learn is wider, and each has one short line.
- Section 1 (gold means earned): not used, so a finished step in A is teal, not gold.

## What the mock-ups assume

- "You know 91%" is the prototype `know_about`, not released yet. "Easiest first" and C's picks need it, and only work on things whose words are ready.
- A's daily plan and C's picks need new logic for choosing. A beginner's first video needs a small list of videos chosen by hand.
- They are drawn in the dark theme, as the app opened in the test. The colours are the app's tokens, so the light theme follows; B's door colours are the same in both.

## What building B would touch (rough)

- `web/js/pages/library.js`: the first screen, five door pages, and the strip and the toolbar taken out. The largest part.
- `web/js/libraryhome.js`, `web/js/components/homemap.js`, `web/css/libraryhome.css`: the map goes; the "last seven days" log can stay.
- New: a door page component (chips, Carry on, the list, one add button) and its stylesheet.
- `web/js/components/addsheet.js`: one way of adding per door. `web/js/pages/discover.js`, `books.js`, `websites.js`, `reels.js`: back links, and opening from a door.
- `web/js/libsort.js`, `web/js/components/knowabout.js`: easiest first.
- `lessonpanel.js`, `classroompanel.js`, `dlipanel.js`: gathered under "From your class".
- `web/js/app.js` and the phone's twin, `web/css/media.css`, `mobile.css`: old addresses (`?show=…`, `#/feed/…`) must keep working.
- `web/js/prototype.js` (a hidden switch), `DESIGN.md` (door colours, if yes), the 16 interface languages, the tour, tests, and all versions (web, Android, iPhone, computer).

## Phase 2: B, built (prototype `content_doors`)

The first screen and Watch came first (2026-12-26). `doors.mjs` photographs the real app with the switch on, `flow.mjs`
walks it (doors, chips, back, Escape, every old link), `same.mjs` checks that with the switch off the page is the same
as in the released web app. Build `mobile/www` first.

Correction to the inventory above: the plus-on-a-phone icon in the top bar is "Add Tamkeen to your home screen", not
"Add a word".

## Phase 3: every door, ready to go out (branch content-release, 2026-12-28)

`states.mjs` photographs any page as an ordinary user has it (prototype mode off), in any app language, with every state;
`flow.mjs` walks every door, link, menu and way of adding; `desk.py` does the computer app on a fresh data folder;
`ready.mjs` is what they share. `browser.mjs` lets nothing out to the internet.

- **Where an item stands with its words** (the owner, 2026-12-28: "its not supper clear which are doiwnlaoderd or not"):
  one line of one height under every title (`paintState` in `pages/library.js`): a tick and Ready; a Transcribe button; the
  step with its bar; or Failed with the reason (tap it for all of it). Test is in the row's ⋯ menu, only once the words are there.
- **"Downloaded"** can only truthfully be said of the sound in the computer app, which keeps the files: there it says "Sound
  saved on this computer" under Ready. The phones and the web app never keep the sound; they play it from the internet or
  from the learner's Google Drive. (`has_audio` means a file on the computer in `app/api/episodes.py`, but a copy in Drive in
  `mobile/src/js/backend.js`.) The words are kept on every device.
- Somebody with a class or DLI material finds that door first (`doorsFor`); a DLI student gets no common words on top.
- Translations: `tools/i18n/tr/*/388-content-doors.txt` (machine-made).

Not as before: YouTube's silent previews don't play in the list (its rules want a bigger player than a small row has), and
the channel's round picture isn't in the row: "More from this channel" is in the row's ⋯ menu.
