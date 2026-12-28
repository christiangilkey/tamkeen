# The same job as draw.py in ONE start of command-line Aseprite, without add-ons (an empty user folder), so no window is left stuck.
# Run from podcast-studio: python .../draw_batch.py ASEPRITE_EXE EMPTY_FOLDER name [name ...]
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import mistmere as M
from draw import folder
def main(exe, empty, only):
    todo, out = [], []
    for n, (im, _) in M.build().items():
        name = n.split('/')[-1]
        if name not in only: continue
        cs = M.cells(n, im); png = os.path.abspath(folder(n) + name + '.png').replace(chr(92), '/')
        src = os.path.abspath('game/art-src/adventure/%s.aseprite' % name).replace(chr(92), '/')
        out.append('sprite %d %d %d %d %s %s' % (*cs[0].size, len(cs), 200 if len(cs) > 1 else 100, src, png))
        for f, c in enumerate(cs): out += ['%d %d %d %02x%02x%02x%02x' % (f + 1, x, y, *c.getpixel((x, y))) for y in range(c.height) for x in range(c.width) if c.getpixel((x, y))[3]]
        out.append('end'); todo.append((name, png, im))
    os.makedirs(empty, exist_ok=True); lst = os.path.join(empty, '..', 'draw_list.txt'); open(lst, 'w', newline='\n').write('\n'.join(out) + '\n')
    r = subprocess.run([exe, '--batch', '--script-param', 'list=' + os.path.abspath(lst), '--script', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'draw.lua')],
                       env={**os.environ, 'ASEPRITE_USER_FOLDER': os.path.abspath(empty)}, capture_output=True, text=True, timeout=100)
    print('aseprite', r.returncode, r.stdout[-600:], r.stderr[-600:])
    for name, png, im in todo:
        got = Image.open(png).convert('RGBA')
        print(name, got.size, 'pixels off the plan:', sum(a != b for a, b in zip(got.get_flattened_data(), im.get_flattened_data()) if a[3] or b[3]) if got.size == im.size else 'SIZE')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3:])
