import sys, json
sys.path.insert(0, r'C:/Users/chris/AppData/Local/Temp/claude/271d8cf3fe8f3b9b/149ebe47-7e5f-47cc-b555-4aa0cdac8d92/scratchpad')
from plan import load
size, pal, rows = load(sys.argv[1])
want = sys.argv[2]  # body | shadow
lo, hi = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 9999)
px = [{"x": x, "y": y, "color": pal[c]} for y, r in enumerate(rows) for x, c in enumerate(r)
      if c != "." and ((c == "S") == (want == "shadow")) and lo <= y < hi]
print(len(px), file=sys.stderr)
print(json.dumps(px, separators=(",", ":")))
