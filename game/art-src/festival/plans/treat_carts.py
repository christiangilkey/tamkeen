"""The festival's treat cart for every season (the owner, 2026-11-28: the first cart "doesn't follow the art style";
redrawn by hand to game/ART-STYLE.md as game/art-src/style-test/treat_cart.txt, the winter one). The other seasons are
the same cart with its canopy in the season's colours, the season's treats on its counter and a little picture of them
on its sign, each hand-designed here, pixel by pixel, in the guide's ramps (one #120c18 outline round the outside only,
lit from the top left).
Writes treats_winter.txt (the cart as drawn), treats_spring.txt (candy floss and a crate of strawberries),
treats_summer.txt (ice lollies in a cool box) and treats_autumn.txt (candy apples on a tray), 32 x 30 each.
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE = HERE.parents[1] / "style-test" / "treat_cart.txt"


def load(path):
    pal, rows = {}, []
    for line in path.read_text("utf-8").split("\n"):
        if not line or line.startswith("#") or line.startswith("SIZE"):
            continue
        if len(line) > 2 and line[1] == "=" and line[2] == "#":
            pal[line[0]] = line[2:]
        else:
            rows.append(list(line))
    return pal, rows


def write(name, pal, rows, note):
    used = {ch for r in rows for ch in r if ch != "."}
    lines = [f"# {name}: {note} (planned by hand: game/art-src/festival/plans/treat_carts.py)", "SIZE 32 30"]
    lines += [f"{k}={v}" for k, v in pal.items() if k in used]
    lines += ["".join(r) for r in rows]
    (HERE / f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))


# the canopy's stripes (the base's a-f, darkest first), in each season's ramp
CANOPY = {
    "spring": ["#4a1030", "#7a2458", "#a8386e", "#c4507a", "#e07098", "#f08cac"],  # blossom pink
    "summer": ["#142250", "#1e3474", "#2a4c98", "#3a68b8", "#5488d4", "#7eaae8"],  # BLUE (village_props.py)
    "autumn": ["#602814", "#86381a", "#ac5020", "#cc6e2a", "#e6923a", "#f4b85a"],  # AUTUMN (props_more.py)
}
GOODS_AT = (8, 6)  # the treats stand between the posts, on the counter: columns 8-23, rows 6-13
GOODS = {
    # spring: two clouds of candy floss on paper cones (pink, lit at the top left), a crate of strawberries
    "spring": ([
        ".OOOO...........",
        "OPPQPOOOOO......",
        "OPQQROPPPQO.....",
        "OQQRROPQRQO.OOO.",
        ".OTTOOQRRTOOAGAO",
        ".OKJO.OTTO.OAYCO",
        "..OIO.OKJO.O765O",
        "...O...OIO.O543O",
    ], {"P": "#fcd0dc", "Q": "#f08cac", "R": "#c4507a", "T": "#7a2458",            # the candy floss
        "K": "#fffaf2", "J": "#dcd4cc", "I": "#bcb2b2",                            # CANVAS: its paper cones
        "A": "#f0604a", "B": "#d0342e", "C": "#a01e24", "G": "#46a044", "Y": "#fce47c"}),  # APPLE: strawberries
    # summer: three ice lollies, red, orange and green, standing in a teal cool box
    "summer": ([
        "..OO...OO...OO..",
        ".OABO.OEFO.OGHO.",
        ".OABO.OEFO.OGHO.",
        ".OBCO.OFXO.OHIO.",
        "..8....8....8...",
        ".OLLLLLLLLLLLLO.",
        ".OMLMMMNMMMMNNO.",
        ".ONMNNNVNNNVVVO.",
    ], {"A": "#f0604a", "B": "#d0342e", "C": "#a01e24",                            # APPLE
        "E": "#ffaa3c", "F": "#ea8020", "X": "#c25812",                            # ORANGE
        "G": "#68bc54", "H": "#328238", "I": "#24662e",                            # GREEN
        "L": "#62c6bc", "M": "#3ea6a2", "N": "#2a868a", "V": "#1e6870"}),          # TEAL: the cool box
    # autumn: three candy apples on sticks, glossy red (a gleam at the top left), on a wooden tray
    "autumn": ([
        "...8....8....8..",
        "...7....7....7..",
        "..OOO..OOO..OOO.",
        ".OKABOOKABOOWABO",
        ".OABCOOABBOOABCO",
        ".OBCDOOBCDOOBCDO",
        "..OOO..OOO..OOO.",
        "O54454554454545O",
    ], {"A": "#f0604a", "B": "#d0342e", "C": "#a01e24", "D": "#6a1420",            # APPLE
        "K": "#fffaf2", "W": "#ffa088"}),                                          # their gleam
}
SIGN = {  # the little picture on the sign (columns 14-17, rows 20-21), in the treats' colours
    "spring": ["AGBj", "kBCj"],
    "summer": ["kEFj", "kX8j"],
    "autumn": ["kABj", "kCDj"],
}


def season_cart(season):
    pal, rows = load(BASE)
    pal = dict(pal)
    for ch, hexcol in zip("abcdef", CANOPY[season]):
        pal[ch] = hexcol
    art, extra = GOODS[season]
    pal.update(extra)
    x0, y0 = GOODS_AT
    for y in range(y0, y0 + 8):          # the winter treats (mugs, chestnuts, their steam, the brazier) come off
        for x in range(x0, x0 + 16):
            rows[y][x] = "."
    for j, row in enumerate(art):
        assert len(row) == 16, (season, j, len(row))
        for i, ch in enumerate(row):
            if ch != ".":
                rows[y0 + j][x0 + i] = ch
    for j, row in enumerate(SIGN[season]):
        for i, ch in enumerate(row):
            rows[20 + j][14 + i] = ch
    return pal, rows


if __name__ == "__main__":
    pal, rows = load(BASE)
    write("treats_winter", pal, rows, "the cart redrawn to the art guide (game/art-src/style-test/treat_cart.txt)")
    for s, note in (("spring", "candy floss and strawberries"), ("summer", "ice lollies"), ("autumn", "candy apples")):
        write(f"treats_{s}", *season_cart(s), note)
    print("ok")
