"""The creatures' new looks (game/art-src-16bit/creatures/new/<id>/): ready-drawn frames, their worn-item points, shut
eyes and shirt area (tools/game_art/anim.py Look.ready), and own eggs (beasts.py own_egg). Every kind put there is
checked, so adding one needs no new test."""

from __future__ import annotations

import json
import re
import shutil
import sys
from pathlib import Path

import numpy as np
import pytest

pytest.importorskip("PIL")
from PIL import Image  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools" / "game_art"))
import anim  # noqa: E402
import beasts  # noqa: E402
import palette_gate  # noqa: E402

IDS = sorted(p.parent.name for p in (beasts.SRC / "new").glob("*/rig.json"))
FORMS = {i: [f for f in ("juvenile", "hatchling") if (beasts.SRC / "new" / i / beasts.RIGS[f]).exists()] for i in IDS}
LOOKS = [(i, f) for i in IDS for f in FORMS[i]]


def px(path: Path) -> list:
    return beasts._pixels(Image.open(path).convert("RGBA"))


@pytest.mark.parametrize("cid,form", LOOKS)
def test_a_new_look_is_whole(cid, form):
    look = anim.Look(f"new/{cid}", form)
    got = look.all()
    assert set(look.pal.values()) <= palette_gate.palette(), "only the game's 64 colours"
    y, x = look.py0, look.px0
    still = got["idle"]["frames"][0]["img"][y:y + look.dh, x:x + look.dw]
    assert (still == look.img["open"][y:y + look.dh, x:x + look.dw]).all(), "idle frame 0 must be the drawing"
    assert ("fly" in got) == look.wings
    hx, hy = look.rig["sockets"]["hat"][:2]
    eyes = min(yy for st in look.rig["blink"] for yy in [st["at"][1]])
    assert hy <= eyes, "a hat's peak stays above the eyes"
    for name, a in got.items():
        assert len(a["ms"]) == len(a["frames"])
        for fr in a["frames"]:
            assert fr["lids"].any() != a["once"], f"{name}: the eyes can shut in every frame, and never in a blow"
            assert not look.mask or fr["shirt"].any(), f"{name}: a shirt shows in every frame"
            assert not (fr["shirt"] & (fr["img"] == 0)).any() and not ((fr["lids"] != 0) & (fr["img"] == 0)).any()


@pytest.mark.parametrize("cid", IDS)
def test_the_game_has_what_the_sources_make(cid, tmp_path):
    for form in FORMS[cid]:
        out = tmp_path / form
        out.mkdir()
        anim.write(f"new/{cid}", form, out)
        there = beasts.OUT / "new" / cid / ("" if form == "juvenile" else form)
        for p in out.glob("*.png"):
            assert px(p) == px(there / p.name), f"{cid} {form} {p.name}: run beasts.py build-new"
    egg = beasts.SRC / "new" / cid / "egg.png"
    if egg.exists():
        kind = json.loads((beasts.SRC / cid / "rig.json").read_text(encoding="utf-8"))["type"]
        mine, shell = px(egg), px(beasts.EGGS / f"{kind}.png")
        assert [p[3] > 0 for p in mine] == [p[3] > 0 for p in shell], "its egg has its element's egg's outline"
        assert mine == px(beasts.OUT / "new" / cid / "egg.png")


def test_a_new_look_keeps_what_decides_its_strength():
    rig, _, _ = beasts.load("new/cat")
    old = json.loads((beasts.SRC / "cat" / "rig.json").read_text(encoding="utf-8"))
    assert all(rig[k] == old[k] for k in beasts.KEPT)


@pytest.fixture()
def copy(tmp_path, monkeypatch):
    """Bayun's sources in a scratch folder, to spoil."""
    for cid in ("cat", "new/cat"):
        shutil.copytree(beasts.SRC / cid, tmp_path / cid, ignore=shutil.ignore_patterns("_anim*", "*.aseprite", "new"))
    monkeypatch.setattr(beasts, "SRC", tmp_path)
    monkeypatch.setattr(anim, "SRC", tmp_path)
    folder = tmp_path / "new" / "cat"

    def change(fn):
        spec = json.loads((folder / "anim.json").read_text(encoding="utf-8"))
        fn(spec["walk"])
        (folder / "anim.json").write_text(json.dumps(spec), encoding="utf-8")
    return folder, change


def walk():
    return anim.Look("new/cat").frames("walk")["frames"]


def test_worn_things_follow_the_tracks_unless_told_otherwise(copy):
    folder, change = copy
    change(lambda w: (w["follow"].update(head=[[k, -k] for k in range(8)]), w.update(at={"face": [[1, 2, 30]] * 8})))
    got = walk()
    assert got[3]["at"]["hat"] == [3, -3] and got[3]["at"]["face"] == [1, 2, 30]
    assert got[3]["at"]["back"] == got[3]["at"]["neck"]


def test_measure_finds_how_the_head_and_the_back_move():
    follow = json.loads((beasts.SRC / "new" / "cat" / "anim.json").read_text(encoding="utf-8"))["walk"]["follow"]
    got = anim.measure("new/cat", "walk_{}.png", 8)
    assert got["head"] == follow["head"] and got["body"] == follow["body"]


def test_drawn_eyelids_and_shirt_areas_are_used(copy):
    folder, change = copy
    look = anim.Look("new/cat")
    lid = next(iter(look.pal.values()))
    for k in range(8):
        frame = Image.open(folder / f"walk_{k}.png").convert("RGBA")
        x, y = next((x, y) for y in range(30, 50) for x in range(25, 40) if all(frame.getpixel(p)[3] for p in ((x, y), (x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))) and frame.getpixel((x, y))[:3] != lid)
        for name, c in (("walk_lids", lid), ("walk_shirt", (255, 0, 0))):
            im = Image.new("RGBA", frame.size, (0, 0, 0, 0))
            im.putpixel((x, y), (*c, 255))
            im.save(folder / f"{name}_{k}.png")
    change(lambda w: w.update(lids="walk_lids_{}.png", shirt="walk_shirt_{}.png"))
    for fr in walk():
        assert np.count_nonzero(fr["lids"]) == 1 and np.count_nonzero(fr["shirt"]) == 1


def test_a_ready_drawn_flight_is_lifted_with_all_it_wears(copy):
    folder, change = copy
    before = walk()
    change(lambda w: w.update(lift=9))
    for a, b in zip(before, walk()):
        for what in ("img", "lids", "shirt"):
            assert (np.roll(a[what], -9, 0) == b[what]).all()
        assert all(b["at"][s][:2] == [v[0], v[1] - 9] for s, v in a["at"].items())
        ys, xs = np.nonzero(b["shirt"])
        assert (b["src"][0][ys, xs] == a["src"][0][ys + 9, xs]).all(), "the shirt's pattern stays on the same body pixels"


def test_minairos_needle_and_case_are_cut_out_whole():
    """rig.json `cuts`: with something in his paw no bit of the needle or its thread is left, in any frame; with
    something on his back nothing comes loose. Nothing else goes."""
    for form in FORMS["fluffball"]:
        look = anim.Look("new/fluffball", form)
        steel, thread = (next(k for k, c in look.colour.items() if c == rgb) for rgb in ((0x9B, 0xAB, 0xB2), (0xFD, 0xCB, 0xB0)))
        for name, a in look.all().items():
            if look.spec.get(name, {}).get("own"):
                continue  # (he strikes with the needle: what he holds is put away instead)
            for k, fr in enumerate(a["frames"]):
                img, cuts = fr["img"], fr["cuts"]
                assert not (cuts[img == 0]).any()
                for marks in ((1,), (1, 2)):
                    left = np.where(np.isin(cuts, marks), 0, img)
                    seen = np.zeros(left.shape, bool)
                    todo = [tuple(np.argwhere(left)[len(np.argwhere(left)) // 2])]
                    while todo:
                        y, x = todo.pop()
                        if left[y, x] and not seen[y, x]:
                            seen[y, x] = True
                            todo += [(y + j, x + i) for j in (-1, 0, 1) for i in (-1, 0, 1)]
                    assert seen.sum() == np.count_nonzero(left), f"{form} {name} {k}: a loose bit is left"
                held = np.where(cuts == 1, 0, img)
                paw = look.px0 + (49 if form == "juvenile" else 43)
                assert np.count_nonzero(held[:, paw:] == steel) <= 6 and not (held[:, paw + 2:] == thread).any(), f"{form} {name} {k}"


def test_renart_bare_is_the_same_fox_where_the_eels_were_not():
    look = anim.Look("new/winged_fox")
    got = look.all()
    eel = {n for n, c in look.colour.items() if c in ((0x16, 0x5A, 0x4C), (0xA2, 0xA9, 0x47))}
    assert len(eel) == 2 and np.isin(got["idle"]["frames"][0]["img"], list(eel)).any()
    for name in ("idle", "walk", "attack"):
        assert len(got[name]["frames"]) == len(got[f"{name}_bare"]["frames"]) and got[name]["ms"] == got[f"{name}_bare"]["ms"]
        assert not any(np.isin(fr["img"], list(eel)).any() for fr in got[f"{name}_bare"]["frames"]), f"{name}: a bit of eel is left"
    for name in ("walk",):  # (his bare idle and attack are drawings of their own, not the same frames without the eels)
        for k, (a, b) in enumerate(zip(got[name]["frames"], got[f"{name}_bare"]["frames"])):
            ys, xs = np.nonzero(a["img"] != b["img"])
            out = (xs < look.px0 + 24) | (ys < look.py0 + 21) | (ys > look.py0 + 52)
            assert out.sum() <= 6, f"{name} {k}: {out.sum()} px differ away from the eels"  # (an outline closed here and there)
            assert (a["lids"] == b["lids"]).all(), "the same eyes"


def test_dark_creatures_and_dark_ground_are_measured():
    """darkrim.js: who gets a rim on dark ground goes by the drawing's own brightness, and the grounds' brightness is
    their tiles' own. (A creature drawn afresh later is judged the same way: change the names here if that is right.)"""
    js = (beasts.OUT.parents[2] / "js" / "game" / "darkrim.js").read_text(encoding="utf-8")
    pixel, share = (float(x) for x in re.search(r"DARK_PIXEL = (\d+), DARK_SHARE = ([\d.]+)", js).groups())
    lum = lambda a: a[..., :3].astype(float) @ [0.299, 0.587, 0.114]  # noqa: E731
    dark = set()
    for i in IDS:
        a = np.pad(np.array(Image.open(beasts.OUT / "new" / i / "idle.png").convert("RGBA")), ((1, 1), (1, 1), (0, 0)))
        look = re.search(rf"\n  {i}: .*?cell: \[(\d+), (\d+)", (beasts.OUT.parents[2] / "js" / "game" / "beasts_new.js").read_text(encoding="utf-8"), re.S)
        cw, ch = (int(v) for v in look.groups())
        a = a[: ch + 2, : cw + 2].copy()
        a[-1], a[:, -1] = 0, 0
        m = a[..., 3] > 0
        inner = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
        if (lum(a)[inner] < pixel).mean() >= share:
            dark.add(i)
    assert dark == {"cat", "firefly", "rock_golem"}
    for name, v in re.findall(r"(\w+): (\d+)", js[js.index("GROUND_LUM = {"):js.index("const PLAIN")]):
        a = np.array(Image.open(beasts.OUT.parents[1] / "battle" / "terrain" / f"{name}_fill.png").convert("RGBA"))
        assert abs(lum(a)[a[..., 3] > 0].mean() - int(v)) <= 1, name


def spoil(folder: Path, name: str, at, colour):
    im = Image.open(folder / name).convert("RGBA")
    im.putpixel(at, colour)
    im.save(folder / name)


def test_a_frame_that_is_not_clean_stops_the_build(copy):
    folder, change = copy
    clean = (folder / "walk_2.png").read_bytes()
    spoil(folder, "walk_2.png", (30, 35), (255, 0, 153, 255))
    with pytest.raises(SystemExit, match=r"\(30,35\) #ff0099"):
        walk()
    (folder / "walk_2.png").write_bytes(clean)
    spoil(folder, "walk_2.png", (30, 35), (0x2E, 0x22, 0x2F, 120))
    with pytest.raises(SystemExit, match="alpha 120"):
        walk()
    (folder / "walk_2.png").write_bytes(clean)
    spoil(folder, "walk_2.png", (30, 60), (0x2E, 0x22, 0x2F, 255))
    with pytest.raises(SystemExit, match="under the ground line"):
        walk()
    (folder / "walk_2.png").write_bytes(clean)
    change(lambda w: w["follow"].update(body=[[0, 0]] * 7))
    with pytest.raises(SystemExit, match="one entry for each of its 8 frames"):
        walk()


def test_an_egg_off_the_outline_stops_the_build(copy, monkeypatch, tmp_path):
    folder, _ = copy
    monkeypatch.setattr(beasts, "OUT", tmp_path / "out")
    (tmp_path / "out" / "new" / "cat").mkdir(parents=True)
    assert beasts.own_egg("new/cat") is True
    spoil(folder, "egg.png", (0, 0), (0x2E, 0x22, 0x2F, 255))
    with pytest.raises(SystemExit, match="outline"):
        beasts.own_egg("new/cat")
    (folder / "egg.png").unlink()
    assert beasts.own_egg("new/cat") is False and not (tmp_path / "out" / "new" / "cat" / "egg.png").exists()
