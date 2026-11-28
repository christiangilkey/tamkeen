The streak flame (web/js/review/fire.js), planned by hand on 2026-11-28: one grid per frame, one letter per pixel
('.' = empty), 12 x 12, six stages of 4 frames (streak_<stage>_f<frame>.txt). Each grid was drawn into
../streak_<stage>.aseprite with the Aseprite MCP's draw_pixels (frame 1 whole, each later frame only the pixels that
change), then exported side by side to web/game-art/ui/streak/streak_<stage>.png and checked against these grids.

Palette: O outline (dark red-brown, not black), R red, o orange, y amber, Y yellow, W cream; stage 6 (white-gold)
adds H white-hot and g burnt gold, which takes the place of red. Lit from the left: the lighter tones sit on the left of each tongue.
Stages start at 1, 3, 7, 14, 21 and 30 days. Frame times: 170, 150, 130, 120, 100 and 85 ms.

The owner (2026-11-28): the first 30+ stage had a blue core; it was redrawn as the white-gold core, picked from four
directions (white-gold, crown of flame, rising embers, white-gold with embers).
