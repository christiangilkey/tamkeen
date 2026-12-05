"""Raid boss frames from an approved hand plan (owner's OK 2026-12-04, these 5 bosses only).

The helper only MOVES WHOLE PARTS, as rectangles, exactly as Aseprite's cut + paste does (the pasted rectangle replaces
what was under it, see-through included). Everything else in a frame is typed by hand in the spec: colour maps
(flame flicker, hit flash, flames dying) and pixel stamps (mouth, tips, fix-ups).

spec.json:
  {"base": "plan.txt", "add": {"Y": "#d5e04b"}, "out": "dir",
   "anims": {"idle": [frame, ...], ...}}
  frame = list of ops, applied in order to a copy of the base:
    ["mv", x, y, w, h, dx, dy]          cut the rectangle, paste it dx,dy away (replaces)
    ["mvc", x, y, w, h, dx, dy]         cut the rectangle, paste it dx,dy away over what is there (see-through left out)
    ["map", x, y, w, h, {"5": "6"}]     recolour inside the rectangle (from-letter: to-letter)
    ["px", "y0-y1: x0-x1=c x=c; ..."]   stamps; '.' clears; lines separated by ';'
    ["use", "name"]                     the ops of spec["sets"][name] (shared flicker sets)
    ["cp", x, y, w, h, dx, dy]          copy a whole part of the BASE drawing, its see-through pixels left out, dx,dy away
    ["clr", x, y, w, h]                 clear the rectangle
    ["rows", "y x pixels; ..."]         hand-drawn rows: from column x, one letter a pixel; '.' leaves it, '_' clears it
    ["under", "y x pixels; ..."]        the same, but only where the frame is still see-through (a part behind)
    ["lift", "name", x, y, w, h]        cut a part out and hold it (several rectangles may share a name)
    ["drop", "name", dx, dy]            paste the held part dx,dy away, over what is there (see-through left out);
                                        lift every part first, then drop them back to front
  "cp", "rows" and "under" are drawn in Aseprite with draw_pixels, never moved.

usage: python bossanim.py spec.json            frame plans, strips, GIF, lint
       python bossanim.py spec.json --mcp      also, per frame, the Aseprite steps + the draw_pixels diff (chunks of 700):
                                               "src" = the frame to duplicate (1 = the base), then the mv/clr steps
                                               (mv/mvc = select, cut, paste; clr = select, cut), then the drawn pixels
"""
import json, sys, subprocess, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))


def load_plan(path):
    pal, rows = {}, []
    for l in open(path, encoding="utf-8").read().splitlines():
        if not l.strip() or l.startswith("#") or l.startswith("SIZE"):
            continue
        if len(l) >= 3 and l[1] == "=" and l[2] == "#" and not rows:
            pal[l[0]] = l[2:].lower(); continue
        rows.append(list(l))
    return pal, rows


def rng(s):
    a, _, b = s.partition("-")
    return range(int(a), int(b or a) + 1)


def stamp(g, text):
    for line in text.split(";"):
        line = line.strip()
        if not line:
            continue
        ys, _, rest = line.partition(":")
        for y in rng(ys.strip()):
            for tok in rest.split():
                xs, _, c = tok.partition("=")
                for x in rng(xs):
                    g[y][x] = c


def rows(g, text, under=False):
    for line in text.split(";"):
        line = line.strip()
        if not line:
            continue
        y, x, px = line.split(None, 2)
        y, x = int(y), int(x)
        for i, c in enumerate(px):
            if c == "." or not (0 <= x + i < len(g[0])) or not (0 <= y < len(g)):
                continue
            if under and g[y][x + i] != ".":
                continue
            g[y][x + i] = "." if c == "_" else c


PARTS = {}


def apply(g, ops, sets, log=None, base=None):
    for op in ops:
        k = op[0]
        if k == "lift":
            _n, x, y, w, h = op[1:]
            held = PARTS.setdefault(_n, [])
            for yy in range(y, y + h):
                for xx in range(x, x + w):
                    if g[yy][xx] != ".":
                        held.append((xx, yy, g[yy][xx])); g[yy][xx] = "."
            continue
        if k == "drop":
            _n, dx, dy = op[1:]
            for xx, yy, c in PARTS.pop(_n):
                if 0 <= xx + dx < len(g[0]) and 0 <= yy + dy < len(g):
                    g[yy + dy][xx + dx] = c
            continue
        if k == "use":
            apply(g, sets[op[1]], sets, log, base); continue
        if k == "cp":
            x, y, w, h, dx, dy = op[1:]
            for yy in range(y, y + h):
                for xx in range(x, x + w):
                    c = base[yy][xx]
                    tx, ty = xx + dx, yy + dy
                    if c != "." and 0 <= tx < len(g[0]) and 0 <= ty < len(g):
                        g[ty][tx] = c
            continue
        if k == "clr":
            x, y, w, h = op[1:]
            for yy in range(y, y + h):
                for xx in range(x, x + w):
                    g[yy][xx] = "."
            if log is not None:
                log.append(op)
            continue
        if k in ("rows", "under"):
            rows(g, op[1], k == "under"); continue
        if k in ("mv", "mvc"):
            x, y, w, h, dx, dy = op[1:]
            cut = [[g[yy][xx] for xx in range(x, x + w)] for yy in range(y, y + h)]
            for yy in range(y, y + h):
                for xx in range(x, x + w):
                    g[yy][xx] = "."
            for j in range(h):
                for i in range(w):
                    tx, ty = x + i + dx, y + j + dy
                    if 0 <= tx < len(g[0]) and 0 <= ty < len(g) and (k == "mv" or cut[j][i] != "."):
                        g[ty][tx] = cut[j][i]
            if log is not None:
                log.append(op)
        elif k == "map":
            x, y, w, h, m = op[1:]
            for yy in range(y, y + h):
                for xx in range(x, x + w):
                    if g[yy][xx] in m:
                        g[yy][xx] = m[g[yy][xx]]
        elif k == "px":
            stamp(g, op[1])
        else:
            raise ValueError(op)


def write_plan(path, pal, g):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        for c, v in pal.items():
            f.write(f"{c}={v}\n")
        f.write(f"SIZE {len(g[0])} {len(g)}\n")
        for r in g:
            f.write("".join(r) + "\n")


def to_img(pal, g):
    im = Image.new("RGBA", (len(g[0]), len(g)))
    for y, r in enumerate(g):
        for x, c in enumerate(r):
            if c in pal:
                v = pal[c]
                im.putpixel((x, y), (int(v[1:3], 16), int(v[3:5], 16), int(v[5:7], 16), 255))
    return im


def main():
    spec_path = sys.argv[1]
    sd = os.path.dirname(os.path.abspath(spec_path))
    spec = json.load(open(spec_path, encoding="utf-8"))
    pal, base = load_plan(os.path.join(sd, spec["base"]))
    for c, v in spec.get("add", {}).items():
        pal[c] = v.lower()
    out = os.path.join(sd, spec["out"]); os.makedirs(out, exist_ok=True)
    sets = spec.get("sets", {})
    bg = (52, 90, 58, 255)
    frames_all, mcp = [], []
    for name, frames in spec["anims"].items():
        imgs = []
        for i, ops in enumerate(frames):
            g = [r[:] for r in base]
            log = []
            PARTS.clear()
            apply(g, ops, sets, log, base)
            p = os.path.join(out, f"{name}_{i}.txt")
            write_plan(p, pal, g)
            im = to_img(pal, g); imgs.append(im); frames_all.append((name, i, im, g))
            r = subprocess.run([sys.executable, os.path.join(HERE, "lint.py"), p], capture_output=True, text=True)
            print(r.stdout.strip().replace(p, f"{name}_{i}"))
            if "--mcp" in sys.argv:
                fno = len(frames_all)
                mid = [r_[:] for r_ in base]
                apply(mid, log, {})
                cands = [(sum(g[y][x] != mid[y][x] for y in range(len(g)) for x in range(len(g[0]))) + 60 * len(log), 1, log, mid)]
                for k, (_n, _i, _im, prev) in enumerate(frames_all[:-1]):
                    d = sum(g[y][x] != prev[y][x] for y in range(len(g)) for x in range(len(g[0])))
                    cands.append((d, k + 1, [], prev))
                _c, src, steps, mid = min(cands, key=lambda c: c[0])
                draw = []
                for y in range(len(g)):
                    for x in range(len(g[0])):
                        if g[y][x] != mid[y][x]:
                            c = g[y][x]
                            draw.append({"x": x, "y": y, "color": pal[c] if c in pal else "#00000000"})
                chunks = [draw[k:k + 700] for k in range(0, len(draw), 700)]
                for ci, ch in enumerate(chunks):
                    json.dump(ch, open(os.path.join(out, f"{name}_{i}_d{ci}.json"), "w"), separators=(",", ":"))
                mcp.append({"frame": f"{name}_{i}", "aseprite_frame": fno, "src": src, "steps": steps, "draw": len(draw), "chunks": len(chunks)})
        s = 4
        strip = Image.new("RGBA", (96 * len(imgs) * s + (len(imgs) - 1) * 8, 96 * s), (243, 241, 238, 255))
        for i, im in enumerate(imgs):
            t = Image.new("RGBA", im.size, bg); t.alpha_composite(im)
            strip.paste(t.resize((96 * s, 96 * s), Image.NEAREST), (i * (96 * s + 8), 0))
        strip.save(os.path.join(out, f"strip_{name}.png"))
        gif = []
        for im in imgs:
            t = Image.new("RGBA", im.size, bg); t.alpha_composite(im)
            gif.append(t.resize((288, 288), Image.NEAREST).convert("P", palette=Image.ADAPTIVE))
        ms = spec.get("ms", {}).get(name, 180)
        gif[0].save(os.path.join(out, f"{name}.gif"), save_all=True, append_images=gif[1:], duration=ms, loop=0)
    if mcp:
        json.dump(mcp, open(os.path.join(out, "mcp.json"), "w"), indent=1)
        for m in mcp:
            print(m["frame"], "frame", m["aseprite_frame"], "from", m["src"], "steps", len(m["steps"]), "draw", m["draw"], "chunks", m["chunks"])


if __name__ == "__main__":
    main()
