"""Raid boss colour versions (owner decision: "Color script, yeah, do it as a script", 2026-12-13).
Recolours the existing hand-drawn sheets only, swapping exactly the colours below. Run from podcast-studio:
raid_variants.py stack <boss> <out.png>          the 4 sheets stacked (idle, attack, hit, faint), 576 wide, for import into Aseprite
raid_variants.py swaps <boss> <version>          the palette swaps for that version (from the raid chat's brief)
raid_variants.py split <boss> <version> <export.png>   cut an Aseprite export back into web/game-art/boss/<boss>/<version>/*.png
raid_variants.py check <boss> <version>          each output must equal the original with exactly the brief's swaps applied
raid_variants.py sheet <out.png>                 contact sheet of every boss, today's colours plus the 3 versions, on grass"""
import os, sys
from PIL import Image
ROOT = "web/game-art/boss"
ANIMS = ["idle", "attack", "hit", "faint"]
SW = {
 "marid": {
  "thunderhead": "323353>3e3546 484a77>625565 4d65b4>7f708a 4d9be6>9babb2 8fd3ff>c7dcd0 0b8a8f>f79617 0eaf9b>f9c22b",
  "seaglass": "323353>0b5e65 484a77>0b8a8f 4d65b4>0eaf9b 4d9be6>30e1b9 8fd3ff>8ff8e2 0b8a8f>4d65b4 0eaf9b>4d9be6",
  "nightbottle": "323353>45293f 484a77>6b3e75 4d65b4>905ea9 4d9be6>a884f3 8fd3ff>eaaded"},
 "ifrit": {
  "blueflame": "fb6b1d>4d65b4 f79617>4d9be6 f9c22b>8fd3ff 6e2727>323353 cd683d>484a77 ea4f36>4d65b4 f57d4a>4d9be6",
  "ghostflame": "fb6b1d>239063 f79617>1ebc73 f9c22b>91db69 6e2727>165a4c cd683d>239063 ea4f36>239063 f57d4a>1ebc73",
  "whitehot": "fb6b1d>f9c22b f79617>fbff86 f9c22b>ffffff 6e2727>9e4539 ea4f36>fbb954 f57d4a>fbff86"},
 "silat": {
  "autumn": "45293f>4c3e24 6b3e75>9e4539 905ea9>cd683d 694f62>6e2727 374e4a>4c3e24 547e64>676633 92a984>a2a947",
  "moonlit": "45293f>323353 6b3e75>484a77 905ea9>4d65b4 694f62>3e3546 374e4a>625565 547e64>7f708a 92a984>c7dcd0",
  "rosethorn": "45293f>753c54 6b3e75>a24b6f 905ea9>cf657f 694f62>831c5d"},
 "nasnas": {
  "ashen": "966c6c>7f708a ab947a>9babb2 694f62>625565 4c3e24>3e3546 676633>625565 6e2727>45293f",
  "desert": "966c6c>cd683d ab947a>e6904e 694f62>9e4539 4c3e24>6e2727 676633>9e4539",
  "drowned": "966c6c>0b8a8f ab947a>0eaf9b 694f62>0b5e65 4c3e24>165a4c 676633>0b5e65 6e2727>374e4a"}}


def swaps(boss, ver):
    return {a: b for a, b in (p.split(">") for p in SW[boss][ver].split())}


def hx(p):
    return "%02x%02x%02x" % p[:3]


def sheets(boss):
    return [Image.open("%s/%s/%s.png" % (ROOT, boss, a)).convert("RGBA") for a in ANIMS]


cmd = sys.argv[1]
if cmd == "stack":
    sh = sheets(sys.argv[2])
    im = Image.new("RGBA", (max(s.width for s in sh), sum(s.height for s in sh)), (0, 0, 0, 0))
    y = 0
    for s in sh:
        im.paste(s, (0, y))
        y += s.height
    im.save(sys.argv[3])
    cols = sorted({hx(p) for p in im.getdata() if p[3]})
    semi = sum(1 for p in im.getdata() if 0 < p[3] < 255)
    print(im.size, len(cols), "colours, semi-transparent px:", semi)
    print(" ".join(cols))
elif cmd == "swaps":
    print(SW[sys.argv[2]][sys.argv[3]])
elif cmd == "split":
    boss, ver, ex = sys.argv[2:5]
    big = Image.open(ex).convert("RGBA")
    os.makedirs("%s/%s/%s" % (ROOT, boss, ver), exist_ok=True)
    y = 0
    for a, s in zip(ANIMS, sheets(boss)):
        big.crop((0, y, s.width, y + s.height)).save("%s/%s/%s/%s.png" % (ROOT, boss, ver, a))
        y += s.height
    print("split", boss, ver)
elif cmd == "make":
    boss, ver = sys.argv[2:4]
    m = swaps(boss, ver)
    os.makedirs("%s/%s/%s" % (ROOT, boss, ver), exist_ok=True)
    for a, sh in zip(ANIMS, sheets(boss)):
        out = sh.copy()
        px = out.load()
        for y in range(out.height):
            for x in range(out.width):
                q = px[x, y]
                if q[3] and hx(q) in m:
                    c = m[hx(q)]
                    px[x, y] = (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), q[3])
        out.save("%s/%s/%s/%s.png" % (ROOT, boss, ver, a), optimize=True)
    print("made", boss, ver)
elif cmd == "check":
    boss, ver = sys.argv[2:4]
    m = swaps(boss, ver)
    bad = 0
    for a, s in zip(ANIMS, sheets(boss)):
        o = Image.open("%s/%s/%s/%s.png" % (ROOT, boss, ver, a)).convert("RGBA")
        assert o.size == s.size, (a, o.size, s.size)
        for p, q in zip(s.getdata(), o.getdata()):
            if p[3] == 0:
                bad += q[3] != 0
                continue
            want = m.get(hx(p), hx(p))
            bad += (hx(q) != want or q[3] != p[3])
    print(boss, ver, "off", bad)
elif cmd == "sheet":
    rows = []
    for boss in SW:
        for ver in [None] + list(SW[boss]):
            path = "%s/%s/%s.png" % (ROOT, boss, "idle") if ver is None else "%s/%s/%s/idle.png" % (ROOT, boss, ver)
            ap = path.replace("idle.png", "attack.png")
            if os.path.exists(path):
                rows.append((Image.open(path).convert("RGBA").crop((0, 0, 96, 96)),
                             Image.open(ap).convert("RGBA").crop((288, 0, 384, 96))))
    im = Image.new("RGBA", (4 * 200, 8 * 100), (42, 106, 60, 255))
    for i, (r, a) in enumerate(rows):
        x, y = (i % 4) * 200, (i // 4) * 200
        im.paste((42, 106, 60, 255), (x, y, x + 200, y + 100))
        im.paste((38, 30, 44, 255), (x, y + 100, x + 200, y + 200))
        for yy in (y, y + 100):
            im.alpha_composite(r, (x + 2, yy + 2))
            im.alpha_composite(a, (x + 100, yy + 2))
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(sys.argv[2])
