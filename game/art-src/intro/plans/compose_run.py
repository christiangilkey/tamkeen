# Puts together the hand-drawn pieces of the Muffle's run (villager1_run.txt): each frame starts from one of its own
# walking frames (web/game-art/muffle/villager1.png, frames 4 and 5, copied a pixel forward) and gets the legs, the
# bobble and the bob placed by hand below. This only pastes the hand-written stamps; it invents no pixels.
#   python compose_run.py > villager1_run.txt
from PIL import Image

PAL = {"#221a34": "A", "#5e4ea0": "B", "#3e2e6e": "C", "#8a7ad0": "D", "#b4a8ec": "E", "#ffe680": "F", "#fff8c8": "G",
       "#0e0c26": "H", "#c08a28": "I", "#8a86c8": "J", "#ff8ab0": "K", "#ecf0ff": "L", "#b8c0e0": "M", "#2a1e2e": "N",
       "#4a3448": "O", "#6a4c62": "P"}
SRC = Image.open("web/game-art/muffle/villager1.png").convert("RGBA")


def base(frame, down):
    """The walking frame's cloak and hood (rows 0-30), a pixel forward and `down` pixels lower."""
    rows = [["."] * 40 for _ in range(40)]
    for y in range(31):
        for x in range(39):
            p = SRC.getpixel((frame * 40 + x, y))
            if p[3]:
                rows[y + down][x + 1] = PAL["#%02x%02x%02x" % p[:3]]
    return rows


def expand(spec):
    out, x = {}, 0
    for tok in spec.split():
        if tok.startswith("@"):
            x = int(tok[1:])
            continue
        n = int(tok[:-1]) if len(tok) > 1 else 1
        for _ in range(n):
            out[x] = tok[-1]
            x += 1
    return out


def stamp(rows, y0, specs):
    """Hand-written rows ("@x A 2N A ..."); "_" erases a pixel."""
    for i, spec in enumerate(specs):
        for x, c in expand(spec).items():
            rows[y0 + i][x] = "." if c == "_" else c


# --- the legs, by hand (side on, facing right; N the far leg, O/P the near one, A the outline) ---
STRIDE = [  # far leg back, near leg reaching forward: under the hem at row 31 (the body a pixel down)
    "@15 A 2N A @23 A O P A",
    "@14 A 2N A @24 A 2O P A",
    "@12 A 3N A @25 A 3O P A",
    "@11 A 3N A @26 A 4O A",
    "@11 4A @27 5A",
]
STRIDE_SWAP = [  # the other step: near leg back, far leg forward
    "@15 A 2O A @23 A 2N A",
    "@14 A O P A @24 A 3N A",
    "@12 A 2O P A @25 A 4N A",
    "@11 A 2O P A @26 A 4N A",
    "@11 4A @27 5A",
]
TUCKED = [  # in the air between steps: the near leg kicked up behind, the far one under it (hem at row 30)
    "@15 A 2O A @21 A 2N A",
    "@13 A 2O P A @21 A 2N A",
    "@12 A 2O P A @20 A 3N A",
    "@12 5A @20 5A",
]
BOBBLE_UP = [  # its hood's bobble flies up a pixel (rows 6-11, the tail's end)
    "@5 A 2F A",
    "@4 A 3F G A",
    "@4 A 4F A",
    "@5 _ A I F A",
    "@5 _ 2A _ _",
    "@6 _ _",
]

frames = []
a = base(4, 1); stamp(a, 32, STRIDE); frames.append(a)
b = base(5, 0); stamp(b, 31, TUCKED); stamp(b, 6, BOBBLE_UP); frames.append(b)
c = base(4, 1); stamp(c, 32, STRIDE_SWAP); frames.append(c)

print("# villager1_run: the door Muffle running off (3 frames of 40 x 40, played A B C B), planned by hand")
print("SIZE 120 40")
for ch, hx in sorted(((v, k) for k, v in PAL.items())):
    print(f"{ch}={hx}")
for y in range(40):
    print("".join("".join(f[y]) for f in frames))
