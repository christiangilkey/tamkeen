"""High pass's frosted trees (the owner, 2026-12-23: "the trees need to be frosted trees ... I want like new assets"),
drawn to game/ART-STYLE.md by the asset chat. The owner approved the first six the same day and asked for them
"twice as big" in the game, so each is drawn again here at the new size (adventure-canyon-art-brief.md (a)).

Same method as props_v2.py: each picture is typed by hand as a part map, one letter a part (each bough tier's
needles, the snow lying on the boughs, the shaded snow under an overhang, the rime on the edges and tips, bark,
icicles, the dark under the boughs), shaded by foes_v2.frame (Resurrect 64 only, light from the top left, flecks,
one #2e222f outline outside only), with the soft ground shadow (#2e222f at alpha 110, an ellipse to the lower
right). A picture is typed as layers, back first; a layer line is "y x0 runs", runs like "3s" (three snow) or "."
(see-through). Only the hoarfrost tree's twigs are typed as lines (points and thickness), its rime coat laid on
their upper side. Writes plans/<name>_1.txt, which the Aseprite drawing (through the MCP) must match pixel for pixel,
and preview/frost_trees.png.

The brief's rules, checked in build(): the trunk and the drift at the foot stay inside the footprint in the bottom
16 px; the boughs start about 20 px above the foot (the buried fir's reach the ground); the shadow stays in the cell.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/frost_trees.py
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from foes_v2 import HERE, R64, frame  # noqa: E402

SHADOW = "#2e222f6e"

# Ramps, darkest first, all Resurrect 64: cold blue-green needles, violet-shaded snow, icy rime, grey-brown bark
NEEDLE = "323353 313638 165a4c 0b5e65 239063 547e64"
SNOW = "484a77 7f708a c7dcd0 ffffff ffffff"
RIME = "4d65b4 4d9be6 8fd3ff c7dcd0 ffffff"
BARK = "45293f 694f62 966c6c ab947a"
WOOD = "694f62 966c6c ab947a c7dcd0"
EARTH = "3e3546 625565 7f708a 9babb2"
TIERS = "abceghjlm"

PARTS = dict(
    **{ch: (NEEDLE, 3, 1.2, 0.7) for ch in TIERS}, d=(NEEDLE, 1, 0.8, 0.6), s=(SNOW, 3, 1.0, 0.3),
    S=(SNOW, 2, 0.6, 0.3), f=(RIME, 3, 0.8, 0.4), t=(BARK, 2, 1.0, 0.8), r=(WOOD, 2, 1.0, 0.5),
    u=(EARTH, 2, 1.0, 0.8), k="#966c6c", K="#45293f", i="#8fd3ff", I="#ffffff",
)
ORDER = "iIsSf" + TIERS + "dkKrut"                                         # front to back (cast shade)


def write_plan(name, grid, title):
    colours = sorted({c for r in grid for c in r if c})
    off = [c for c in colours if c[1:7] not in R64 or (len(c) > 7 and c != SHADOW)]
    assert not off, (name, off)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {c: letters[i] for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {len(grid[0])} {len(grid)}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in grid]
    (HERE / "plans" / f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(colours)


def lay(g, layer):
    """Puts one typed layer over the grid g (a list of lists): lines "y x0 runs"."""
    W, H = len(g[0]), len(g)
    for line in layer.strip().splitlines():
        y, x, runs = line.split()
        y, x = int(y), int(x)
        for n, ch in re.findall(r"(\d*)(\D)", runs):
            for _ in range(int(n or 1)):
                if ch != ".":
                    assert 0 <= x < W and 0 <= y < H, (line, x)
                    g[y][x] = ch
                x += 1
    return g


def typed(W, H, layers):
    g = [["."] * W for _ in range(H)]
    for layer in layers:
        lay(g, layer)
    return g


# ================================================================ prop_frost_pine: 64 x 128, the pass's everyday tree,
# footprint 2. A full fir in seven tiers, broad at the foot, each tier heavy with snow on its top, its bough tips
# bowed and furred with rime; the dark under the boughs; a grey-brown trunk frosted on its windward side, deep in a
# drift. The foot on row 121; the lowest tips on row 101.
PINE = [
    # trunk
    """
98 29 6t
99 29 6t
100 29 6t
101 29 6t
102 29 f5t
103 29 2f4t
104 29 f5t
105 29 6t
106 29 f5t
107 29 2f4t
108 29 2f4t
109 29 f5t
110 29 6t
111 29 f5t
112 29 2f4t
113 29 f5t
114 28 f6t
115 27 9t
116 26 11t
117 26 11t
""",
    # the drift at the foot
    """
114 28 s6.s
115 27 2s6.2s
116 25 4s6.4s
117 23 6s6.6s
118 21 8s2S2s2S8s
119 20 24s
120 19 f24sf
121 20 2S20s2S
""",
    # j, the lowest tier
    """
88 9 46S
89 8 48S
90 7 f4s15S10s15S4sf
91 7 f48sf
92 6 f6sI43sf
93 5 f52sf
94 5 f6s12j6s14j7s6jsf
95 4 f4s16j3s17j4s9jsf
96 3 f3s22j2d14j3s11jsf
97 3 f2s24j6d18j2s4jf
98 2 f2s22j10d19js3jf
99 2 2f8j2f9j3f10d3f9j2f10j2f
100 2 2f8.2f9.3f10.3f9.2f10.2f
101 3 f9.f10.i12.f11.i10.f
""",
    # h
    """
75 17 30S
76 16 32S
77 15 f3s11S6s10S2sf
78 14 f34sf
79 13 f4sI31sf
80 12 f38sf
81 11 f5s10h8s13h4sf
82 11 f4s14h4s15h3sf
83 10 f3s18hs16h4sf
84 9 f2s20h3d15h4sf
85 8 f2s21h6d14h3sf
86 7 fs22h8d13h2s2hf
87 6 f2s22h10d14h2sf
88 5 fs23h11d16hsf
89 4 f9h2f9h2f9d2f9h2f9h2f
90 4 f9.2f9.2f9.2f9.2f9.2f
91 5 f9.f10.f10.i10.f10.f
""",
    # g
    """
61 20 24S
62 19 26S
63 18 f2s10S5s9Sf
64 17 f28sf
65 16 f3sI26sf
66 16 f30sf
67 15 f4s9g6s9g4sf
68 14 f3s12g3s12g4sf
69 13 f3s14gs13g5sf
70 12 f2s17g3d12g4sf
71 11 f2s17g6d11g4sf
72 10 fs19g7d12g3sf
73 10 f2s18g8d12g2sf
74 9 fs20g9d13gsf
75 8 f21g10d15gf
76 7 2f7g2f8g2f10d2f7g2f6g2f
77 7 2f7.2f8.2f10.2f7.2f6.2f
78 8 f8.i9.f11.f8.i7.f
""",
    # e
    """
47 23 18S
48 22 20S
49 21 f2s7S3s7Ssf
50 21 f20sf
51 20 f2sI19sf
52 19 f24sf
53 18 f3s8e4s8e3sf
54 18 f2s10e3s9e2sf
55 17 f2s12es11e2sf
56 16 fs14e2d11e2sf
57 15 f2s13e5d10e2sf
58 15 fs14e6d10esf
59 14 fs15e7d10esf
60 13 f16e8d12ef
61 12 f16e9d13ef
62 11 2f5e2f7e2f8d2f6e2f4e2f
63 11 2f5.2f7.2f8.2f6.2f4.2f
64 12 f6.i8.f9.f7.i5.f
""",
    # c
    """
33 25 14S
34 24 16S
35 24 f2s4S2s4S2sf
36 23 f16sf
37 22 f3sI14sf
38 22 f18sf
39 21 f3s6c3s6c2sf
40 20 f2s9c2s8csf
41 20 fs10cs8c2sf
42 19 fs12c2d8csf
43 18 f2s11c4d8csf
44 18 fs12c5d7csf
45 17 fs13c6d7csf
46 16 f14c7d9cf
47 16 f13c8d9cf
48 15 2f4c2f5c2f6d2f4c2f3c2f
49 15 2f4.2f5.2f6.2f4.2f3.2f
50 16 f5.i6.f7.f5.f4.i
""",
    # b
    """
21 26 12S
22 26 f2s3Ss3Ssf
23 25 f3s6S3sf
24 24 f3sI10sf
25 24 f14sf
26 23 f3s5b2s5bsf
27 23 f2s7bs5bsf
28 22 fs9b2d5bsf
29 21 f2s9b3d5bsf
30 21 fs10b4d4bsf
31 20 fs11b5d5bf
32 20 f11b6d5bf
33 19 f11b7d6bf
34 19 2f4b2f2b8d2f3b3f
35 19 2f4.2f2.8.2f3.3f
36 20 f5.i10.f6.f
""",
    # a, the top
    """
2 31 f
3 31 s
4 31 2s
5 30 3s
6 30 3sa
7 29 f3sa
8 29 4s2a
9 28 f4s2a
10 28 f5s2a
11 27 2f2a2d2a2f
12 26 f2S6s2Sf
13 26 f10sf
14 25 f2sI9sf
15 25 f12sf
16 24 f3s4a2s4asf
17 24 f2s5as5asf
18 23 fs7a2d5asf
19 23 f7a4d5af
20 23 2f3a2f4d2f3a2f
21 23 2f3.2f4.2f3.2f
22 24 f4.f6.i3.f
""",
]


# ================================================================ prop_frost_spruce: 64 x 160, the tall one,
# footprint 2. A narrow spruce in eight tiers, its leader bent over by the wind; the tiers step out only a little, so
# it stands like a column of snow. The foot on row 153; the lowest tips on row 131.
SPRUCE = [
    # trunk
    """
130 29 6t
131 29 6t
132 29 6t
133 29 f5t
134 29 2f4t
135 29 f5t
136 29 6t
137 29 f5t
138 29 2f4t
139 29 2f4t
140 29 f5t
141 29 6t
142 29 f5t
143 29 2f4t
144 29 f5t
145 29 6t
146 28 f6t
147 27 9t
148 26 11t
149 26 11t
""",
    # the drift at the foot
    """
146 28 s6.s
147 27 2s6.2s
148 25 4s6.4s
149 22 7s6.7s
150 21 8s2S2s2S8s
151 19 26s
152 18 f26sf
153 20 2S20s2S
""",
    # l, the lowest tier
    """
111 16 32S
112 16 f30sf
113 15 f5s6S6s6S9sf
114 15 f32sf
115 15 f5sI26sf
116 14 f34sf
117 14 f5s9l4s10l6sf
118 14 f4s11l3s11l5sf
119 13 f3s13ls14l5sf
120 13 f3s13l3d12l5sf
121 13 f2s14l5d11l4sf
122 12 f2s15l6d11l4sf
123 12 fs16l7d13lsf
124 12 fs16l8d12lsf
125 12 f17l8d13lf
126 11 f2s15l9d13lsf
127 11 f17l10d13lf
128 11 f16l11d13lf
129 11 2f7l2f7l5d2f7l2f6l2f
130 11 2f7.2f7.5.2f7.2f6.2f
131 12 f8.i13.f8.i6.f
""",
    # j
    """
95 19 26S
96 19 f24sf
97 18 f4s5S6s5S6sf
98 18 f26sf
99 18 f6sI19sf
100 17 f28sf
101 17 f4s8j3s9j4sf
102 17 f3s10j2s9j4sf
103 16 f3s11j2d10j4sf
104 16 f2s12j4d10j2sf
105 16 fs13j5d10jsf
106 15 fs13j6d11jsf
107 15 f14j7d11jf
108 15 f2s12j7d10jsf
109 14 f14j8d12jf
110 14 f15j8d11jf
111 14 f14j9d11jf
112 14 2f6j2f6j4d2f6j2f4j2f
113 14 2f6.2f6.4.2f6.2f4.2f
114 15 f7.i10.f7.f5.f
""",
    # h
    """
80 21 22S
81 21 f20sf
82 20 f4s4S6s4S4sf
83 20 f22sf
84 20 f3sI18sf
85 19 f24sf
86 19 f4s7h2s8h3sf
87 19 f3s8hs9h3sf
88 18 f2s10h2d8h4sf
89 18 f2s10h4d8h2sf
90 18 fs11h5d8hsf
91 17 fs12h5d9hsf
92 17 f12h7d9hf
93 17 f13h7d8hf
94 16 f13h8d9hf
95 16 f12h9d9hf
96 16 2f6h2f5h3d2f5h2f3h2f
97 16 2f6.2f5.3.2f5.2f3.2f
98 17 f7.f9.i6.f4.f
""",
    # g
    """
65 23 18S
66 23 f16sf
67 22 f3s4S4s4S3sf
68 22 f18sf
69 22 f5sI12sf
70 21 f20sf
71 21 f3s6g2s6g3sf
72 21 f2s7gs8g2sf
73 20 f2s8g2d8g2sf
74 20 fs9g4d7gsf
75 20 fs9g5d6gsf
76 19 fs10g5d7gsf
77 19 f10g7d7gf
78 19 f11g6d7gf
79 18 f11g7d8gf
80 18 f10g8d8gf
81 18 2f5g2f4g3d2f4g2f2g2f
82 18 2f5.2f4.3.2f4.2f2.2f
83 19 i6.f8.f5.f3.i
""",
    # e
    """
50 25 14S
51 25 f12sf
52 24 f2s3S4s3S2sf
53 24 f14sf
54 24 f4sI9sf
55 23 f16sf
56 23 f3s4e3s4e2sf
57 23 f2s5es5e3sf
58 22 f2s6e2d6e2sf
59 22 fs7e4d5esf
60 22 fs7e5d4esf
61 21 fs8e5d5esf
62 21 f8e7d5ef
63 21 f9e6d5ef
64 20 f9e7d6ef
65 20 f8e8d6ef
66 20 2f4e2f3e4d2f4e3f
67 20 2f4.2f3.4.2f4.3f
68 21 f5.i8.f5.f
""",
    # c
    """
35 27 10S
36 27 f8sf
37 26 f10sf
38 26 f3sI6sf
39 26 f10sf
40 25 f3s3c2s3csf
41 25 f2s4cs4csf
42 25 fs5c2d3csf
43 24 fs6c2d4csf
44 24 f6c4d4cf
45 24 f6c5d3cf
46 23 fs6c5d3csf
47 23 f7c6d3cf
48 23 f6c7d3cf
49 22 f7c7d4cf
50 22 f6c8d4cf
51 22 2f3c2f2c4d2f2c3f
52 22 2f3.2f2.4.2f2.3f
53 23 f4.f7.i4.f
""",
    # b
    """
21 29 6S
22 29 f4sf
23 28 f6sf
24 28 f2sI3sf
25 28 f6sf
26 27 f2s2b2sbsf
27 27 fs3bs2bsf
28 27 fs3b2dbsf
29 26 fs4b2d2bsf
30 26 f5b3d2bf
31 26 f4b4d2bf
32 25 f5b4d3bf
33 25 f5b5d2bf
34 25 f4b6d2bf
35 24 f5b6d3bf
36 24 2f2b2f4d2f2b2f
37 24 2f2.2f4.2f2.2f
38 25 f3.i5.f2.f
""",
    # a, the top: the leader bent over by the wind
    """
2 38 f
3 37 sf
4 36 2s
5 35 2sa
6 34 3sa
7 33 f3sa
8 32 f4sa
9 31 f4s2a
10 30 f5s2a
11 29 2f2a2d2a2f
12 29 f2S2s2Sf
13 28 f8sf
14 28 f2sI5sf
15 28 f8sf
16 27 f2s3as3asf
17 27 fs4as4af
18 27 f4a2d4af
19 26 f4a4d4af
20 26 2f2a2f2d2f2a2f
21 26 2f2.2f2.2f2.2f
22 27 f3.f3.i3.f
""",
]


# ================================================================ prop_snow_ghost: 64 x 96, footprint 3. The buried
# fir: so deep in rime and snow that only glimpses of green show, its lowest boughs sweeping down to the snow on
# every side, and under them a dark hollow where the trunk shows. The foot on row 89.
GHOST = [
    # g, the lowest boughs swept down to the snow, and the dark hollow under them
    """
75 13 38S
76 12 40S
77 11 f6s9S4s9S5s7sf
78 10 f42sf
79 10 f8sI33sf
80 9 f8s5g7s4g6s4g10sf
81 9 f6s8g4s7g4s6g9sf
82 8 f5s9g2s2g10d5g10s4f
83 8 f4s9g2s16d4g11sf
84 8 f4s9g20d3g10sf
85 8 f5s8g20d4g9sf
86 8 f7s6g20d3g10sf
87 8 f9s4g20d5g8sf
88 8 f12sg20d2g11sf
89 8 f13s20S13sf
""",
    # the trunk, a glimpse of it in the hollow
    """
84 31 2t
85 31 2t
86 31 2t
87 30 4t
88 30 4t
""",
    # e, the skirt above them, its bough tips bowed
    """
63 17 30S
64 17 f28sf
65 16 f30sf
66 16 f4S9s4S10s3Sf
67 15 f32sf
68 15 f6sI25sf
69 14 f34sf
70 14 f9s4e8s3e10sf
71 13 f8s7e6s6e9sf
72 13 f6s9e4s9e8sf
73 12 f5s12e2d11e8sf
74 12 f4s13e4d10e7sf
75 11 2f2s2f6e2f5e4d2f6e2f3e2f2s2f
76 11 2f2.2f6.2f5.4.2f6.2f3.2f2.2f
77 12 f3.i9.f6.f9.i4.f3.f
""",
    # c
    """
43 20 24S
44 20 f22sf
45 19 f24sf
46 19 f4S6s5S6s3Sf
47 18 f26sf
48 18 f5sI20sf
49 17 f28sf
50 17 f28sf
51 16 f30sf
52 16 f9s3c18sf
53 15 f8s5c6s3c10sf
54 15 f7s7c4s5c9sf
55 15 f6s9c3s6c8sf
56 14 f6s10c2d8c3s4csf
57 14 f5s11c4d7c2s5cf
58 14 f4s12c5d7cs5cf
59 13 f4s13c6d7c2s4cf
60 13 f3s14c7d12cf
61 13 f2s15c8d11cf
62 12 f3s14c9d12cf
63 12 f2s15c9d12cf
64 12 2f5c2f6c2f6d2f5c2f6c2f
65 12 2f5.2f6.2f6.2f5.2f6.2f
66 13 f6.i7.f7.f6.i7.f
""",
    # b
    """
20 24 16S
21 24 f14sf
22 23 f16sf
23 23 f3S5s3S5sf
24 22 f18sf
25 22 f4sI13sf
26 21 f20sf
27 21 f20sf
28 20 f22sf
29 20 f8s2b12sf
30 20 f7s4b5s2b4sf
31 19 f7s5b4s4b4sf
32 19 f6s7b2s5b4sf
33 19 f5s8bs7b3sf
34 18 f6s5b3s4b4s3bsf
35 18 f5s6b2s2d3b4s3bsf
36 18 f4s8b4d3b3s3bsf
37 18 f3s9b5d4b2s3bf
38 17 f3s10b6d4bs3bsf
39 17 f2s11b7d5b2sbf
40 17 f2s11b8d7bf
41 17 fs12b8d7bf
42 17 f2s11b9d6bf
43 17 fs12b9d6bf
44 17 3f4b2f5b4d2f4b2f2b2f
45 17 3f4.2f5.4.2f4.2f2.2f
46 18 f6.i10.f5.f3.i
""",
    # a, the round top
    """
3 31 2s
4 30 4s
5 29 f5s
6 28 f6sf
7 28 f2sI4sf
8 27 f8sf
9 27 f9sf
10 26 f10sf
11 26 f4sa6sf
12 25 f12sf
13 25 f5s2a5sSf
14 24 f6s3a4s2Sf
15 24 f5s5a3s2Sf
16 23 f3s9a3s2f
17 23 f2s11a4sf
18 22 f2s12a3s2f
19 22 f6a2s5a3d2af
20 21 2f3a2f3a3d2f4a3f
21 21 2f3.2f3.3.2f4.3f
22 22 f4.f6.i5.f.f
""",
]


# ================================================================ prop_frost_sapling: 32 x 64, footprint 1. A young
# fir, now head high to a creature: three tiers, snow on each, a slim trunk in its own small drift. The foot on row
# 59; the lowest tips on row 40.
SAPLING = [
    # trunk
    """
38 14 4t
39 14 4t
40 14 4t
41 14 f3t
42 14 2f2t
43 14 f3t
44 14 4t
45 14 f3t
46 14 2f2t
47 14 f3t
48 14 4t
49 14 f3t
50 14 2f2t
51 14 f3t
52 14 4t
53 14 4t
54 13 f5t
55 13 6t
56 13 6t
""",
    # the drift
    """
53 13 s4.s
54 12 2s4.2s
55 10 3s6.3s
56 9 4s6.4s
57 9 5sS2sS5s
58 8 f14sf
59 9 S12sS
""",
    # c
    """
27 11 10S
28 10 12S
29 10 f10sf
30 9 f12sf
31 9 f3sI8sf
32 8 f14sf
33 8 f3s4c2s3c2sf
34 7 f2s6cs4c3sf
35 7 fs7c2d4c2sf
36 7 f7c4d5cf
37 6 f8c4d6cf
38 6 2f3c2f2c2d2f2c2fc2f
39 6 2f3.2f2.2.2f2.2f.2f
40 7 f4.f5.i3.f2.f
""",
    # b
    """
15 13 6S
16 13 f4sf
17 12 f6sf
18 12 f2sI3sf
19 11 f8sf
20 11 f2s2bs2bsf
21 11 fs3bd2bsf
22 10 fs4b2d2bsf
23 10 f4b3d3bf
24 10 f4b4d2bf
25 9 fs4b4d3bf
26 9 f5b4d3bf
27 9 2f2b2f2d2f2b2f
28 9 2f2.2f2.2f2.2f
29 10 f3.i3.f3.f
""",
    # a
    """
4 15 f
5 15 s
6 14 2s
7 14 3s
8 14 3sa
9 13 f3sa
10 13 4s2a
11 12 f4s2a
12 12 f2s4af
13 12 fs5af
14 11 2f2a2d2a2f
15 11 2f2.2f2.2f
16 12 f3.f2.f
""",
]


def _line(p, q):
    (x0, y0), (x1, y1) = p, q
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x1 > x0 else -1), (1 if y1 > y0 else -1)
    err, out = dx + dy, []
    while True:
        out.append((x0, y0))
        if (x0, y0) == (x1, y1):
            return out
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


# ================================================================ prop_hoarfrost_tree: 96 x 128, footprint 2. An old
# bare leaf tree in hoar frost: every limb and twig white-blue along its upper side, a frosted tuft at every twig's
# end, a lacy round crown, a few icicles, the trunk's root flare deep in a drift. Limbs and twigs typed as lines
# (points, thickness). The foot on row 121; the lowest limbs start about 25 px above it.
HOARFROST = dict(
    trunk=[((46, 121), (47, 96), (47, 78), (47, 64), 9, 5)],
    branches=[
        ([(44, 77), (36, 71), (30, 63), (22, 55), (18, 49), (12, 45)], 3),
        ([(46, 67), (40, 57), (36, 49), (30, 39), (28, 31), (24, 23)], 3),
        ([(48, 63), (50, 51), (48, 41), (46, 31), (46, 25), (48, 15)], 3),
        ([(50, 67), (56, 57), (60, 49), (66, 39), (68, 31), (72, 23)], 3),
        ([(52, 79), (60, 71), (66, 65), (74, 57), (80, 49), (86, 45)], 3),
        ([(44, 95), (34, 89), (28, 85)], 2),
        ([(52, 91), (62, 85), (68, 85)], 2),
        ([(20, 53), (16, 41)], 1), ([(32, 65), (28, 55)], 1), ([(28, 33), (20, 27)], 1), ([(36, 49), (32, 39)], 1),
        ([(46, 25), (40, 17)], 1), ([(48, 41), (56, 29)], 1), ([(60, 49), (62, 37)], 1), ([(68, 33), (78, 27)], 1),
        ([(76, 55), (80, 43)], 1), ([(64, 67), (72, 61), (80, 61)], 1), ([(24, 23), (22, 15)], 1),
        ([(72, 21), (74, 13)], 1), ([(12, 45), (8, 39)], 1), ([(86, 45), (89, 39)], 1), ([(40, 17), (38, 9)], 1),
        ([(56, 29), (58, 19)], 1),
        ([(30, 63), (24, 65), (20, 63)], 1), ([(22, 55), (14, 55)], 1), ([(30, 39), (24, 37), (20, 39)], 1),
        ([(28, 31), (32, 23)], 1), ([(46, 31), (40, 27)], 1), ([(48, 15), (52, 9)], 1), ([(48, 15), (44, 9)], 1),
        ([(50, 51), (54, 43)], 1), ([(56, 57), (62, 57)], 1), ([(66, 39), (72, 37)], 1), ([(68, 31), (66, 23)], 1),
        ([(72, 23), (78, 19)], 1), ([(80, 49), (86, 53)], 1), ([(34, 89), (30, 93)], 1), ([(62, 85), (66, 91)], 1),
        # the lace: the last twigs, out to the round of the crown
        ([(12, 45), (6, 47)], 1), ([(16, 41), (12, 35)], 1), ([(16, 41), (20, 35)], 1), ([(20, 27), (14, 25)], 1),
        ([(20, 27), (18, 21)], 1), ([(22, 15), (18, 13)], 1), ([(22, 15), (26, 9)], 1), ([(24, 23), (18, 19)], 1),
        ([(38, 9), (34, 5)], 1), ([(38, 9), (42, 5)], 1), ([(52, 9), (56, 5)], 1), ([(44, 9), (42, 4)], 1),
        ([(58, 19), (64, 15)], 1), ([(58, 19), (56, 13)], 1), ([(74, 13), (80, 11)], 1), ([(74, 13), (72, 7)], 1),
        ([(78, 19), (84, 17)], 1), ([(78, 27), (84, 25)], 1), ([(78, 27), (82, 33)], 1), ([(80, 43), (86, 37)], 1),
        ([(89, 39), (90, 33)], 1), ([(86, 53), (90, 57)], 1), ([(80, 61), (86, 63)], 1), ([(72, 37), (78, 35)], 1),
        ([(62, 37), (66, 31)], 1), ([(54, 43), (58, 39)], 1), ([(32, 23), (36, 17)], 1), ([(14, 55), (10, 59)], 1),
        ([(20, 63), (16, 67)], 1), ([(20, 39), (14, 41)], 1),
    ],
    icicles=[(30, 87, 3), (64, 87, 5), (34, 67, 3), (68, 69, 4), (22, 55, 2), (40, 59, 3), (56, 59, 2), (76, 59, 3)],
    foot="""
115 40 2t9.2t
116 38 4t9.4t
117 36 s5t9.4ts
118 34 7s9.7s
119 33 8s2S7s2S8s
120 32 f28sf
121 33 2S24s2S
""",
)


def hoarfrost(W, H, t):
    g = [["."] * W for _ in range(H)]

    def put(x, y, ch, only_empty=False):
        if 0 <= x < W and 0 <= y < H and (not only_empty or g[y][x] == "."):
            g[y][x] = ch
    for p0, p1, p2, p3, w0, w1 in t["trunk"]:
        path = _line(p0, p1)[:-1] + _line(p1, p2)[:-1] + _line(p2, p3)
        for i, (x, y) in enumerate(path):
            w = round(w0 + (w1 - w0) * i / max(1, len(path) - 1))
            for dx in range(-(w // 2), w - w // 2):
                put(x + dx, y, "t")
    tips = []
    for pts, w in t["branches"]:
        path = []
        for a, b in zip(pts, pts[1:]):
            path += _line(a, b)[:-1]
        path.append(pts[-1])
        for i, (x, y) in enumerate(path):
            ww = w if i < len(path) * 0.6 else max(1, w - 1)
            for dx in range(ww):
                put(x + dx, y, "t")
        tips.append(pts[-1])
    bark = [(x, y) for y in range(H) for x in range(W) if g[y][x] == "t"]
    for x, y in bark:                                                # the rime coat on the upper side, 2 px deep
        put(x, y - 1, "f", True)
        put(x - 1, y - 1, "f", True)
        if (x * 3 + y) % 4:
            put(x, y - 2, "s", True)
    for x, y in tips:                                                # a small frosted tuft at every twig's end
        for dx, dy in ((0, -1), (-1, -1), (1, -1), (-1, 0)):
            put(x + dx, y + dy, "s", True)
    for y in range(66, 115):                                         # frost up the trunk's windward side
        xs = [x for x in range(40, 56) if g[y][x] == "t"]
        if xs and y % 5 not in (1, 3):
            g[y][xs[0]] = "f"
            if y % 5 == 0:
                g[y][xs[0] + 1] = "f"
    for x, y, n in t["icicles"]:
        for k in range(1, n + 1):
            put(x, y + k, "i", True)
    return lay(g, t["foot"])


# ================================================================ prop_frost_log: 96 x 64, footprint 4. A fallen fir
# lying across the snow, torn up by the roots: at its left end the slab of frozen earth it pulled out of the ground,
# standing on edge, snow on its top and roots splayed out of it; along the trunk a thick lumpy cap of snow dripping
# down the bark, two broken stubs, the pale broken wood at the far end, a few icicles. Breaks (wood).
# Its underside on row 55, the slab's foot on row 56.
LOG = [
    # the roots splayed out of the slab (it covers where they start)
    """
12 17 f
13 17 t
14 18 t
15 18 t
16 19 t
17 19 t
18 20 t
19 20 t
20 26 t
21 7 f
22 8 tf
23 9 2tf
24 10 2tf
25 11 3tf
26 13 2t2f
27 14 3tf
28 16 2t
16 30 t
17 29 t
18 28 t
19 27 t
24 33 f
25 32 t
26 31 t
27 30 t
33 9 2f3.3f
34 7 11t
35 6 3t
36 5 2t
37 4 f
37 15 2f
38 12 3f3t
39 10 2f3t
40 10 2t
""",
    # the trunk
    """
42 30 46t
43 28 49t2r
44 27 50t3r
45 27 10t6K24t5K5t3r
46 27 51t2r
47 27 30t7K13t3r
48 27 5t5K26t6K8t3r
49 27 51t2r
50 27 18t8K22t2r
51 27 40t5K5t3r
52 27 12t6K32t3r
53 28 24t7K17t3r
54 29 47t2r
55 31 44t
""",
    # the two stubs, rimed
    """
29 54 3s
30 53 f3sf
31 54 f2t
32 54 3t
33 54 f2t
34 53 4t
35 53 4t
36 53 4t
33 70 2s
34 70 2t
35 70 2t
36 69 3t
""",
    # the snow cap along the top, dripping down the bark
    """
36 40 4s10.3s15.4s
37 36 9s3.6s10.8s
38 33 44s
39 31 f2sI44sf
40 30 f48sf
41 29 f3s4S10s5S12s4S8s3Sf
42 30 3S11.4S15.3S8.3S
""",
    # icicles under it
    """
56 41 i17.i12.i
57 41 i17.i
58 59 i
""",
    # the slab of earth on edge, snow on its top
    """
20 21 5s
21 20 f6sf
22 19 f2s2S4sf
23 19 s2u2S3u2sf
24 18 f3u2t4u2s
25 18 r2ut3uK3us
26 18 3u2t2uK4u
27 18 r3u2t3u3t
28 18 2u2K3ut4u
29 18 s3u3t2uK2u
30 18 2u2t4u2t2u
31 18 r4uK3u2tu
32 17 2s3u2t3uK2u
33 18 3ut4u2K2u
34 18 r2u3t3u2tu
35 18 4u2K3ut2u
36 18 2u2t2s3u3t
37 18 r3ut4uK2u
38 18 3u3t2u2K2u
39 18 2uK4u2t3u
40 18 r2u2t3uK3u
41 18 4u3t2u2tu
42 18 2uK3u3t3u
43 18 r3u2t2uK3u
44 18 3u2t4u2Ku
45 18 2u3t3ut3u
46 18 r4uK2u2t2u
47 18 3u2t3u2K2u
48 18 2ut4u2t3u
49 18 r2u3t2uK3u
50 18 4u2K3ut2u
51 19 2u2t3u2tu
52 19 3uK3u2tu
53 19 r2u3t3uK
54 19 2u2t4u2t
55 19 s3u2t3us
56 17 3s6S4s
""",
]


def tree(W, H, t, shade):
    rows = ["".join(r) for r in (t["draw"](W, H, t) if isinstance(t, dict) else typed(W, H, t))]
    grid = frame(rows, PARTS, ORDER)
    cx, cy, rx, ry = shade
    for y in range(H):
        for x in range(W):
            if grid[y][x] is None and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                grid[y][x] = SHADOW
    return rows, grid


#        name, cell, the map, shadow (cx, cy, rx, ry), foot row, footprint columns, lowest bough row (None: to the ground)
TREES = [
    ("prop_frost_pine_big", 64, 128, PINE, (38, 122, 22, 4), 121, (16, 47), 101, "Frosted pine"),
    ("prop_frost_spruce_big", 64, 160, SPRUCE, (38, 154, 21, 4), 153, (16, 47), 131, "Frosted spruce, tall, the top bent"),
    ("prop_snow_ghost_big", 64, 96, GHOST, (35, 90, 25, 4), 89, (8, 55), None, "Snow ghost: the buried fir"),
    ("prop_frost_sapling_big", 32, 64, SAPLING, (18, 60, 9, 2.4), 59, (8, 23), 40, "Frosted sapling"),
    ("prop_hoarfrost_tree_big", 96, 128, dict(HOARFROST, draw=hoarfrost), (52, 122, 26, 4), 121, (32, 63), 95,
     "Hoarfrost tree"),
    ("prop_frost_log_big", 96, 64, LOG, (48, 57, 32, 3), 56, (16, 79), None, "Fallen frosted log, torn up by the roots"),
]


def build():
    out = []
    for name, W, H, t, shade, foot, (fx0, fx1), low, title in TREES:
        rows, grid = tree(W, H, t, shade)
        edge = [(x, y) for y, r in enumerate(grid) for x, c in enumerate(r)
                if c and c not in ("#2e222f", SHADOW) and (x in (0, W - 1) or y in (0, H - 1))]
        assert not edge, (name, edge[:4])
        wide = [(x, y) for y in range(foot - 15, foot + 1) for x in range(W)
                if rows[y][x] in "tsSfu" and not fx0 <= x <= fx1]
        assert not wide, (name, "outside the footprint at the foot", wide[:6])
        if low:
            assert foot - low >= 18, (name, foot - low)
        out.append((name, grid, write_plan(name + "_1", grid, title)))
    return out


def preview(items, scale=4):
    from PIL import Image
    pad = 10
    Wt = sum(len(g[0]) * scale + pad for _, g, _ in items) + pad
    Ht = max(len(g) for _, g, _ in items) * scale + 2 * pad
    im = Image.new("RGBA", (Wt, Ht), (220, 228, 238, 255))
    x = pad
    for name, g, n in items:
        f = Image.new("RGBA", (len(g[0]), len(g)), (0, 0, 0, 0))
        for yy, r in enumerate(g):
            for xx, c in enumerate(r):
                if c:
                    a = int(c[7:9], 16) if len(c) > 7 else 255
                    f.putpixel((xx, yy), tuple(int(c[j:j + 2], 16) for j in (1, 3, 5)) + (a,))
        big = f.resize((f.width * scale, f.height * scale), Image.NEAREST)
        im.alpha_composite(big, (x, Ht - pad - big.height))
        print(name, f.size, n, "colours", sum(1 for r in g for c in r if c), "pixels")
        x += big.width + pad
    (HERE / "preview").mkdir(exist_ok=True)
    im.save(HERE / "preview" / "frost_trees.png")


if __name__ == "__main__":
    preview(build())
