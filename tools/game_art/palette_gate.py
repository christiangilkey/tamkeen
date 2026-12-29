"""The art style gate: every picture in web/game-art/ is drawn in the game's 68 colours, or it does not get in.

The rule is game/ART-STYLE.md's: "Palette: Resurrect 64 plus 4, and nothing else" (the owner, 2026-12-27), read here from the one palette file,
game/palette-resurrect64.gpl. A picture passes when every fully opaque pixel is one of those colours. Nothing else
passes, except what the five lists in game/art-gate/ name and the 20 pictures of LIVE_LOOK below. Those lists were written once (four on 2026-12-25, kept-grounds.txt on 2026-12-29) and may only
get shorter; nobody may add to them, and no one may grant an exception (the owner: "That should never happen").

  old-art.txt          the art from before the rule, each file with a fingerprint of its bytes. An old picture stays
                       as long as it is untouched. Once its bytes change it is a new picture and must be clean: old
                       art is replaced by remade art, never edited, never copied to a new name, never matched.
  original-ground.txt  the original ground tiles (grass, dirt, water...), the style ART-STYLE.md was measured from.
                       They stay. Pinned by fingerprint in the same way.
  ground-colours.txt   the colours of those grounds (every colour written in their recipe, terrain.py). Hills and
                       level grounds recoloured from the original ground may use them beside the 68.
  not-sprites.txt      the few pictures that rightly are not sprites, each with its reason.
  kept-grounds.txt     38 new ground pictures the owner themself kept in their own colours "for now" (2026-12-29: "The ground
                       colors, keep them for now. I don't really care."). Pinned by fingerprint: no other file, no change.

Run it:  python tools/game_art/palette_gate.py            what fails, and how much old art is left
         python tools/game_art/palette_gate.py --table    the count for each folder, most seen by players first
         python tools/game_art/palette_gate.py --prune    drop list lines whose picture is gone or has been remade
The test is tests/test_art_palette.py. It takes about a second: a listed picture is known by its fingerprint and
is not opened; only the rest are read, with Pillow's colour count.
"""
from __future__ import annotations

import fnmatch
import hashlib
import io
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "web" / "game-art"
GATE = ROOT / "game" / "art-gate"
PALETTE = ROOT / "game" / "palette-resurrect64.gpl"
OLD, GROUND, GROUND_COLOURS, NOT_SPRITES, KEPT = "old-art.txt", "original-ground.txt", "ground-colours.txt", "not-sprites.txt", "kept-grounds.txt"

# A picture is a PNG. Any other kind of picture in the art folder fails outright (a photo, a vector drawing).
OTHER_PICTURES = {".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".avif", ".svg", ".tga", ".tif", ".tiff", ".ico"}

# Folders in the order players see them most, for the table (a folder not named here comes last, by name).
SEEN_MOST_FIRST = ["creature", "egg", "boss", "battle", "adventure", "habitat", "room", "cottage", "item", "decor",
                   "village", "cove", "muffle", "structure", "farm", "fish", "tavern", "hall", "cave", "festival",
                   "icon", "badge", "ui", "fx", "glyph", "intro"]


def palette(path: Path = PALETTE) -> frozenset[tuple[int, int, int]]:
    """The 68 colours, from the Aseprite palette file (lines of "r g b  #hex")."""
    out = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"\s*(\d+)\s+(\d+)\s+(\d+)\b", line)
        if m:
            out.add((int(m[1]), int(m[2]), int(m[3])))
    return frozenset(out)


def fingerprint(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()[:20]


def read_list(path: Path) -> dict[str, str]:
    """A list file's lines "<fingerprint>  <path under web/game-art>" as {path: fingerprint}; # starts a comment."""
    out: dict[str, str] = {}
    if not path.exists():
        return out
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"([0-9a-f]{20})\s+(\S+)", line.split("#")[0].strip())
        if m:
            out[m[2]] = m[1]
    return out


def read_masks(path: Path) -> list[str]:
    """not-sprites.txt's lines "mask <pattern>": pictures that are data for the drawing code (see is_mask)."""
    if not path.exists():
        return []
    return [m[1] for line in path.read_text(encoding="utf-8").splitlines() if (m := re.match(r"mask\s+(\S+)", line.split("#")[0].strip()))]


def read_colours(path: Path) -> frozenset[tuple[int, int, int]]:
    if not path.exists():
        return frozenset()
    return frozenset((int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
                     for line in path.read_text(encoding="utf-8").splitlines() if (h := line.split("#")[0].strip()) and re.fullmatch(r"[0-9a-f]{6}", h))


def colours(raw: bytes) -> list[tuple[int, tuple[int, int, int, int]]]:
    """Every (count, (r, g, b, alpha)) in a picture."""
    from PIL import Image

    im = Image.open(io.BytesIO(raw)).convert("RGBA")
    return im.getcolors(im.size[0] * im.size[1]) or []


def is_mask(cols) -> bool:
    """A shirt mask (web/js/game/render.js shirtedFrames) is not a picture: each pixel's red and green are the place
    in the drawing it came from, and its blue is 255. No colour of the 68 looks like that, so a picture cannot pass
    as one."""
    seen = [c for _, c in cols if c[3]]
    return bool(seen) and all(a == 255 and b == 255 and r < 128 and g < 128 for r, g, b, a in seen)


# The large pictures of ten grounds the game already had (the big update, switch new_ground) keep the colours of the live
# tiles they stand in for, on purpose: Chris looked at them in the game (December 2026) and approved exactly that look,
# and in the nearest of the 68 earth turns pink and snow turns green-white. So each of these 20 files, and no other, may
# also use the opaque colours of ITS OWN live ground's tiles. Those tiles are pinned by fingerprint
# (original-ground.txt), so nobody can add a colour to them either.
LIVE_LOOK = {f"battle/surface/{g}{two}.png": g for g in ("ash", "coals", "dirt", "forest_floor", "high", "ice", "mud", "sand", "snow", "tall_grass") for two in ("", "_2")}


def live_colours(rel: str, art: Path, ground: dict[str, str]) -> frozenset[tuple[int, int, int]]:
    """The colours of the live tiles the ground picture `rel` stands in for (LIVE_LOOK); none for any other picture."""
    out: set[tuple[int, int, int]] = set()
    for end in ("", "_fill", "_anim", "_fill_anim") if rel in LIVE_LOOK else ():
        tile = f"battle/terrain/{LIVE_LOOK[rel]}{end}.png"
        raw = (art / tile).read_bytes() if tile in ground and (art / tile).exists() else b""
        if raw and fingerprint(raw) == ground[tile]:  # (only an untouched one counts)
            out |= {c[:3] for _, c in colours(raw) if c[3] == 255}
    return frozenset(out)


def ground_family(rel: str, names: set[str]) -> bool:
    """Hills and level grounds, which may use the original ground's colours too: the cliff sets, and a ground
    sheet in battle/terrain (known by its pair: <id>.png beside <id>_fill.png)."""
    if rel.startswith("adventure/cliffs/"):
        return True
    m = re.fullmatch(r"(battle/terrain/[a-z0-9_]+?)(_fill)?(_anim)?\.png", rel)
    return bool(m) and f"{m[1]}.png" in names and f"{m[1]}_fill.png" in names


@dataclass
class Report:
    failures: list[str] = field(default_factory=list)
    files: int = 0
    clean: int = 0
    old_left: int = 0          # listed old pictures still there, untouched
    ground_left: int = 0
    not_sprites: int = 0       # pinned non-sprites and masks
    rows: dict[str, list[int]] = field(default_factory=dict)  # top folder: [files, old, original ground, not sprites]
    stale: dict[str, list[str]] = field(default_factory=dict)  # list file: lines whose picture is gone or remade

    def summary(self) -> str:
        return (f"{self.files} pictures: {self.clean} in the 68 colours, {self.old_left} old pictures still to remake, "
                f"{self.ground_left} original ground tiles (they stay), {self.not_sprites} that are not sprites")


def check(art: Path = ART, gate: Path = GATE, pal: frozenset | None = None) -> Report:
    pal = pal or palette()
    old, ground, pinned, kept_now = read_list(gate / OLD), read_list(gate / GROUND), read_list(gate / NOT_SPRITES), read_list(gate / KEPT)
    masks = read_masks(gate / NOT_SPRITES)
    with_ground = pal | read_colours(gate / GROUND_COLOURS)
    listed = [(OLD, old), (GROUND, ground), (NOT_SPRITES, pinned), (KEPT, kept_now)]
    whose = {fp: (name, rel) for name, d in listed for rel, fp in d.items()}
    rep = Report()
    paths = sorted(p for p in art.rglob("*") if p.is_file())
    names = {p.relative_to(art).as_posix() for p in paths}
    kept: set[str] = set()
    for p in paths:
        rel = p.relative_to(art).as_posix()
        ext = p.suffix.lower()
        if ext in OTHER_PICTURES:
            rep.failures.append(f"{rel}: a {ext} file. Game art is PNG pixel art in the 68 colours.")
            continue
        if ext != ".png":
            continue
        rep.files += 1
        row = rep.rows.setdefault(rel.split("/")[0], [0, 0, 0, 0])
        row[0] += 1
        raw = p.read_bytes()
        fp = fingerprint(raw)
        if old.get(rel) == fp:
            rep.old_left += 1; row[1] += 1; kept.add(rel)
            continue
        if ground.get(rel) == fp or kept_now.get(rel) == fp:
            rep.ground_left += 1; row[2] += 1; kept.add(rel)
            continue
        if pinned.get(rel) == fp:
            rep.not_sprites += 1; row[3] += 1; kept.add(rel)
            continue
        try:
            cols = colours(raw)
        except Exception as e:  # noqa: BLE001 - a broken picture is a failure to report, not a crash
            rep.failures.append(f"{rel}: cannot be read as a picture ({e}).")
            continue
        if any(fnmatch.fnmatch(rel, pat) for pat in masks) and is_mask(cols):
            rep.not_sprites += 1; row[3] += 1
            continue
        allowed = with_ground if ground_family(rel, names) else pal | live_colours(rel, art, ground)
        off = sorted({c[:3] for _, c in cols if c[3] == 255} - allowed)
        if not off:
            rep.clean += 1
            continue
        show = ", ".join("#%02x%02x%02x" % c for c in off[:4]) + (" ..." if len(off) > 4 else "")
        was = whose.get(fp)
        if was and was[1] != rel:
            why = f"the same bytes as the old picture {was[1]}. Old art is never copied, moved or reused: remake it."
        elif any(rel in d for _, d in listed):
            why = "a listed old picture that was changed and is still off the palette. Old art is never edited: remake it in the 68 colours."
        else:
            why = "a new picture off the palette. Redraw it in the 68 colours of game/palette-resurrect64.gpl."
        rep.failures.append(f"{rel}: {len(off)} colour{'' if len(off) == 1 else 's'} off the palette ({show}): {why}")
    for name, d in listed:
        gone = sorted(rel for rel in d if rel not in kept)
        if gone:
            rep.stale[name] = gone
    return rep


def prune(gate: Path = GATE, art: Path = ART) -> int:
    """Drop the list lines whose picture is gone or has been remade (the only edit these lists ever get)."""
    rep = check(art, gate)
    n = 0
    for name, gone in rep.stale.items():
        path, drop, keep = gate / name, set(gone), []
        for line in path.read_text(encoding="utf-8").splitlines():
            m = re.match(r"[0-9a-f]{20}\s+(\S+)", line.split("#")[0].strip())
            if m and m[1] in drop:
                n += 1
                continue
            keep.append(line)
        path.write_bytes(("\n".join(keep) + "\n").encode("utf-8"))
    return n


def table(rep: Report) -> str:
    order = {k: i for i, k in enumerate(SEEN_MOST_FIRST)}
    lines = ["folder        files  old, to remake  original ground  not sprites  in the 68 colours"]
    for k in sorted(rep.rows, key=lambda k: (order.get(k, len(order)), k)):
        f, o, g, n = rep.rows[k]
        lines.append(f"{k:12} {f:6} {o:15} {g:16} {n:12} {f - o - g - n:18}")
    return "\n".join(lines)


def main(argv: list[str]) -> int:
    if "--prune" in argv:
        print(f"{prune()} list lines dropped (their pictures are gone or remade)")
    rep = check()
    if "--table" in argv:
        print(table(rep))
    print(rep.summary())
    for f in rep.failures:
        print("FAIL", f)
    return 1 if rep.failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
