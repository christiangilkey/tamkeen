"""The battle cards' pictures in one sheet: web/game-art/cards/sheet.png and its table web/js/game/cardsheet.js.

    python tools/game_art/pack_cards.py <the artist's folder with final-B and hand in it>

A move's own picture is moves/<the move's id>.png there: it becomes move_<id>, and cardart.js pictureFor takes it before the
picture its kind of move shares. The card over a creature's head is over/over_up, over_hover, over_burn, over_embers and
over_back.png there (web/js/game/overcard.js says how they are drawn); it is used once all five are in. ART_PX is how many px on a phone one pixel of the art is, MOVE_PX the same for those.

Only the neutral files are taken: the game colours them itself (web/js/game/cardart.js), so one download serves every element.
Every pixel stays as drawn. Run it again when the artist sends new files.
"""
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parents[2]
KINDS = ["near", "far", "round", "charge"]
BACKS = ["waves", "flames", "leaves", "crystals", "fog"]
B = {n: f"{n}_neutral" for n in ["frame_front", "frame_front_tear_t", "frame_front_tear_r", "frame_front_tear_b", "frame_front_tear_l", "name_band",
                                 "small_front", "small_back", "small_flip", "small_burn", "foe_back"]
     + [f"small_back_{b}" for b in BACKS] + [f"foe_{p}{k}" for k in KINDS for p in ("", "flip_", "burn_")]}
B |= {n: f"{n}_neutral2" for n in ["joined_half_left", "joined_half_right", "joined_ghost_left", "joined_ghost_right", "joined_join", "joined_burn"]}
B |= {n: n for n in ["button_show", "button_no", "button_yes"] + [f"seal_{e}" for e in ("ember", "tide", "grove", "spark", "stone", "dusk")]}
HAND = [f"card_blank_{s}" for s in ("ready", "lifted", "pressed", "charging50", "resting")] + [f"card_back_{b}" for b in BACKS]
WIDE = 256
ART_PX, MOVE_PX = 3, 2


def main(folder: Path) -> None:
    parts = {n: Image.open(folder / "final-B" / f"{f}.png").convert("RGBA") for n, f in B.items()}
    parts |= {n: Image.open(folder / "hand" / f"{n}_neutral.png").convert("RGBA") for n in HAND}
    for f in sorted((folder / "hand").glob("*.png")):
        if f.stem.startswith(("picture_", "miniseal_", "waxdot_", "sign_")):
            parts[f.stem] = Image.open(f).convert("RGBA")
    own = {f"move_{f.stem}": Image.open(f).convert("RGBA") for f in sorted((folder / "moves").glob("*.png"))}
    parts |= own
    parts |= {f.stem: Image.open(f).convert("RGBA") for f in sorted((folder / "over").glob("over_*.png"))}
    at, x, y, row = {}, 0, 0, 0
    for name, im in sorted(parts.items(), key=lambda p: (-p[1].height, -p[1].width, p[0])):
        if x + im.width > WIDE:
            x, y, row = 0, y + row, 0
        at[name] = (x, y, im.width, im.height, *([MOVE_PX] if name in own and MOVE_PX != ART_PX else []))
        x, row = x + im.width, max(row, im.height)
    sheet = Image.new("RGBA", (WIDE, y + row))
    for name, (px, py, *_) in at.items():
        sheet.paste(parts[name], (px, py))
    out = HERE / "web" / "game-art" / "cards" / "sheet.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out, optimize=True)
    lines = ["// Made by tools/game_art/pack_cards.py: where each picture lies in game-art/cards/sheet.png, [x, y, w, h], and a fifth number",
             "// where one of its pixels isn't ART_PX px on a phone.",
             "/** How many px on a phone's screen one pixel of the cards' art is: the one place that says it (cardart.js hands it on). */",
             f"export const ART_PX = {ART_PX};", "export const SHEET = {"]
    lines += [f"  {n}: [{', '.join(map(str, at[n]))}]," for n in sorted(at)]
    (HERE / "web" / "js" / "game" / "cardsheet.js").write_text("\n".join(lines + ["};", ""]), encoding="utf-8", newline="\n")
    print(len(at), "pictures,", sheet.size, out.stat().st_size, "bytes")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
