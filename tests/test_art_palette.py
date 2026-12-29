"""The art style gate (the owner, 2026-12-25, on pictures that do not fit the game's design: "That should never
happen"). Every picture in web/game-art/ is in the 68 colours of game/palette-resurrect64.gpl, or it is on one of
the lists in game/art-gate/, which were written once and may only get shorter. How it works, and how to run it by
hand: tools/game_art/palette_gate.py. Only the owner decides otherwise, as they did for the 38 pictures of
kept-grounds.txt (2026-12-29, "for now"). Nobody else may grant an exception: not by adding a line to a list, not by
loosening this test.
"""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

import pytest

pytest.importorskip("PIL")
from PIL import Image  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools" / "game_art"))
import palette_gate as G  # noqa: E402

# How long each list was when it was written (2026-12-25, from main). A list never grows past this.
FIRST = {G.OLD: 1349, G.GROUND: 70, G.GROUND_COLOURS: 328, G.NOT_SPRITES: 4, G.KEPT: 38}  # (KEPT: the owner, 2026-12-29)


def entries(path: Path) -> set[str]:
    """A list's lines that count: everything but comments and blanks, with the spaces evened out."""
    return {" ".join(s.split()) for line in path.read_text(encoding="utf-8").splitlines() if (s := line.split("#")[0].strip())}


def test_one_palette_of_68_and_the_guide_agrees() -> None:
    pal = G.palette()
    assert len(pal) == 68  # Resurrect 64 and the four the owner allowed on 2026-12-27: no more
    assert {(0xD4, 0xAC, 0x6A), (0x85, 0x53, 0x41), (0x2A, 0x6A, 0x3C), (0x3A, 0x84, 0x43)} <= pal
    guide = (ROOT / "game" / "ART-STYLE.md").read_text(encoding="utf-8")
    block = re.search(r"\*\*Palette: Resurrect 64 plus 4, and nothing else\.\*\*.*?```\n(.*?)```", guide, re.S)
    assert block, "game/ART-STYLE.md no longer lists the palette"
    listed = {(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)) for h in re.findall(r"\b[0-9a-f]{6}\b", block[1])}
    assert listed == set(pal), "game/ART-STYLE.md and game/palette-resurrect64.gpl list different colours"


def test_every_picture_is_in_the_68_colours_or_is_untouched_old_art() -> None:
    rep = G.check()
    print(f"\nart style gate: {rep.summary()}")
    shown = "\n".join(rep.failures[:40]) + (f"\n... and {len(rep.failures) - 40} more" if len(rep.failures) > 40 else "")
    assert not rep.failures, (
        f"{len(rep.failures)} pictures in web/game-art/ are off the game's palette (game/ART-STYLE.md). "
        f"There are no exceptions and the lists in game/art-gate/ take no new lines: redraw them.\n{shown}\n"
        f"({rep.old_left} old pictures are still waiting to be remade.)")
    assert rep.files > 500 and rep.clean > 500, "the gate found too few pictures: is web/game-art/ where it was?"


def test_the_lists_only_get_shorter() -> None:
    for name, first in FIRST.items():
        now = entries(G.GATE / name)
        assert len(now) <= first, f"game/art-gate/{name} has {len(now)} lines, more than the {first} it was written with: nobody adds to it"
    seen: dict[str, str] = {}
    for name in (G.OLD, G.GROUND, G.NOT_SPRITES, G.KEPT):
        for rel in G.read_list(G.GATE / name):
            assert rel not in seen, f"{rel} is in both {seen[rel]} and {name}"
            seen[rel] = name
    # where the checkout has its history: every line was already there in the list's first version
    for name in FIRST:
        rel = f"game/art-gate/{name}"
        try:
            born = subprocess.run(["git", "log", "--diff-filter=A", "--format=%H", "--", rel], cwd=ROOT, capture_output=True, text=True, timeout=20).stdout.split()
            if not born:
                continue  # (no history here: a bare copy, a shallow clone, or the list not committed yet)
            was = subprocess.run(["git", "show", f"{born[-1]}:{rel}"], cwd=ROOT, capture_output=True, timeout=20)
        except (OSError, subprocess.SubprocessError):
            continue
        if was.returncode:
            continue
        first = {" ".join(s.split()) for line in was.stdout.decode("utf-8").splitlines() if (s := line.split("#")[0].strip())}
        added = sorted(entries(G.GATE / name) - first)
        assert not added, f"game/art-gate/{name} has lines that were not in it when it was written: {added[:5]}. Nobody adds to it."


# ---- the gate itself, on a made-up art folder ----

RED, PINK, GRASS = (0xE8, 0x3B, 0x3B), (0xFF, 0x00, 0x99), (0x0E, 0x2B, 0x58)  # one of the 68, one that is not, one of the original ground's own


def png(path: Path, *colours, alpha: int = 255) -> bytes:
    path.parent.mkdir(parents=True, exist_ok=True)
    im = Image.new("RGBA", (len(colours), 2), (0, 0, 0, 0))
    for x, c in enumerate(colours):
        im.putpixel((x, 0), (*c, alpha))
    im.save(path)
    return path.read_bytes()


@pytest.fixture()
def world(tmp_path: Path):
    art, gate = tmp_path / "art", tmp_path / "gate"
    gate.mkdir()
    old = png(art / "creature" / "old.png", RED, PINK)
    tile = png(art / "battle" / "terrain" / "grass.png", GRASS)
    (gate / G.OLD).write_text(f"# old\n{G.fingerprint(old)}  creature/old.png\n", encoding="utf-8")
    (gate / G.GROUND).write_text(f"{G.fingerprint(tile)}  battle/terrain/grass.png\n", encoding="utf-8")
    (gate / G.GROUND_COLOURS).write_text("0e2b58\n", encoding="utf-8")
    (gate / G.NOT_SPRITES).write_text("mask  creature/beast/*_shirt.png\n", encoding="utf-8")
    png(art / "boss" / "new.png", RED, (0x2E, 0x22, 0x2F))
    return art, gate


def test_gate_untouched_old_art_and_clean_new_art_pass(world) -> None:
    rep = G.check(*world)
    assert rep.failures == []
    assert (rep.files, rep.clean, rep.old_left, rep.ground_left) == (3, 1, 1, 1)


def test_gate_a_new_picture_off_the_palette_fails(world) -> None:
    art, gate = world
    png(art / "boss" / "blank_page.png", PINK, RED, RED)
    rep = G.check(art, gate)
    assert len(rep.failures) == 1 and "boss/blank_page.png" in rep.failures[0] and "#ff0099" in rep.failures[0] and "new picture" in rep.failures[0]


def test_gate_see_through_pixels_are_not_measured_only_opaque_ones(world) -> None:
    art, gate = world
    png(art / "fx" / "glow.png", PINK, alpha=120)
    assert G.check(art, gate).failures == []


def test_gate_a_changed_old_picture_must_come_out_clean(world) -> None:
    art, gate = world
    png(art / "creature" / "old.png", RED, PINK, PINK)  # edited, still off the palette
    rep = G.check(art, gate)
    assert len(rep.failures) == 1 and "changed" in rep.failures[0] and "never edited" in rep.failures[0]
    png(art / "creature" / "old.png", RED, RED)  # remade in the 68 colours
    rep = G.check(art, gate)
    assert rep.failures == [] and rep.old_left == 0 and rep.stale == {G.OLD: ["creature/old.png"]}
    assert G.prune(gate, art) == 1 and G.read_list(gate / G.OLD) == {} and "# old" in (gate / G.OLD).read_text(encoding="utf-8")


def test_gate_a_copy_or_a_move_of_an_old_picture_fails(world) -> None:
    art, gate = world
    (art / "creature" / "new_name.png").write_bytes((art / "creature" / "old.png").read_bytes())
    rep = G.check(art, gate)
    assert len(rep.failures) == 1 and "creature/new_name.png" in rep.failures[0] and "same bytes as the old picture creature/old.png" in rep.failures[0]
    (art / "creature" / "old.png").unlink()  # a move is a copy too
    assert len(G.check(art, gate).failures) == 1


def test_gate_a_ground_the_owner_kept_is_pinned_by_its_bytes(world) -> None:
    art, gate = world
    raw = png(art / "battle" / "surface" / "ash.png", PINK, RED)
    assert len(G.check(art, gate).failures) == 1
    (gate / G.KEPT).write_text(f"{G.fingerprint(raw)}  battle/surface/ash.png\n", encoding="utf-8")
    assert G.check(art, gate).failures == []
    (art / "battle" / "surface" / "ash_3.png").write_bytes(raw)             # not under another name
    png(art / "battle" / "surface" / "ash.png", PINK, RED, RED)             # and not once it is changed
    assert sorted(f.split(":")[0] for f in G.check(art, gate).failures) == ["battle/surface/ash.png", "battle/surface/ash_3.png"]


def test_gate_the_ground_colours_are_for_hills_and_grounds_only(world) -> None:
    art, gate = world
    png(art / "adventure" / "cliffs" / "meadow_face.png", GRASS, RED)  # a hill recoloured from the ground
    png(art / "battle" / "terrain" / "moss.png", GRASS)                 # a level ground: the sheet and its fill
    png(art / "battle" / "terrain" / "moss_fill.png", GRASS)
    png(art / "battle" / "terrain" / "moss_fill_anim.png", GRASS)
    assert G.check(art, gate).failures == []
    png(art / "battle" / "terrain" / "prop_bush.png", GRASS)            # a prop is not a ground
    png(art / "boss" / "green.png", GRASS)                              # nor is a boss
    png(art / "adventure" / "cliffs" / "meadow_top.png", GRASS, PINK)   # and a hill gets the ground's colours, no others
    rep = G.check(art, gate)
    assert sorted(f.split(":")[0] for f in rep.failures) == ["adventure/cliffs/meadow_top.png", "battle/terrain/prop_bush.png", "boss/green.png"]


def test_gate_ten_live_grounds_large_pictures_keep_their_own_tiles_colours_and_nothing_else_does(world) -> None:
    # Chris approved these grounds in the game's own live colours (December 2026); why: palette_gate.LIVE_LOOK.
    assert sorted(G.LIVE_LOOK) == sorted([f"battle/surface/{g}{n}.png" for g in "ash coals dirt forest_floor high ice mud sand snow tall_grass".split() for n in ("", "_2")])
    art, gate = world
    mud, ash = (0x2A, 0x1C, 0x1C), (0x14, 0x10, 0x18)
    tiles = {f"battle/terrain/{g}_fill.png": png(art / "battle" / "terrain" / f"{g}_fill.png", c) for g, c in (("mud", mud), ("ash", ash))}
    (gate / G.GROUND).write_text("".join(f"{G.fingerprint(raw)}  {rel}\n" for rel, raw in tiles.items()), encoding="utf-8")
    (art / "battle" / "terrain" / "grass.png").unlink()
    png(art / "battle" / "surface" / "mud.png", mud, RED)
    assert G.check(art, gate).failures == []
    png(art / "battle" / "surface" / "mud_2.png", ash)     # another ground's colour
    png(art / "battle" / "surface" / "ash.png", ash, PINK) # its own and one that is nobody's
    png(art / "battle" / "surface" / "peat.png", mud)      # not one of the ten
    png(art / "boss" / "mud.png", mud)
    assert sorted(f.split(":")[0] for f in G.check(art, gate).failures) == ["battle/surface/ash.png", "battle/surface/mud_2.png", "battle/surface/peat.png", "boss/mud.png"]
    png(art / "battle" / "terrain" / "mud_fill.png", mud, PINK)  # a live tile that was edited lends nothing
    assert any(f.startswith("battle/surface/mud.png") for f in G.check(art, gate).failures)


def test_gate_a_mask_is_data_but_a_picture_cannot_hide_under_its_name(world) -> None:
    art, gate = world
    png(art / "creature" / "beast" / "fox" / "idle_shirt.png", (3, 5, 255), (4, 5, 255))
    assert G.check(art, gate).failures == [] and G.check(art, gate).not_sprites == 1
    png(art / "creature" / "beast" / "fox" / "walk_shirt.png", (3, 5, 255), PINK)
    rep = G.check(art, gate)
    assert len(rep.failures) == 1 and "walk_shirt.png" in rep.failures[0]


def test_gate_only_png_pictures(world) -> None:
    art, gate = world
    (art / "boss" / "photo.jpg").write_bytes(b"not really a photo")
    (art / "boss" / "notes.md").write_text("notes are fine", encoding="utf-8")
    rep = G.check(art, gate)
    assert len(rep.failures) == 1 and "boss/photo.jpg" in rep.failures[0]
