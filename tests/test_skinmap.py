"""What the skins are painted by (tools/game_art/skinmap.py): roles, tones, marks, and where a moved pixel came from."""
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools" / "game_art"))
import anim  # noqa: E402
import skinmap  # noqa: E402


def roles(cid="new/cat", form="juvenile"):
    look = anim.Look(cid, form)
    d = look.main
    cut = np.s_[d.cy:d.cy + d.dh, d.cx:d.cx + d.dw]
    return look, skinmap.Roles(look, d.img["open"][cut], d.img["shut"][cut])


def test_a_drawing_moved_whole_is_found_where_it_went():
    _, r = roles()
    for dx, dy in ((3, -2), (-4, 1)):
        (ys, xs), _ = skinmap.follow(r, np.roll(r.img, (dy, dx), (0, 1)), (0, 0))
        on = np.roll(r.img, (dy, dx), (0, 1)) != 0
        gy, gx = np.mgrid[0:r.img.shape[0], 0:r.img.shape[1]]
        right = (ys == gy - dy) & (xs == gx - dx)
        assert right[on].mean() > 0.98


def test_brighter_colours_never_get_a_darker_tone():
    for cid in ("new/cat", "new/axolotl", "new/treasure_golem"):
        look, r = roles(cid)
        body = [n for n in np.unique(r.img) if n and n not in r.line]
        body.sort(key=lambda n: r.lab[n][0])
        tones = [r.tone[n] for n in body]
        assert tones == sorted(tones) and max(tones) - min(tones) >= 3, cid


def test_marks_keep_clear_of_the_eyes_and_of_each_other():
    look, r = roles("new/treasure_golem")
    marks = r.marks()
    assert len(marks) >= 6
    for i, (x, y) in enumerate(marks):
        assert not r.eyes[y - 2:y + 6, x - 2:x + 5].any()
        assert (r.img[y - 1:y + 5, x - 1:x + 4] != 0).all(), "inside the shape, edge and all"
        assert all(abs(x - a) >= 7 or abs(y - b) >= 8 for a, b in marks[:i])


def test_what_a_rig_says_wins():
    look, _ = roles("new/firefly")
    assert look.rig["skin"]["glow"] == "#fbff86"
    _, r = roles("new/firefly")
    lamp = next(n for n, c in look.colour.items() if c == (0xFB, 0xFF, 0x86))
    assert r.role[lamp] == skinmap.GLOW
