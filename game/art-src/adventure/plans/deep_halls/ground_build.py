# The square grounds through Aseprite: ground_paint.py's sheets become <id>.aseprite and <id>_fill.aseprite, exported and
# checked pixel by pixel before they go to the game.   python .../ground_build.py ASEPRITE_EXE WORKDIR [ground ...]
import os, subprocess, sys
from PIL import Image
import ground_paint as G
exe, work = sys.argv[1:3]
for g in sys.argv[3:] or G.P.GROUNDS:
    for suffix, im in zip(('', '_fill'), G.paint(g)):
        name = g + suffix; pic = os.path.join(work, name + '.png'); im.save(pic)
        ase = 'game/art-src/adventure/' + name + '.aseprite'; out = os.path.join(work, 'export_' + name + '.png')
        quiet = dict(stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        subprocess.run([exe, '-b', pic, '--save-as', ase], **quiet); subprocess.run([exe, '-b', ase, '--save-as', out], **quiet)
        got = Image.open(out).convert('RGBA')
        off = sum(a != b and (a[3] or b[3]) > 0 for a, b in zip(got.getdata(), im.getdata())) if got.size == im.size else -1
        print(name, got.size, 'pixels off the plan:', off)
        if off == 0: got.save('web/game-art/battle/terrain/' + name + '.png')
