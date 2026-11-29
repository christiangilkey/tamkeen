"""The Wellspring Glyph's chapter rewards: the hand-designed pixel plans (2026-11-28; the owner's picks: Songs Return,
the Story Circle, the North Road and the Glyph Awakens). Every pixel is placed on purpose at the coordinates written
here, in the village props' own ramps (trail_redraw.py's: the dark violet outline, the light from the top left, the soft
see-through shadow at the foot); nothing is random. The plans are then drawn by hand through the Aseprite MCP
(draw_pixels, draw_rectangle, fill_area), and each export must match its plan exactly (grid.py diff).

Writes, beside this file:
- songbird.txt (32 x 8): a little songbird, 4 frames of 8 x 8: sitting, singing (its beak open), flying (wings up, down);
- notes.txt (12 x 7): two music notes, 6 x 7 each (a quaver, two joined);
- campfire.txt (64 x 16): the Story Circle's fire, 4 frames of 16 x 16: out (ash on its logs), then 3 of flames;
- log.txt (16 x 8): a log seat;
- elder.txt (120 x 40): the village elder, a Muffle (muffles.py's body: 40 x 40 frames) in a grey hood with a white
  beard, bushy brows and a staff with a glyph stone on top: 0 standing, 1-2 telling a story (his mitten up, then out);
- steps.txt (32 x 32): the old stone steps cut into the trail's hill between the ruined pillars;
- telescope.txt (16 x 24): the Overlook's brass telescope on its wooden stand;
- hut.txt (48 x 48): the elder's hut on the Overlook: round stone walls under a turf roof, a round door, a lit window;
- ring.txt (96 x 24): the glyph's ring risen from the stone, 4 frames of 24 x 24 turning (its four marks move round).
"""
from pathlib import Path

HERE = Path(__file__).parent

# the village's outline, rock and stone ramps, greens (trail_redraw.py), and the glyph's cyan
BASE = {
    "K": "#120c18",
    "a": "#241c2c", "b": "#342a3c", "c": "#463a4e", "d": "#5a4c60", "e": "#706070", "f": "#8a7a86", "g": "#a8989e", "h": "#c8b8b4",
    "1": "#2c2630", "2": "#403840", "3": "#564c54", "4": "#6e6268", "5": "#887a7e", "6": "#a29496", "7": "#bcaeac", "8": "#d6c8c0",
    "n": "#24442a", "m": "#33602e", "M": "#4a7c34", "N": "#6a9a40", "P": "#7db756",
    "r": "#3e2820", "R": "#6e4a30",
    "G": "#4f6f99", "C": "#86fcff", "W": "#e8ffff",
    "s": "#140a266e",
}


class Grid:
    def __init__(self, w, h, pal):
        self.w, self.h, self.pal = w, h, pal
        self.g = [["."] * w for _ in range(h)]

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = ch

    def run(self, y, x0, s):
        """A run of letters along row y from x0 ('.' leaves a pixel as it is, '_' clears it)."""
        for i, ch in enumerate(s):
            if ch == "_":
                self.put(x0 + i, y, ".")
            elif ch != ".":
                self.put(x0 + i, y, ch)

    def rows(self, x0, y0, lines):
        for k, line in enumerate(lines):
            self.run(y0 + k, x0, line)

    def pts(self, ch, pts):
        for (x, y) in pts:
            self.put(x, y, ch)

    def rect(self, x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, ch)

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.w and 0 <= y < self.h else "."

    def blit(self, other, dx):
        for y in range(other.h):
            for x in range(other.w):
                if other.g[y][x] != ".":
                    self.put(dx + x, y, other.g[y][x])

    def write(self, name):
        rows = ["".join(r) for r in self.g]
        used = {ch for r in rows for ch in r if ch != "."}
        out = [f"# {name} (planned by hand: game/art-src/glyph/plans/rewards_art.py)", f"SIZE {self.w} {self.h}"]
        out += [f"{k}={v}" for k, v in self.pal.items() if k in used]
        out += rows
        (HERE / f"{name}.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))


# ---------------------------------------------------------------- the songbird (4 frames of 8 x 8)
BIRD = {**BASE, "D": "#5a3a26", "B": "#8a5c3a", "L": "#b88a5c", "E": "#e0683e", "I": "#f6a272", "J": "#f0c040"}


def songbird():
    s = Grid(32, 8, BIRD)
    sit = [  # facing right: its tail low on the left, its red breast, the beak at the right
        "........",
        "....KKK.",
        "...KLBBK",
        "...KBKBJ",
        "KK.KIEEK",
        "KDKBIEEK",
        ".KDBBEK.",
        "..KKJKJ.",
    ]
    sing = [x for x in sit]
    sing[2] = "...KLBBJ"  # (its beak open: the upper half lifted)
    sing[3] = "...KBKB."
    up = [  # flying: the wings raised over its back
        "........",
        ".K....K.",
        "KLK..KLK",
        "KBLKKLBK",
        ".KBBBKBJ",
        "KDDIEEK.",
        ".KKKKK..",
        "........",
    ]
    down = [  # flying: the wings pressed down below it
        "........",
        "........",
        "..KKKK..",
        ".KBBBKBJ",
        "KDDIEEK.",
        ".KLKKLK.",
        "KLK..KLK",
        ".K....K.",
    ]
    for k, f in enumerate((sit, sing, up, down)):
        s.rows(k * 8, 0, f)
    s.write("songbird")


# ---------------------------------------------------------------- the music notes (2 of 6 x 7)
NOTE = {**BASE, "Y": "#ffe9a0", "O": "#c89a40"}


def notes():
    n = Grid(12, 7, NOTE)
    n.rows(0, 0, [
        "..Y...",
        "..YY..",
        "..Y.Y.",
        "..Y..O",
        "YYY...",
        "YYO...",
        ".O....",
    ])
    n.rows(6, 0, [
        ".YYYYY",
        ".Y...Y",
        ".Y...Y",
        ".Y...Y",
        "YY..YY",
        "YO.YYO",
        "...O..",
    ])
    n.write("notes")


# ---------------------------------------------------------------- the campfire (4 frames of 16 x 16)
FIRE = {**BASE, "T": "#fff8d0", "Y": "#ffd860", "O": "#f08a2c", "X": "#c43c1c", "Q": "#7a2414"}


def campfire():
    c = Grid(64, 16, FIRE)
    logs = [  # the crossed logs and the ring of stones round them (rows 10-15), the same in every frame
        "................",
        ".....KKKKKK.....",
        "...KKRRRRRRKK...",
        ".KKgKRrRRrRKgKK.",
        "KhgfKKKKKKKKfgeK",
        ".KKKfeKKKKedKKK.",
    ]
    out = [  # out: grey ash heaped on the logs, a wisp of smoke above
        "................", "................", "................", "................", "......g.........",
        ".......g........", "......g.........", ".......f........", "................", "......fgf.......",
    ]
    flames = [
        [  # 1: the tall flame leaning left
            "................", "......T.........", ".....YT.........", ".....YY....Y....", "....OYYT...O....",
            "....OYTYO..O....", "...XOYTTYO.O....", "...XOYTTYOX.....", "...QXOYYOXQ.....", "....QXOOXQ......",
        ],
        [  # 2: upright
            "................", ".......T........", ".......Y........", "...Y..YTY.......", "...O.OYTYO......",
            "....XOYTTYO.....", "...XOYTTTYOX....", "...XOYTTTYOX....", "...QXOYYYOXQ....", "....QXOOOXQ.....",
        ],
        [  # 3: leaning right, a spark off to the left
            "..Y.............", ".........T......", "........TY......", "....Y...YY......", "....O..TYYO.....",
            "....O.OYTYO.....", "....OYYTTYOX....", "...XOYTTYOXQ....", "...QXOYYOXQ.....", "....QXOOXQ......",
        ],
    ]
    for k, top in enumerate([out] + flames):
        c.rows(k * 16, 0, top)
        c.rows(k * 16, 10, logs)
        if k == 0:
            c.rows(k * 16, 9, ["......fgf......."])
    c.write("campfire")


# ---------------------------------------------------------------- a log seat (16 x 8)
def log():
    g = Grid(16, 8, BASE)
    g.rows(0, 0, [
        "................",
        ".KKKKKKKKKKKKK..",
        "KR8RRRRRRRRRRRK.",
        "K8r8RRRRRRRRRRRK",
        "K8r8rRRrRRRRrRRK",
        "KR8RrrrrrrrrrrrK",
        ".KKKKKKKKKKKKKK.",
        "..ssssssssssss..",
    ])
    g.pts("M", [(6, 2), (7, 2)])
    g.pts("N", [(7, 1 + 1)])
    g.write("log")


# ---------------------------------------------------------------- the elder (3 frames of 40 x 40)
ELDER = {
    "A": "#221a34",  # the Muffles' outline (muffles.py)
    "U": "#4e4c66", "V": "#6e6c8a", "Q": "#9896b4", "Z": "#c4c2da", "Y": "#e4e2f0",  # his grey hood, dark to light
    "H": "#0e0c26",  # the dark inside the hood
    "G": "#ffe680", "I": "#fff8c8", "J": "#8a86c8",  # the eyes' glow (muffles.py), a faint mark
    "L": "#f4f0ff", "O": "#d8dcf0", "E": "#a8acc8",  # the beard and brows, white to shade; the mittens
    "S": "#6a4c62", "R": "#4a3448",  # the feet (muffles.py)
    "w": "#9a6a40", "r": "#5a3a24",  # the staff's wood
    "C": "#86fcff", "W": "#e8ffff", "B": "#4f6f99",  # the glyph stone on the staff
    "M": "#ff8ab0",  # the cheeks
}


def elder_frame(tell):
    """One frame: the Muffle's body (muffles.py's shape: the hood curling back to a bell, the dark face with two glowing
    eyes, mittens, little feet), drawn here as the elder."""
    e = Grid(40, 40, ELDER)
    e.rows(0, 0, [
        ".........................AA.............",
        ".......................AAQQAAA..........",
        ".................AAAAAAQQQQQQQA.........",
        "..............AAAQQQQQQQQQQQQVVA........",
        "..........AAAAYZZZZQQQQQQQQAAVVA........",
        ".........AYYYZZZZZQQQQQQQQA.AVVA........",
        ".........AYYZZZZZZZQQQQQQQQAAVVA........",
        ".........AYZZZZZZZZQQQQQQQQQAAVVA.......",
        ".........AZZZZZZZZZQQQQQQQQQAAVGGA......",
        ".........AZZZZZZZZHHHHQQQQQQQQAGIGGA....",
        ".........AQZZZZZHHHHHHHHQQQQQQAGGGGA....",
        ".........AQZZZHHHHHHHHJHHHQQQQAAGGGA....",
        ".........AQQQZHHJHHHHHHHHHQQQQA.AAA.....",
        ".........AQQQHHLLLHHHLLLHHVVVA..........",
        ".........AQQQHHHGIGHHHGIGHVVVA..........",
        ".........AQQQHHHGGGHHHGGGHHVVVA.........",
        ".........AQQQHHHHHHHHHHHHHHVVVA.........",
        "..........AQQQHMMHHHHHHHMMHVVA..........",
        "..........AQQQHHLLLLLLLLHHVVA...........",
        "...........AQQHLLLLLLLLLLHVA............",
        "............AQELLLLLLLLLLEVA............",
        ".............AELLLLLLLLLLEA.............",
        ".............AZELLLLLLLLEQA.............",
        "............AZZELLLLLLLEQQVA............",
        "...........AAZQEOLLLLLOEQQVA............",
        "..........AYYYQQELLLLEQQVVYYA...........",
        ".........AYYYYYQQELLEQQQVYYYYA..........",
        ".........AYYYYYQQQELEQQQVYYYYA..........",
        ".........AYYYOYQQQQEQQQQVYYYOA..........",
        "..........AYYYZQQQQVQQQQVYYYA...........",
        "..........AZZZZQQQQVQQQQQVVVA...........",
        ".........AZZAZZAQQUQQAQQUQVAVVA.........",
        "..........AA.AAASRRAAASRRAA.AA..........",
        "...............ASRRA.ASRRA..............",
        "..............ARRRRA.ARRRRA.............",
        ".............ARRRRRRARRRRRRA............",
        "..............ARRRRA.ARRRRA.............",
        "...............AAAA...AAAA..............",
        "........................................",
        "........................................",
    ])
    # the staff, in his left mitten (on our left: his hood's tip and bell curl off to the right), its glyph stone at
    # the top; lifted 2 px as he tells a story (frame 1)
    lift = 2 if tell == 1 else 0
    top = 8 - lift
    for y in range(top + 4, 37 - lift):
        e.put(7, y, "w")
        e.put(8, y, "r")
    e.rows(6, top, [".AA.", "ACWA" if tell != 1 else "AWWA", "ACCA", ".AB.", "AwrA"])
    e.rows(7, 26 - lift, ["YY", "YO"])  # (his mitten wrapped round it)
    e.rows(6, 26 - lift, ["A"])
    e.rows(6, 27 - lift, ["A"])
    if tell == 1:  # his right mitten raised, as he tells it; its place at his side is his robe
        e.rows(24, 25, ["VVVVA", "QQVVA", "QQVVA", "QQVVA", "QVVA"])
        e.rows(26, 21, ["AAAA", "AYYYYA", "AYYYOA", ".AAAA"])
        e.put(25, 21, ".")
    return e


def elder():
    s = Grid(120, 40, ELDER)
    for k in range(3):
        s.blit(elder_frame(k), k * 40)
    s.write("elder")


# ---------------------------------------------------------------- the steps up the hill (32 x 32)
def steps():
    g = Grid(32, 32, BASE)
    # the cutting in the hill's rock: its two cheeks (dark rock, lit at the top), the steps between them, each a pale
    # tread (its front edge lit), a dark riser under it, climbing away (narrower and darker toward the top)
    for y in range(0, 32):
        inset = max(0, (14 - y) // 4)  # (the cutting narrows as it climbs away)
        x0, x1 = 3 + inset, 28 - inset
        g.put(x0 - 3, y, "K")
        g.run(y, x0 - 2, "dc")
        g.run(y, x1 + 1, "bK")
        g.put(x1 + 3, y, "K")
        g.put(x0, y, "K")
        g.put(x1, y, "K")
    # treads (pale) and risers (dark), from the top (far) to the bottom (near)
    rows = [(0, "4", "3"), (3, "5", "3"), (6, "5", "2"), (9, "6", "3"), (13, "6", "2"), (17, "7", "3"), (21, "7", "2"), (26, "8", "3")]
    for i, (y, tread, riser) in enumerate(rows):
        nxt = rows[i + 1][0] if i + 1 < len(rows) else 31
        inset = max(0, (14 - y) // 4)
        x0, x1 = 4 + inset, 27 - inset
        depth = nxt - y
        for yy in range(y, y + max(1, depth - 1)):
            g.run(yy, x0, tread * (x1 - x0 + 1))
        g.run(y, x0, "8" * (x1 - x0 + 1))  # (the lit front edge of each tread)
        g.run(y + max(1, depth - 1), x0, riser * (x1 - x0 + 1))
    # wear on the treads: hollows in the middle where feet went, chips at the edges
    for (y, x) in ((19, 15), (19, 16), (23, 14), (23, 15), (23, 16), (28, 13), (28, 14), (28, 17), (28, 18), (15, 15)):
        g.put(x, y, "5")
    g.pts("3", [(6, 22), (25, 18), (7, 10), (24, 27)])
    # moss and grass creeping over the cheeks and the step ends
    g.pts("M", [(1, 4), (2, 5), (1, 12), (2, 20), (1, 27), (29, 8), (30, 15), (29, 24), (5, 30), (26, 29)])
    g.pts("N", [(2, 4), (1, 13), (2, 21), (30, 9), (29, 16), (6, 30), (25, 29)])
    g.pts("m", [(1, 5), (2, 13), (1, 21), (30, 24), (4, 31), (27, 30)])
    g.pts("P", [(2, 3), (30, 8)])
    # the bottom edge: the last tread's foot meets the grass (a dark line, then the see-through shadow)
    g.run(31, 3, "K" + "s" * 24 + "K")
    g.write("steps")


# ---------------------------------------------------------------- the telescope (16 x 24)
SCOPE = {**BASE, "Y": "#f8d880", "O": "#d0a040", "X": "#8a6020", "T": "#5a3c14", "B": "#9cd8f0"}


def telescope():
    g = Grid(16, 24, SCOPE)
    g.rows(0, 0, [
        "...........KK...",
        "..........KYOK..",
        ".........KYOXK..",
        "........KYOXK...",
        ".......KYOXK....",
        "......KKOXKK....",
        ".....KYOXXK.....",
        "....KYOXXK......",
        "...KYOXXK.......",
        "..KBKXXK........",
        "..KKKKK.........",
        "....KRK.........",
        "....KRK.........",
        "...KRrRK........",
        "...KRKRK........",
        "..KRK.KRK.......",
        "..KRK.KRK.......",
        ".KRK...KRK......",
        ".KRK...KRK......",
        "KRK.....KRK.....",
        "KRK.....KRK.....",
        "KK.......KK.....",
        ".sss...sss......",
        "................",
    ])
    g.write("telescope")


# ---------------------------------------------------------------- the elder's hut (48 x 48)
HUT = {**BASE, "L": "#ffd070", "Y": "#fff0b0", "O": "#e09040", "D": "#4a3020", "E": "#7a5234", "F": "#a07048"}


def hut():
    g = Grid(48, 48, HUT)
    # the turf roof: a low dome of grass over the round walls (rows 2-22), darker at the right, tufts on top
    import math
    for y in range(2, 23):
        half = int(round(21 * math.sqrt(max(0.0, 1 - ((22 - y) / 21.5) ** 2))))
        x0, x1 = 24 - half, 23 + half
        for x in range(x0, x1 + 1):
            lit = (x - x0) / max(1, x1 - x0)
            g.put(x, y, "P" if lit < 0.25 and y < 12 else "N" if lit < 0.55 else "M" if lit < 0.85 else "m")
        g.put(x0 - 1, y, "K")
        g.put(x1 + 1, y, "K")
    g.run(1, 18, "KKKKKKKKKKKK")
    g.run(2, 14, "KKKK")
    g.run(2, 30, "KKKK")
    # the roof's grassy texture: rows of tufts (short dark strokes), and a few flowers
    for y in range(5, 22, 3):
        for x in range(6 + (y % 2) * 2, 42, 5):
            if g.get(x, y) not in (".", "K"):
                g.put(x, y, "m")
                g.put(x + 1, y - 1, "m" if g.get(x + 1, y - 1) not in (".", "K") else g.get(x + 1, y - 1))
    g.pts("h", [(14, 8), (26, 6), (33, 12), (19, 15)])
    g.pts("8", [(15, 8), (27, 6)])
    # the roof's overhang: a dark lip of roots and earth (rows 22-23)
    g.run(22, 2, "K" + "r" * 42 + "K")
    g.run(23, 3, "KrRrrRrrrRrrRrrrRrrrRrrRrrrRrrRrrrRrrRrrrrK")
    # the round stone walls (rows 24-44): pale stones on the left, shaded on the right, each with a dark seam
    for y in range(24, 45):
        g.put(4, y, "K")
        g.put(43, y, "K")
        for x in range(5, 43):
            lit = (x - 5) / 37
            g.put(x, y, "7" if lit < 0.3 else "6" if lit < 0.6 else "5" if lit < 0.85 else "4")
    for y in (28, 33, 38, 43):  # the courses of stone
        g.run(y, 5, "3" * 38)
    for k, y0 in enumerate((24, 29, 34, 39)):  # the joints, staggered
        for x in range(7 + (k % 2) * 4, 42, 8):
            for y in range(y0, y0 + 4):
                if g.get(x, y) not in ("3",):
                    g.put(x, y, "3")
    g.run(45, 4, "K" + "K" * 38 + "K")
    g.run(46, 5, "s" * 38)
    # the round door (in the middle: x 18-29, rows 30-44): a dark wooden door in a stone arch, a brass knob
    door = [
        "....KKKK....",
        "..KKDEEDKK..",
        ".KDEFEEFEDK.",
        ".KDEFEEFEDK.",
        "KDEEFEEFEEDK",
        "KDEEFEEFEEDK",
        "KDEEFEEFEEDK",
        "KDEEFEEFEEDK",
        "KDEEFEEFLEDK",
        "KDEEFEEFEEDK",
        "KDEEFEEFEEDK",
        "KDEEFEEFEEDK",
        "KDEEFEEFEEDK",
        "KDEEFEEFEEDK",
        "KKKKKKKKKKKK",
    ]
    g.rows(18, 30, door)
    g.pts("8", [(21, 29), (22, 29), (25, 29), (26, 29), (19, 30), (28, 30)])
    # a round window, lit warm (x 8-14, rows 31-37), and a little one high on the right
    g.rows(7, 31, [".KKKKK.", "KLYYLOK", "KYYLLOK", "KYLLLOK", "KLLLOOK", ".KKKKK."])
    g.rows(34, 30, [".KKK.", "KLLOK", "KLOOK", ".KKK."])
    # a flowerpot by the door and moss at the wall's foot
    g.rows(31, 40, [".N.N.", "NPMNM", "KOOOK", ".KOK."])  # (a pot of herbs by the door: terracotta, green)
    g.pts("Y", [(33, 40)])
    g.pts("M", [(6, 44), (7, 43), (40, 44), (41, 43), (12, 44), (36, 44)])
    g.pts("N", [(5, 44), (8, 44), (39, 44), (42, 44)])
    g.write("hut")


# ---------------------------------------------------------------- the risen ring (4 frames of 24 x 24)
RING = {**BASE, "B": "#3c5a88"}


def ring():
    import math
    g = Grid(96, 24, RING)
    for k in range(4):
        ox = k * 24
        # the ring itself: a circle of radius 9.5 round (11.5, 11.5): its outer edge pale cyan, its inner a deeper blue
        for y in range(24):
            for x in range(24):
                d = math.hypot(x - 11.5, y - 11.5)
                if 8.6 <= d < 10.4:
                    g.put(ox + x, y, "C" if d >= 9.5 else "G")
                elif 10.4 <= d < 11.2:
                    g.put(ox + x, y, "K")
                elif 7.8 <= d < 8.6:
                    g.put(ox + x, y, "K")
        # the diamond in its middle, as on the stone
        g.rows(ox + 9, 8, ["..KK..", ".KCWK.", "KCWWCK", "KCWWCK", ".KCCK.", "..KK.."])
        # four bright marks on the ring, a quarter turn apart, moved on by an eighth of a turn each frame
        for q in range(4):
            a = (q / 4 + k / 16) * 2 * math.pi
            mx, my = 11.5 + 9.3 * math.cos(a), 11.5 + 9.3 * math.sin(a)
            cx, cy = int(round(mx)), int(round(my))
            g.pts("W", [(ox + cx, cy), (ox + cx - 1, cy), (ox + cx + 1, cy), (ox + cx, cy - 1), (ox + cx, cy + 1)])
    g.write("ring")


if __name__ == "__main__":
    for f in (songbird, notes, campfire, log, elder, steps, telescope, hut, ring):
        f()
    print("written")
