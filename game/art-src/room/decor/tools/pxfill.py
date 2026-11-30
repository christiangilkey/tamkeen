# pixels of a plan minus those a filled rectangle already covers: argv plan, then rects as x,y,w,h,char
import sys, json
sys.path.insert(0, r'C:/Users/chris/AppData/Local/Temp/claude/271d8cf3fe8f3b9b/149ebe47-7e5f-47cc-b555-4aa0cdac8d92/scratchpad')
from plan import load
size, pal, rows = load(sys.argv[1])
rects = [r.split(",") for r in sys.argv[2:]]
def covered(x, y, c):
    for rx, ry, rw, rh, rc in rects:
        rx, ry, rw, rh = int(rx), int(ry), int(rw), int(rh)
        if rx <= x < rx + rw and ry <= y < ry + rh and c == rc:
            return True
    return False
px = [{"x": x, "y": y, "color": pal[c]} for y, r in enumerate(rows) for x, c in enumerate(r)
      if c not in ".S" and not covered(x, y, c)]
# the rectangles must lie wholly inside the shape (no '.' or S under them)
for rx, ry, rw, rh, rc in rects:
    for y in range(int(ry), int(ry) + int(rh)):
        for x in range(int(rx), int(rx) + int(rw)):
            assert rows[y][x] not in ".S", (x, y)
print(len(px), file=sys.stderr); print(json.dumps(px, separators=(",", ":")))
