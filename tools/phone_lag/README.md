# The lag recorder (phone test copy only)

Finds out what a real phone was doing when the game stuttered. Nothing in `web/` knows of it, so players never get it.

- `lag.js` runs in the page. It keeps the last three minutes of frame lengths, notices a slow spell by itself (half of a
  whole second in frames over 33 ms) and sends one line when it is over. Also one line at the start, one "so far" after
  30 s and then every three minutes, and one "left" when the page is left: `hitches` (single frames over 150 ms) and the
  longest frames with what went on. Before 2026-12-29 a visit under three minutes without a slow spell left only its start
  line, and single hitches were never told: such a log says nothing about them.
- `lag-server.mjs` writes those lines to `lag-log.jsonl` in the phone test's own folder on the PC (5 MB at most).
- `hook.mjs` lets the open battle tell the recorder what goes on, in the unpacked copy only, before it is built.

No word, name, setting or key is in a line: times, counts, sizes, the game's own part, boss, attack and file names.

## Putting it into a phone test folder

1. Copy `lag.js` and `lag-server.mjs` from here into the folder (beside `serve.mjs`).
2. `make.mjs`: `import { hookLag } from "<this folder>/hook.mjs"`; `hookLag(src);` after the other `swap(...)` lines, and
   `<script src="/lag.js"></script>` just before `<script src="/test.js"></script>` in the page.
3. `serve.mjs`: `import { lagLine } from "./lag-server.mjs"`; add `"/lag.js": "lag.js"` to `PAGES`; and right after
   `const url = ...`: `if (await lagLine(req, res, url, here)) return;`

## Reading a "slow spell" line

`secs`, `frames`, `slow`, `worst` (ms): how long and how bad. `ownWork` (ms): the page's own work in it. Close to `secs`
means our code; far below it means the phone itself (graphics, heat, another app). `usual`, `usualWork`: a frame just before.
`parts`: where our work went (`water.tide 3100 ms x20`; a part inside another counts in both). `states`: what the fight was
doing. `notes`: saves and files loaded around it. `put`, `get`: pictures made and read dot by dot [times, thousand dots].
`heap`, `canvases`: memory in MB before and after. `long`: what the browser itself named.

## The same fight, measured on this PC

`node tools/phone_lag/fight-cost.mjs <phone test copy> <name> cpu=4 words=48 area=shore` plays a boss fight by itself in a
phone-sized browser and prints the longest frame, the slow spells and the forced layouts by their place in the code (it
fails when they take too much of every second), and whether the page is back as it was after leaving. One browser run at a time.
More: `words=2500 lex=1 quick=1 wake=0` for the cards (longest frame as one opens, turns, is marked), `at=pond` or `at=vocab`
for the cards there, `drag=1` for dragged and thrown ones, `hp=55` for a boss's second half, `trace=1` for the browser's record.
