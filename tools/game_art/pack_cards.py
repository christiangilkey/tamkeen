"""The battle cards' pictures in one sheet: web/game-art/cards/sheet.png and its table web/js/game/cardsheet.js.

    python tools/game_art/pack_cards.py <the artist's folder with final-B and hand in it> [--moves <folder>] [--over <folder>]
    python tools/game_art/pack_cards.py <a folder> --swap    only its move_<id>.png go into the sheet, each in its old one's place and size

A move's own picture is <--moves>/<the move's id>.png: it becomes move_<id>, and cardart.js pictureFor takes it before the
picture its kind of move shares. The card over a creature's head is <--over>/card_over_<element>_up, _hover, _burn and _cancel.png
(web/js/game/overcard.js says how they are drawn): over_up_<element> ... over_back_<element>; used for each element whose four are in. ART_PX is how many px on a phone one pixel of the art is, MOVE_PX the same for those.

Only the neutral files are taken: the game colours them itself (web/js/game/cardart.js), so one download serves every element.
Every pixel stays as drawn. Run it again when the artist sends new files.
"""
import argparse
import re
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
WIDE = 512
ART_PX, MOVE_PX = 3, 2
OVER = {"up": "up", "hover": "hover", "burn": "burn", "cancel": "back"}


def few(im: Image.Image) -> Image.Image:
    """The same picture with a table of its colours, a third smaller; as it is where it has more than a table holds."""
    colours = im.getcolors(256)
    if not colours or any(0 < c[3] < 255 for _, c in colours):
        return im
    table = [(0, 0, 0, 0)] + sorted(c for _, c in colours if c[3])
    where = {c: i for i, c in enumerate(table)}
    out = Image.new("P", im.size)
    out.putpalette([v for c in table for v in c[:3]])
    out.putdata([where[c] if c[3] else 0 for c in im.getdata()])
    out.info["transparency"] = 0
    return out


def swap(folder: Path) -> None:
    """New pictures for moves that have one: every other pixel of the sheet and its whole table stay as they are."""
    out = HERE / "web" / "game-art" / "cards" / "sheet.png"
    table = {m[1]: tuple(int(v) for v in m[2].split(",")) for m in re.finditer(r"^  (\w+): \[([\d, ]+)\],$", (HERE / "web" / "js" / "game" / "cardsheet.js").read_text("utf-8"), re.M)}
    sheet = Image.open(out).convert("RGBA")
    for f in sorted(folder.glob("move_*.png")):
        im, at = Image.open(f).convert("RGBA"), table[f.stem]
        assert im.size == at[2:4], f"{f.stem}: {im.size}, its place is {at[2:4]}"
        assert not [n for n, a in table.items() if a[:2] == at[:2] and n != f.stem], f"{f.stem} shares its place with another"
        sheet.paste(im, at[:2])
        print(f.stem, at)
    few(sheet).save(out, optimize=True)


def main(folder: Path, moves: Path, over: Path) -> None:
    parts = {n: Image.open(folder / "final-B" / f"{f}.png").convert("RGBA") for n, f in B.items()}
    parts |= {n: Image.open(folder / "hand" / f"{n}_neutral.png").convert("RGBA") for n in HAND}
    for f in sorted((folder / "hand").glob("*.png")):
        if f.stem.startswith(("picture_", "miniseal_", "waxdot_", "sign_")):
            parts[f.stem] = Image.open(f).convert("RGBA")
    own = {f"move_{f.stem}": Image.open(f).convert("RGBA") for f in sorted(moves.glob("*.png"))}
    parts |= own
    for f in sorted(over.glob("card_over_*_*.png")):
        element, stage = f.stem.split("_")[2:]
        if stage in OVER:
            parts[f"over_{OVER[stage]}_{element}"] = Image.open(f).convert("RGBA")
    at, x, y, row, same = {}, 0, 0, 0, {}
    for name, im in sorted(parts.items(), key=lambda p: (-p[1].height, -p[1].width, p[0])):
        like = (im.size, im.tobytes())
        if like in same: # (two names for one picture)
            at[name] = at[same[like]]
            continue
        same[like] = name
        if x + im.width > WIDE:
            x, y, row = 0, y + row, 0
        at[name] = (x, y, im.width, im.height, *([MOVE_PX] if name in own and MOVE_PX != ART_PX else []))
        x, row = x + im.width, max(row, im.height)
    sheet = Image.new("RGBA", (WIDE, y + row))
    for name, (px, py, *_) in at.items():
        sheet.paste(parts[name], (px, py))
    out = HERE / "web" / "game-art" / "cards" / "sheet.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    few(sheet).save(out, optimize=True)
    lines = ["// Made by tools/game_art/pack_cards.py: where each picture lies in game-art/cards/sheet.png, [x, y, w, h], and a fifth number",
             "// where one of its pixels isn't ART_PX px on a phone.",
             "/** How many px on a phone's screen one pixel of the cards' art is: the one place that says it (cardart.js hands it on). */",
             f"export const ART_PX = {ART_PX};", "export const SHEET = {"]
    lines += [f"  {n}: [{', '.join(map(str, at[n]))}]," for n in sorted(at)]
    (HERE / "web" / "js" / "game" / "cardsheet.js").write_text("\n".join(lines + ["};", ""]), encoding="utf-8", newline="\n")
    print(len(at), "pictures,", sheet.size, out.stat().st_size, "bytes")


if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("folder", type=Path)
    ask.add_argument("--moves", type=Path)
    ask.add_argument("--over", type=Path)
    ask.add_argument("--swap", action="store_true")
    a = ask.parse_args()
    swap(a.folder) if a.swap else main(a.folder, a.moves or a.folder / "moves", a.over or a.folder / "over")
