"""The Keepsake chest's three frames as pixel grids (closed, light leaking at the seam, open), from the dungeon's
prop_chest.png (game/art-src/terrain/dungeon_art.py chest()) and its palette, for the daily stamps' Keepsake chest (web/js/game/stamps-ui.js;
exported to web/game-art/fx/keepsake_chest.png, 48 x 20, three 16 x 20 frames). Prints draw_pixels lists for the
Aseprite MCP; the drawing itself is done in Aseprite. W and Y are the glow colours the mock-ups recolour per rarity."""
import json, sys

PAL = {'A': '#f0cc4a', 'B': '#fff6c0', 'C': '#120c18', 'D': '#bcbec6', 'E': '#9496a2', 'F': '#cc9e62', 'G': '#b28048',
       'H': '#727282', 'I': '#966636', 'J': '#565666', 'K': '#7a4e2c', 'L': '#3e3e4e', 'M': '#5e3a22', 'N': '#2a2a38',
       'O': '#d8aa30', 'P': '#fce47c', 'Q': '#46291a', 'R': '#0e0e16', 'S': '#b48420', 'T': '#2e1c14', 'U': '#140a26',
       'W': '#fffaf0', 'Y': '#ffe9a8', 'V': '#e2bc84'}

CLOSED = """
................
................
................
................
.............A..
............ABA.
..CCCCCCCCCCCA..
.CDEFFFFFFFFEDC.
CGEHFFFFFFFFHEIC
CGHJGGGGGGGGHJKC
CIJLIIIIIIIIJLMC
CKLNKKOAAOKKLNMC
CAPPAOOBPAOOOAOC
CMJLQQORROQQJLQC
CGHJIIORROIIHJMC
CGHJIIISSIIIHJMC
CKLNMMMMMMMMLNQC
CGDJIIIIIIIIJDMC
CMLNQQQQQQQQLNTC
.CCCCCCCCCCCCCCU
"""
# the lid lifted a hair: the seam above the gold rim lets the light out
GLOW = """
................
................
................
................
................
.CCCCCCCCCCCCCC.
CDEFFFFFFFFFFEDC
CGEHFFFFFFFFHEIC
CGHJGGGGGGGGHJKC
CIJLIIIIIIIIJLMC
CKLNKKOAAOKKLNMC
CCWYWYYWWYYWYWCC
CAPPAOOBPAOOOAOC
CMJLQQORROQQJLQC
CGHJIIORROIIHJMC
CGHJIIISSIIIHJMC
CKLNMMMMMMMMLNQC
CGDJIIIIIIIIJDMC
CMLNQQQQQQQQLNTC
.CCCCCCCCCCCCCCU
"""
# open: the lid tipped back shows its dark inside (boards, iron bands at the ends); the box is full of light
OPEN = """
................
..CCCCCCCCCCCC..
.CVFFGFFFGFFFFC.
.CEQMQQMQQQMQEC.
.CHMQTQMQQTQMHC.
.CJQQMQQTQMQQJC.
.CHMTQQMQQQMTHC.
.CJQQQTQQMQQQJC.
.CLTQQQQTQQQTLC.
..CCCCCCCCCCCC..
CEWWWWWWWWWWWWEC
CHYBYYWYYWYYBYHC
CAPPAOOBPAOOOAOC
CMJLQQORROQQJLQC
CGHJIIORROIIHJMC
CGHJIIISSIIIHJMC
CKLNMMMMMMMMLNQC
CGDJIIIIIIIIJDMC
CMLNQQQQQQQQLNTC
.CCCCCCCCCCCCCCU
"""


def pixels(grid):
    rows = grid.strip("\n").split("\n")
    assert len(rows) == 20 and all(len(r) == 16 for r in rows), [len(r) for r in rows]
    return [{"x": x, "y": y, "color": PAL[ch]} for y, r in enumerate(rows) for x, ch in enumerate(r) if ch != '.']


if __name__ == "__main__":
    which = {"closed": CLOSED, "glow": GLOW, "open": OPEN}[sys.argv[1]]
    print(json.dumps(pixels(which), separators=(",", ":")))
