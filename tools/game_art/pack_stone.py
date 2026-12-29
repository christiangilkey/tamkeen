"""The stone and bronze battle screens' pieces in one sheet: web/game-art/battle/ui/stone.png, the cards' own in
cards.png beside it, and their table web/js/game/stonesheet.js.

    python tools/game_art/pack_stone.py <the artist's folder with the pieces in it>

Every pixel stays as drawn. Run it again when the artist sends new files under the same names (their NOTES.md says what
each is): the table follows by itself, a changed size too. Stops on a colour off the game's palette or a half-clear pixel.
"""
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parents[2]
WIDE = 780  # five stone tiles of 156 beside each other


def palette() -> set:
    rows = (HERE / "game" / "palette-resurrect64.gpl").read_text(encoding="utf-8").splitlines()
    got = {tuple(int(n) for n in r.split()[:3]) for r in rows if r[:1].isdigit() or r[:1] == " "}
    return got | {(0xD4, 0xAC, 0x6A), (0x85, 0x53, 0x41), (0x2A, 0x6A, 0x3C), (0x3A, 0x84, 0x43)}


def pieces(folder: Path, least: int) -> dict:
    parts = {f.stem: Image.open(f).convert("RGBA") for f in sorted(folder.glob("*.png"))}
    if len(parts) < least:
        raise SystemExit(f"only {len(parts)} pieces in {folder}")
    ok = palette()
    for name, im in parts.items():
        for _, (r, g, b, a) in im.getcolors(1 << 16):
            if a not in (0, 255) or (a and (r, g, b) not in ok):
                raise SystemExit(f"{name}: {(r, g, b, a)} isn't one of the game's colours")
    return parts


def pack(parts: dict, wide: int, out: Path) -> dict:
    at, x, y, row = {}, 0, 0, 0
    for name, im in sorted(parts.items(), key=lambda p: (-p[1].height, -p[1].width, p[0])):
        if x + im.width > wide:
            x, y, row = 0, y + row, 0
        at[name] = (x, y, im.width, im.height)
        x, row = x + im.width, max(row, im.height)
    sheet = Image.new("RGBA", (wide, y + row))
    for name, (px, py, _, _) in at.items():
        sheet.paste(parts[name], (px, py))
    out.parent.mkdir(parents=True, exist_ok=True)
    tones = sorted({c if c[3] else (0, 0, 0, 0) for _, c in sheet.getcolors(1 << 16)}, key=lambda c: (c[3], c))  # (the clear one first)
    small = Image.new("P", sheet.size)
    small.putpalette([n for c in tones for n in c[:3]])
    place = {c: i for i, c in enumerate(tones)}
    small.putdata([place[c if c[3] else (0, 0, 0, 0)] for c in sheet.getdata()])
    small.save(out, optimize=True, transparency=0)
    if Image.open(out).convert("RGBA").getpixel((0, 0)) != sheet.getpixel((0, 0)):
        raise SystemExit("the saved sheet isn't the pieces")
    print(len(at), "pieces,", sheet.size, out.stat().st_size, "bytes")
    return at


def main(folder: Path) -> None:
    ui = HERE / "web" / "game-art" / "battle" / "ui"
    stone = pack(pieces(folder, 70), WIDE, ui / "stone.png")
    cards = pieces(folder / "cards", 20)
    # (the hand's card without the two pixels of shadow round it: the page lays things on the card itself)
    cards |= {n: im.crop((2, 2, 52, 71)) for n, im in cards.items() if im.size == (54, 73)}
    fine = pack(cards, 264, ui / "cards.png")
    lines = ["// Made by tools/game_art/pack_stone.py: where each piece lies in game-art/battle/ui/stone.png, [x, y, w, h]; FINE: the cards'", "// pieces of the same pixel size, in game-art/battle/ui/cards.png (cardart.js fineCards)."]
    for title, at in (("STONE", stone), ("FINE", fine)):
        lines += [f"export const {title} = {{"] + [f"  {n}: [{', '.join(map(str, at[n]))}]," for n in sorted(at)] + ["};"]
    (HERE / "web" / "js" / "game" / "stonesheet.js").write_text("\n".join(lines + [""]), encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
