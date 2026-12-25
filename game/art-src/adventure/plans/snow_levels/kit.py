"""The snow levels' plans (High pass and The Lost Steps): what every plan here uses to become pixels.

Every picture is typed by hand, one letter a pixel, in its plan. This file only expands that: it puts the typed
letters where the plan says, draws the one dark outline pixel round the finished shape, and checks the colours
(Resurrect 64). It lays nothing out: no shapes, no fills, no noise, nothing random.
"""
from PIL import Image

C = dict(K="#2e222f", V="#45293f", D="#3e3546", G="#625565", P="#694f62", B="#7f708a", L="#9babb2", W="#c7dcd0",
         X="#ffffff", i="#8fd3ff", b="#4d9be6", n="#484a77", N="#323353", e="#4c3e24", r="#966c6c", t="#ab947a",
         o="#cd683d", O="#e6904e", q="#9e4539", Q="#7a3045", y="#f9c22b", Y="#fbb954", T="#0b8a8f", U="#0eaf9b",
         S="#0b5e65", M="#b33831", m="#6e2727", h="#2e222f6e",
         c="#4d65b4", E="#eaaded", A="#a884f3", p="#905ea9", j="#6b3e75",
         x="#ffffffb4", a="#9babb296", z="#4d65b482")        # see-through: ground shadow (h), driven snow (x, a, z)


class Layer:
    def __init__(self, w, h):
        self.w, self.h, self.p = w, h, {}

    def put(self, x, y, c):
        assert c in C, c
        if 0 <= x < self.w and 0 <= y < self.h:
            self.p[x, y] = c

    def stamp(self, x0, y0, text, over=False):
        """Typed rows, one letter a pixel, "." see-through. over: only on pixels already there."""
        for y, row in enumerate(text.strip("\n").split("\n")):
            for x, c in enumerate(row):
                if c not in ". " and (not over or (x0 + x, y0 + y) in self.p):
                    self.put(x0 + x, y0 + y, c)
        return self

    def rows(self, y0, text):
        """Typed rows that each say where they start: "x letters"."""
        for y, line in enumerate(text.strip("\n").split("\n")):
            x, letters = line.split()
            self.stamp(int(x), y0 + y, letters)
        return self

    def outline(self, others=()):
        """One dark pixel outside the shape, none in the corners of a step."""
        taken = set(self.p).union(*[o.p for o in others])
        for x, y in {(x + a, y + b) for x, y in self.p for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))} - taken:
            self.put(x, y, "K")
        return self

    def add(self, other):
        self.p.update(other.p)
        return self

    def image(self):
        im = Image.new("RGBA", (self.w, self.h))
        for (x, y), c in self.p.items():
            v = tuple(int(C[c][k:k + 2], 16) for k in range(1, len(C[c]), 2))
            im.putpixel((x, y), v if len(v) == 4 else v + (255,))
        return im


def flat(layers):
    im = layers[0].image()
    for l in layers[1:]:
        im.alpha_composite(l.image())
    return im
