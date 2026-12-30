"""Packs a Muffle drawn anew (one PNG a view, 40 x 40 frames) into the two files the game reads (web/js/game/mufflewalk.js WALKS):
  web/game-art/muffle/new/<id>.png       its strip, in the old one's order (muffles.js POSE): the new front, side and back, their
                                         two walking pictures out of the new walks, and today's small acts until new ones are drawn
  web/game-art/muffle/new/<id>_walk.png  four rows: the walk to the side, towards you and away, then the breath
Nothing is redrawn or recoloured. Then put the id in WALKS.   python tools/pack_muffle.py <folder with the pictures> <id> [<id> ...]"""
import sys
from pathlib import Path
from PIL import Image

S = 40
ART = Path(__file__).resolve().parent.parent / "web/game-art/muffle"


def pack(src: Path, who: str) -> None:
    pic = lambda name: Image.open(src / f"{who}_{name}.png").convert("RGBA")
    cell = lambda im, i: im.crop((i * S, 0, i * S + S, S))
    walks = {v: pic(f"walk_{v}") for v in ("side", "front", "back")}
    n = walks["side"].width // S
    sheet = Image.new("RGBA", (max(n, 4) * S, 4 * S))
    for row, im in enumerate([walks["side"], walks["front"], walks["back"], pic("breath_front")]):
        assert im.height == S and im.width == (4 if row == 3 else n) * S, (who, row, im.size)
        sheet.paste(im, (0, row * S))
    strip = Image.open(ART / f"{who}.png").convert("RGBA")
    if strip.width >= 9 * S:
        for at, view in ((0, "front"), (3, "side"), (6, "back")):
            for i, im in enumerate([pic(view), cell(walks[view], n // 4), cell(walks[view], n * 3 // 4)]):
                strip.paste(im, ((at + i) * S, 0))
    else:  # (the elder has no walk in its strip)
        strip.paste(pic("front"), (0, 0))
    for im in (sheet, strip):
        assert set(im.getchannel("A").tobytes()) <= {0, 255}, f"{who}: half-transparent pixels"
    (ART / "new").mkdir(exist_ok=True)
    sheet.save(ART / "new" / f"{who}_walk.png", optimize=True)
    strip.save(ART / "new" / f"{who}.png", optimize=True)


for name in sys.argv[2:]:
    pack(Path(sys.argv[1]), name)
    print("packed", name)
