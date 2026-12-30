"""The cracks of the skin for beating the final boss (web/js/game/glass.js): for each creature drawn afresh, grown and baby, a few
thin lines from its heart out along its body, on its standing drawing (the pixels skinmap.py numbers), worked out once and kept in
web/js/game/glasscracks.js. Run it again when a creature's drawing changes: python tools/game_art/glass_cracks.py
A tree, never a net: every line leaves the heart or another line and none closes a ring; none comes near an eye."""
import heapq, math, random, re
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "web/game-art/creature/beast/new"
JS = (ROOT / "web/js/game/skins.js").read_text(encoding="utf8")
PAL = " ".join(re.findall(r'"([0-9a-f ]{50,})"', JS[JS.index("export const PALETTE"):JS.index('.split(" ")')])).split()[:64]
AT = {tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)): i for i, c in enumerate(PAL)}
N8 = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]
B36 = "0123456789abcdefghijklmnopqrstuvwxyz"
SRC = (ROOT / "web/js/game/beasts_new.js").read_text(encoding="utf8")


def cell_of(kind, baby):
    s = SRC[re.search(rf"^  {kind}: \{{", SRC, re.M).start():]
    if baby:
        s = s[s.index("young: {"):]
    return [int(v) for v in re.search(r"cell: \[([-\d, ]+)\]", s).group(1).split(",")][:2], \
        {k: [int(v) for v in re.search(rf"{k}: \[(\d+), (\d+)", s).groups()] for k in ("neck", "back")}


def standing(kind, baby):
    """{(x, y): role} of the standing drawing."""
    (cw, ch), socks = cell_of(kind, baby)
    im = Image.open(ART / kind / ("hatchling" if baby else "") / "idle_skin.png").convert("RGBA")
    h = im.height // 3
    px, out = im.load(), {}
    for y in range(ch):
        for x in range(cw):
            if not px[x, y][3]:
                continue
            a, b, v = (AT[px[x, y + layer * h][:3]] for layer in range(3))
            out[(a, b)] = (v >> 3) if v < 40 else ((v - 40) >> 3) + 1
    return out, socks


def tree(kind, baby):
    roles, socks = standing(kind, baby)
    rnd = random.Random(f"{kind}{baby}7")
    body = {p for p, r in roles.items() if r not in (0, 4)}
    eyes = [p for p, r in roles.items() if r == 4]
    off = 4 if baby else 6
    free = {p for p in roles if roles[p] != 4 and all(math.dist(p, e) > off for e in eyes)}
    depth, ring = {}, {p for p in roles if any((p[0] + a, p[1] + b) not in roles for a, b in N8[:4])}
    d = 0
    while ring:
        for p in ring:
            depth[p] = d
        ring = {(p[0] + a, p[1] + b) for p in ring for a, b in N8[:4] if (p[0] + a, p[1] + b) in roles and (p[0] + a, p[1] + b) not in depth}
        d += 1
    want = (0.45 * socks["neck"][0] + 0.55 * socks["back"][0], 0.45 * socks["neck"][1] + 0.55 * socks["back"][1] + (2 if baby else 4))
    heart = min((p for p in free if p in body), key=lambda p: math.dist(p, want) - min(depth[p], 6) * 1.6)
    lump, close = {}, set()  # (close: beside a drawn line, where no other may run)
    def cost(p):  # (lumpy, so a line turns in short straight runs; dear along the edge and on a drawn line)
        k = (p[0] // 3, p[1] // 3)
        lump.setdefault(k, rnd.choice([1, 1.6, 3.2, 4.5]))
        return lump[k] + (5 if depth[p] <= 1 else 1.2 if depth[p] == 2 else 0) + (1.5 if roles[p] == 0 else 0) + (6 if p in close else 0)
    def ways(starts):
        far, frm, q = {s: 0 for s in starts}, {}, [(0, s) for s in starts]
        heapq.heapify(q)
        while q:
            c, p = heapq.heappop(q)
            if c > far[p]:
                continue
            for a, b in N8:
                n = (p[0] + a, p[1] + b)
                if n in free:
                    e = c + cost(n) * math.hypot(a, b)
                    if e < far.get(n, 1e9):
                        far[n], frm[n] = e, p
                        heapq.heappush(q, (e, n))
        return far, frm
    steps = {heart: 0}
    lines = []
    size = math.sqrt(len(roles))
    budget = round(size * (1.2 if baby else 1.5))
    for turn in range(3 if baby else 4):
        far, frm = ways(list(steps))
        # the next line goes to the part of the body furthest from every line so far, and stops short of it
        def alone(p):
            return min(math.dist(p, s) for s in steps)
        goals = [p for p in far if p in body and depth[p] >= 1]
        if not goals:
            break
        goal = max(goals, key=lambda p: alone(p) + min(depth[p], 3))
        if alone(goal) < size * 0.2:
            break
        path = [goal]
        while path[-1] in frm:
            path.append(frm[path[-1]])
        path.reverse()
        path = path[:max(3, round(len(path) * (0.86 if turn < 3 else 0.7)))]
        # (no corners two pixels thick: a step that can be cut across is)
        thin = [path[0]]
        for i, p in enumerate(path[1:], 1):
            if i + 1 < len(path) and max(abs(path[i + 1][0] - thin[-1][0]), abs(path[i + 1][1] - thin[-1][1])) <= 1:
                continue
            thin.append(p)
        if sum(map(len, lines)) + len(thin) > budget and lines:
            thin = thin[:max(0, budget - sum(map(len, lines)))]
        if len(thin) < 4:
            break
        s0 = steps[thin[0]]
        for i, p in enumerate(thin):
            steps.setdefault(p, s0 + i)
        lines.append((s0, thin))
        close |= {(x + a, y + b) for x, y in thin for a in range(-3, 4) for b in range(-3, 4)}
    return lines


def main():
    rows = []
    for d in sorted(p.name for p in ART.iterdir() if p.is_dir()):
        for baby in (False, True):
            if baby and not (ART / d / "hatchling").is_dir():
                continue
            lines = tree(d, baby)
            rows.append(f'  "new/{d}{"/s" if baby else ""}": "' + " ".join(B36[s0 // 36] + B36[s0 % 36] + "".join(
                B36[x // 36] + B36[x % 36] + B36[y // 36] + B36[y % 36] for x, y in pts) for s0, pts in lines) + '",')
            print(d, baby, [len(p) for _, p in lines])
    (ROOT / "web/js/game/glasscracks.js").write_text(
        "// Made by tools/game_art/glass_cracks.py: don't edit by hand. The cracks of the skin for beating the final boss (glass.js), by the\n"
        "// drawing's key (render.js drawingOf): each line, how far from the heart it begins and then its points on the standing drawing,\n"
        "// x and y, two characters each in base 36.\nexport const CRACKS = {\n" + "\n".join(rows) + "\n};\n", encoding="utf8", newline="\n")


if __name__ == "__main__":
    main()
