# Cave mouths (canyon b4)

Hand-typed pixel plans for the canyon's cave mouths, drawn into Aseprite from these plans
(`game/art-src/adventure/things/cave_mouth*.aseprite`). The exports in `web/game-art/adventure/things/`
match the plans pixel for pixel.

| Sheet | Size | What it is |
|---|---|---|
| `cave_mouth.png` | 96x32, three 32x32 looks | 0 `plain`: a tall natural arch. 1 `door`: a cut doorway with a lintel, jambs and a sill. 2 `low`: a wide low crawl hole with a dry stain fan |
| `cave_mouth_fog.png` | 128x32, four 32x32 frames | purple fog (the door_fog colours) that drifts across a mouth while its guardian is up |
| `cave_mouth_cue.png` | 64x16, four 16x16 frames | motes rising into the dark and a small blue glint: "you can go in here" |

## Placing them

- A mouth is an overlay on the **tall face** (`cliffs/canyon_tall_face.png`): it covers two face columns
  (32 px) and its bottom row sits on the face's bottom row. Clear pixels let the face show through.
- The trodden earth fan at the bottom replaces the face's foot outline under the opening, so the floor
  runs straight in. Draw the mouth after the face and before the south shadow.
- The fog goes on top of the mouth at the same place while the cave's guardian is alive; frames 1-4 loop
  (about 160 ms each), then fade it out when the guardian falls.
- The cue is drawn centred on the threshold: x = mouth x + 8, y = mouth y + 16 (the dark floor just inside).
  Frames 1-4 loop (about 140 ms each); frame 2 is the bright glint.

## Files

- `mouths.txt`, `fog.txt`, `cue.txt`: the plans (`K letter #hex` keys, then `PIECE name x y` and rows).
- `build.py OUTDIR`: turns the plans into the three PNGs and checks row counts and widths. Transport only.
- `preview.py SHEETDIR OUT.png`: a 12x8-tile test scene on red earth with all three looks, their cues, and
  the four fog frames (run from the `podcast-studio` folder).

Colours: Resurrect 64 only, outline `#2e222f`, light from the top left.
