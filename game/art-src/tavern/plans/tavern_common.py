"""Shared by the guild tavern's hand plans (game/art-src/tavern/plans/): the colour letters and two small helpers.

The ramps are the ones game/ART-STYLE.md names, copied from the recipe files (PLANK, IRON, CLOTH, GOLD from
props_more.py; ROCK from terrain.py; PAPER from village_props.py; LEAF from props.py; the fire from farm_buildings.py's
LANTERN_GLOW with ROOF's reds under it). The tavern's warm plaster and the night sky in its window are new ramps built
the way the page says: 7-8 steps, the dark end towards violet, the light end towards warm cream.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "farm" / "plans"))
from v2grid import Grid, OUTLINE, SHADOW  # noqa: E402,F401

RAMPS = {
    "PLANK": ("ABCDEFGHI", "#1e120e #2e1c14 #46291a #5e3a22 #7a4e2c #966636 #b28048 #cc9e62 #e2bc84"),
    "ROCK": ("123456789", "#16111e #241c2c #342a3c #463a4e #5a4c60 #706070 #8a7a86 #a8989e #c8b8b4"),
    "PLASTER": ("pqrstuvw", "#3e2c3a #5e4448 #7e5e54 #9c7a62 #b89670 #cfb084 #e2c89c #f2e0bc"),
    "IRON": ("jklmnoi", "#1a1a26 #2a2a38 #3e3e4e #565666 #727282 #9496a2 #bcbec6"),
    "CLOTH": ("JKLMNPQR", "#1a0410 #300818 #4c0c1e #6c1424 #8c1c2a #ac2a30 #c8443a #de6a50"),
    "GOLD": ("TUVWXYZ", "#5e3a0e #8a5c16 #b48420 #d8aa30 #f0cc4a #fce47c #fff6c0"),
    "FIRE": ("xyzabcd", "#5c1e18 #9a3e26 #cc6e40 #e09a34 #f8c868 #fff0b8 #fffbe8"),
    "SKY": ("<>^~*", "#0c0c22 #141836 #1c2250 #283070 #384490"),
    "PAPER": ("efgh!", "#847a6c #aca08c #d0c6ae #ece4cc #fcf8ea"),
    "GREEN": ("()[", "#12402a #2c8458 #86d4a4"),
    "AMBER": ("]{}", "#582a0c #ba6e1c #f8c868"),
    "BLUE": ("%&|", "#164c56 #2a868a #62c6bc"),
    "LEAF": ("+-:", "#1a4a30 #317c3c #66b04e"),
    "CLAY": ("_;,", "#7c2c1e #b45430 #e08e58"),
}
PAL = {"O": OUTLINE, "S": SHADOW}
for letters, cols in RAMPS.values():
    for ch, col in zip(letters, cols.split()):
        PAL[ch] = col


def shift(ch, n):
    """The letter n steps lighter (n > 0) or darker along its own ramp; letters on no ramp stay as they are."""
    for letters, _ in RAMPS.values():
        i = letters.find(ch)
        if i >= 0:
            return letters[max(0, min(len(letters) - 1, i + n))]
    return ch


def rel(row, tone, ramp="PLANK"):
    """A row typed in relative letters (b body, d one darker, l one lighter, k two darker, L two lighter) in the
    ramp's `tone` letter."""
    m = {"b": 0, "d": -1, "l": 1, "k": -2, "L": 2}
    return "".join(shift(tone, m[c]) if c in m else c for c in row)
