"""The shirts cut to fit the new creatures (tools/game_art/shirts.py): new masks go into the game without code."""
import json
import sys
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools" / "game_art"))
import anim  # noqa: E402
import shirts  # noqa: E402


def png(path, size, dots):
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    for at, c in dots.items():
        im.putpixel(at, c)
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path)


def delivery(folder, cloth=((2, 2), (3, 2), (4, 2)), edge=(0x2E, 0x22, 0x2F, 255)):
    f = folder / "fox_grown"
    png(f / "walk_0.png", (8, 6), {p: (199, 220, 208, 255) for p in cloth})
    png(f / "edge" / "walk_0.png", (8, 6), {(5, 2): edge})
    png(f / "cut" / "walk_0.png", (8, 6), {(1, 2): (255, 0, 255, 255)})
    (folder / "table.json").write_text(json.dumps({"fox_grown/walk": {"name": "Fox", "frames": 1, "size": [8, 6], "length": 6.0, "missing": [],
        "frame": [{"i": 0, "cloth": len(cloth), "neck": [5.0, 2.5], "hem": [2.0, 2.5], "turn": 0}]}}), encoding="utf-8")


def test_the_fabrics_in_the_game_are_the_tool_s(tmp_path, monkeypatch):
    made = tmp_path / "cloth.js"
    monkeypatch.setattr(shirts, "JS", made)
    shirts.write_js(shirts.fabrics())
    assert made.read_bytes() == (ROOT / "web" / "js" / "game" / "cloth.js").read_bytes()


def test_a_corrected_mask_is_taken_and_what_is_known_of_its_place_stays(tmp_path, monkeypatch):
    monkeypatch.setattr(shirts, "SRC", tmp_path / "src")
    delivery(tmp_path / "one")
    shirts.take(tmp_path / "one", None)
    t = shirts.table()["fox_grown/walk"]
    assert t["lines"] == [[5.0, 2.5, 2.0, 2.5]] and t["place"] == [0, 0]
    p = tmp_path / "src" / "shirts.json"
    p.write_text(p.read_text(encoding="utf-8").replace('"place": [0, 0]', '"place": [4, 3]'), encoding="utf-8")
    delivery(tmp_path / "two", cloth=((2, 2), (3, 2), (4, 2), (3, 3)))
    shirts.take(tmp_path / "two", None)
    assert shirts.table()["fox_grown/walk"]["place"] == [4, 3]
    sheet = np.array(Image.open(tmp_path / "src" / "fox_grown-walk.png"))
    assert [int((sheet[r * 6:(r + 1) * 6, :, 3] > 0).sum()) for r in range(3)] == [4, 1, 1]
    delivery(tmp_path / "bad", edge=(1, 2, 3, 255))
    with pytest.raises(SystemExit):
        shirts.take(tmp_path / "bad", None)


def test_the_pattern_runs_from_the_neck_line_to_the_hem():
    m = np.zeros((6, 12, 4), np.uint8)
    m[2, 2:10] = (199, 220, 208, 255)
    m[2, 9] = (255, 255, 255, 255)
    at = shirts.lay(m, [10.0, 2.0, 2.0, 2.0], 8.0)
    assert [int(at[x, 2][0]) for x in range(9, 1, -1)] == list(range(100, 108))  # from the neck back, a pixel a pixel
    assert at[9, 2][2] == 2 and at[2, 2][2] == 1


def test_a_look_s_shirts_in_the_game_are_what_the_tool_makes():
    look = anim.Look("new/bunny", "hatchling")
    anims = look.all()
    made = shirts.Shirts(look)
    for name, px in made.sheets(anims, anim.trim_box(anims)).items():
        game = np.array(Image.open(shirts.ROOT / "web/game-art/creature/beast/new/bunny/hatchling" / f"{name}_fit_shirt.png").convert("RGBA")) # (the files are palette PNGs now, the pixels the same)
        assert (game == px).all(), name
    assert made.lost == 0
