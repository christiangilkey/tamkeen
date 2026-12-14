# Adventure co-op: the plan (2026-12-13, planning only, no code yet)

> **SHELVED (the owner, 2026-12-13): "raids will be the multiplayer thing."** Adventure stays a solo mode. Nothing
> here was built: no `adv_coop` flag, no code, and `supabase/v32-adventure-coop.sql` was never written (number 32 is
> free again). Kept only as a record of the idea.

The owner chose it on 2026-12-13 (`adv-next-build.png`, **D**): "play together", friends and guild-mates join your run,
**up to 4** (decision 13 A). This builds on the plan's section 7.2 (game/ADVENTURE-PLAN.md) and on the live raids
(`partylive.js`, `raidsync.js`, `supabase/v23-raid-live.sql`), which already do "several devices, one battle".
Everything goes behind a new prototype flag, **`adv_coop`**, until the owner says to release it.

## 1. In plain words
- One player opens a **gathering** from the Adventure block on the Battle sheet ("Play together"). Their friends and
  guild-mates who are online see an invite and can join for 3 minutes. The opener starts it when 2 to 4 are in.
- The **opener's phone runs the run** (the host), as in a raid. The others' phones draw the host's pictures of it,
  send their own controls, and answer their own flashcards. If the host drops, the next player in joining order takes
  over from the last picture.
- Everyone walks the same areas together, each with **their own team, their own items and their own cards**. A chest
  gives its item to whoever opens it, and that player answers its 10 cards under their own shield.
- Nothing from co-op leaves the run except what every run already gives: coins (same daily cap), the Item book, and,
  once built, the Collector's skins. Nobody's items or team make anyone stronger outside the run.

## 2. How the run syncs (host-led, as the raid)
- **Channel:** a Supabase Realtime broadcast channel `adv-<party id>` (the id is told only to its members, as raids).
  The same link code as raids: `partylive.js` (hello with your team, team checks, quiet guest / quiet host, handover).
  Adventure plugs in its own engine calls, the "agreed calls" partylive already names (snapshot, applySnapshot,
  input, answer, takeOver, addPlayer, removePlayer).
- **The map is not sent.** Every phone builds the same area from the run's seed (it already does: `newArea` is seeded).
  Pictures carry only what moves or changes: foes near any player (place, health, what they're doing), every player's
  creatures, opened chests and woken things, shots, hazard zones, the fog clock.
- **Pictures:** 4 a second for 2 players, 3 a second for 3-4 (raids send 5-8), with gliding between them. Small:
  whole numbers, only things within a screen of some player. Target about 1 KB a picture; measured in step 6.
- **Guests send only:** their controls when they change (at most 6 a second), "tap the action button", a move, the
  door vote, and per flashcard only "right/wrong and fast" (never the word, as raids).
- **New, to save messages:** guests send to the host on their own small channel (`adv-<id>-<guest>`), not to everyone,
  so each control counts once instead of three times (section 5).
- **Everything that arrives is checked** (as partylive does): sender is a member, the player it moves is theirs,
  numbers in range, a card answer no faster than one a second, a team checked as a friend's team.

## 3. The lobby and joining
- **Open:** "Play together" (behind `adv_coop`) on the Battle sheet's Adventure block, next to New run. Picks the
  difficulty level, as New run does. Opens a gathering on the server (`adv_open`).
- **Invite:** friends and guild-mates who are online and not blocked by anyone in it see "Chris's Adventure: join"
  (on the Battle sheet, and a small line on Home, as raid invites). Up to 4 players. Gathering lasts 3 minutes.
- **Start:** the opener presses Start with 2 or more in; at 4 it starts by itself.
- **No joining mid-run** (as Risk of Rain 2). A player who drops can come back to the same run while it lasts.
- **Leaving:** the X asks "Leave the run?" as now; the others carry on. The run ends when everyone has left or fallen.

## 4. What each player sees and earns
| Thing | In co-op |
|---|---|
| Team | Your own 3 creatures; the others' creatures are on the map with their username over them |
| Flashcards | Your own due cards, on your own phone, under your own shield (only your creatures are shielded) |
| Chests | Whoever taps first opens it; the others see "Sam is opening it". The item is the opener's. Price as solo (letters + 10 cards) |
| Loose letters | **My pick:** every beaten foe gives its letters to every player (no racing for pickups; Risk of Rain 2 shares gold). Each spends their own |
| Items | Each player's own, for this run only. Item book: your own finds |
| Waystone | Each player answers their own 10 cards. **My pick:** the guardian wakes when everyone still standing is done, or 2 minutes after the first finishes |
| Guardian | Health grows with players (tuned by simulation, so a 4-player fight still lasts about a minute); it drops one item for each player |
| Difficulty | Foes x(1 + 0.3 for each extra player), as the plan's 7.2 and Risk of Rain 2; tuned by simulation |
| Doors | Everyone votes; ties and silence after 20 s go to the host |
| "Switch your words?" | Each player's own |
| Falling | A player whose 3 creatures faint watches the others until the next Waystone, then comes back at a quarter health |
| End | Each phone settles its own player: coins (same daily cap, no extra for co-op), the Item book, mode "adventure" (no rating) |
| Saving | A co-op run is not saved at Waystones for later; if everyone leaves, it's over (a solo run still saves) |

The reward rules hold: **no money** (nothing sold), **no battle strength from outside** (items stay in the run;
teams arriving are checked as friends' teams; nothing reaches ranked, raids or gyms), **no pay for tapping** (cards
under 1 s don't count; card answers pay what they always pay, on the answering player's own phone).

## 5. Phone and data limits
- **The host phone works hardest:** it runs up to 4 teams and the foes. Today's solo engine already runs 8 foes on a
  phone; 4 teams add about 9 creatures. Measured in step 6 on a mid-range phone; if it's heavy, foes far from
  everyone think less often.
- **A locked phone or a switched tab stops the host:** the next player takes over after 10 seconds (as raids).
- **Data on a phone:** at about 1 KB a picture, 3-4 a second, a guest downloads roughly 10 MB in a 45-minute run.
- **Supabase's free Realtime allowance** (about 2 million messages a month, about 100 a second across the whole app,
  every delivery counted; HANDOFF): this is the real limit. Rough estimate before measuring:
  - a 45-minute run for **4 players**: about 50,000 messages (3 pictures a second to 3 guests, plus their controls and
    "still here"), so **about 40 such runs a month** on the free plan;
  - for **2 players**: about 19,000, so **about 100 a month**;
  - shared with raids and ranked battles, which use the same allowance.
  So co-op can be built and tested on the free plan, but before it's released to everyone the owner decides: a paid
  Supabase plan, or a daily cap on co-op runs, or fewer pictures (choppier). A decision picture comes with step 6's
  real numbers.

## 6. The SQL: `supabase/v32-adventure-coop.sql` (number 32 is kept for this; Chris runs it)
Modelled on v23 (raids), after v8-safety.sql (uses `private.are_connected`, `private.blocked_between`,
`private.note_use`). Row-level security on, no read or write rule: everything through functions. Self-test file
`supabase/test_rls_adv_coop.sql`.
- `public.adv_parties`: opener, level, seed, state (open / started / over), created, started, outcome, areas cleared.
- `public.adv_members`: party, user, joined, last seen, what they reported.
- `adv_open(level)` (20 a day), `adv_invites()`, `adv_join(party)`, `adv_poll(party)`, `adv_start(party)`,
  `adv_leave(party)`, `adv_report(party, said, areas)`.
- Who: only connected to the opener (friend or guild-mate), nobody in it blocked either way, at most 4, signed in
  (so 16+). Members see usernames, who is host, the seed; nobody else sees anything.
- Tidy: a gathering nobody started closes after 3 minutes; a started run is settled after 2 hours at most; rows
  forgotten after 30 days.
- No "wins" table: the server keeps nothing about how anyone did, beyond the party's own row.
- When built: a new row in CLAUDE.md's access-control table ("Adventure co-op"), as raids have.

## 7. The steps (each can be checked on its own; all behind `adv_coop`)
| # | Step | Size | Who |
|---|---|---|---|
| 1 | **Several players in one area, on one phone:** the engine keeps players in a list instead of one "me" (today about 95 places in advbattle.js assume one). One player plays exactly as now: every test and the run sim give the same numbers | large | engine |
| 2 | **Co-op rules in the engine + the sim:** chests to the opener, shared letters, the Waystone wait, falling and coming back, door votes, difficulty and guardian health for 2-4 players. The run sim plays 2-4 bot players; tuned so a co-op run paces like solo | medium | engine (+ foes team for guardian numbers) |
| 3 | **Pictures:** `snapshot` / `applySnapshot` for an area (only what's near players), the guest's view drawing them; partylive plugged in; tests with a stand-in channel | large | engine |
| 4 | **The lobby:** `v32-adventure-coop.sql` + its self-test, an `advsync.js` like raidsync.js, tests. Chris runs the SQL | medium | engine (+ main chat for the SQL run) |
| 5 | **Screens:** Play together, the invite, the waiting room, usernames over creatures, "Sam is opening it", the door vote, watching while fallen, the end card | medium | engine (+ areas team for the door screen, asset chat for any new icons) |
| 6 | **Checks:** 2 and 4 headless Edges on a stand-in channel; then real phones (needs v32 run and 2-4 signed-in accounts: the owner); count real messages and data; decision picture on the Supabase allowance | medium | engine + owner |
| 7 | **Release on the owner's say-so:** access-table row, HANDOFF, CHANGELOG, whatis-special, `adv_coop` released | small | engine + main chat |

Order: 1 → 2 → 3 → 4 → 5 → 6 → 7. Steps 1 and 2 change nothing players see (one player stays exactly as now) and can
land on main as they're done; 3 onwards show only with `adv_coop` on.

## 8. Choices I made (the owner can change them)
- Loose letters shared by everyone (not picked up by one).
- The Waystone wakes when everyone standing is done, or 2 minutes after the first finishes.
- Door votes, host decides ties after 20 s.
- No joining once the run has started; a co-op run isn't saved for later.
- Pictures 3-4 a second, guests' controls on their own channel to the host.
