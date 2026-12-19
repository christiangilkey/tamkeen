"""NOT IN USE, don't run it: the first, pixel Muffle-head app icons. The remake they were kept for is the app's logo since
2026-12-18: packaging/brand/logo.svg and packaging/make_icons.py. The owner tried this logo in v0.79.4 and went back to the old one on 2026-11-28 ("We might need
to remake the Muffle head to be a bit better later").

    .venv/Scripts/python.exe packaging/make_muffle_icons.py --replace-app-icons

Running it REPLACES every app icon (the same files make_icons.py writes, plus packaging/brand/tamkeen-logo.webp,
which the old make_icons.py read: both are in packaging/brand/archive-calligraphy/ now). It also needs the pages changed back to
the head: see the commit "New logo: the purple-hooded Muffle head" (0e7a8eaf2) for the header, favicon and manifest
lines. Without --replace-app-icons it stops without writing anything.

The logo is the purple-hooded Muffle's head (the owner's pick, 2026-11-28: version A, the head alone on the dark
background). It is drawn by hand in Aseprite: game/art-src/brand/logo-head.aseprite at 32 x 32, and
logo-head16.aseprite redrawn at 16 x 16 for browser tabs and other tiny places. Their .png exports are read here.
Every size is a whole-number enlargement (nearest neighbour), so the pixels stay crisp. The only thing drawn here is
the dark tile behind the head on app icons: the brand's dark background, a shade lighter at the top so the tile still
shows on a black phone wallpaper. The Android background colours (TILE_TOP / TILE_BOTTOM) also went into
drawable/ic_launcher_background.xml and values/ic_launcher_background.xml (#201B28 to #131116).
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "game" / "art-src" / "brand"
HEAD = Image.open(ART / "logo-head.png").convert("RGBA")  # 32 x 32
HEAD16 = Image.open(ART / "logo-head16.png").convert("RGBA")  # 16 x 16
BRAND = ROOT / "packaging" / "brand"
OUT = ROOT / "packaging" / "icons"
WEB = ROOT / "web" / "icons"
ANDROID = ROOT / "mobile" / "android" / "app" / "src" / "main" / "res"
IOS = ROOT / "mobile" / "ios" / "App" / "App" / "Assets.xcassets"
DOCS = ROOT / "docs"
EXTENSION = ROOT / "extension"

TILE_TOP, TILE_BOTTOM = (32, 27, 40), (19, 17, 22)  # bottom = the app's dark page colour (--paper, dark)
NIGHT = (19, 17, 22)


def up(im: Image.Image, k: int) -> Image.Image:
    return im.resize((im.width * k, im.height * k), Image.NEAREST)


def head_k(n: int) -> int:
    """How many times to enlarge the 32 px head on an n px tile: about two thirds of the tile."""
    return max(1, round(n * 0.66 / 32))


def tile(n: int) -> Image.Image:
    """The dark tile, full bleed: a little lighter at the top."""
    t = np.linspace(0, 1, n)[:, None, None]
    top, bottom = np.array(TILE_TOP, float), np.array(TILE_BOTTOM, float)
    rgb = np.broadcast_to(top + (bottom - top) * t, (n, n, 3)).astype(np.uint8)
    return Image.fromarray(np.ascontiguousarray(rgb), "RGB").convert("RGBA")


def with_head(base: Image.Image, k: int) -> Image.Image:
    n = base.width
    o = (n - 32 * k) // 2
    base.alpha_composite(up(HEAD, k), (o, o))
    return base


def square(n: int) -> Image.Image:
    """Full-bleed tile and head (for systems that round the corners themselves)."""
    return with_head(tile(n), head_k(n))


def shaped(n: int, shape: str) -> Image.Image:
    """Tile and head with see-through corners: a rounded square ('round-rect') or a circle."""
    ss = 4
    m = Image.new("L", (n * ss, n * ss), 0)
    d = ImageDraw.Draw(m)
    if shape == "circle":
        d.ellipse([0, 0, n * ss - 1, n * ss - 1], fill=255)
    else:
        inset = round(n * ss * 0.04)
        d.rounded_rectangle([inset, inset, n * ss - inset - 1, n * ss - inset - 1], radius=round(n * ss * 0.215), fill=255)
    out = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    out.paste(square(n), (0, 0), m.resize((n, n), Image.LANCZOS))
    return out


def alone(n: int) -> Image.Image:
    """The head by itself on a see-through n px square: the 16 px drawing below 32 px, else the 32 px one."""
    out = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    art = HEAD16 if n < 32 else up(HEAD, n // 32)
    out.alpha_composite(art, ((n - art.width) // 2, (n - art.height) // 2))
    return out


def padded(n: int, art: Image.Image) -> Image.Image:
    out = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    out.alpha_composite(art, ((n - art.width) // 2, (n - art.height) // 2))
    return out


def art_radius() -> float:
    """How far the head's farthest pixel is from the middle of its 32 x 32 square, in drawing pixels."""
    a = np.asarray(HEAD.getchannel("A"))
    ys, xs = np.nonzero(a)
    far = lambda v: np.maximum(np.abs(v - 16), np.abs(v + 1 - 16))  # the pixel's corner farthest from the middle
    return float(np.max(np.hypot(far(xs), far(ys))))


def main() -> None:
    if "--replace-app-icons" not in sys.argv[1:]:
        print("Not in use: this replaces every app icon with the Muffle head. Add --replace-app-icons to do it.")
        return
    for d in (OUT, WEB, BRAND, EXTENSION / "icons"):
        d.mkdir(parents=True, exist_ok=True)

    # The logo itself: the head alone, 16 times its drawn size.
    up(HEAD, 16).save(BRAND / "tamkeen-logo.webp", lossless=True)

    # Desktop installers (Windows .ico, Mac .icns, Linux AppImage uses icon-256): rounded tiles; the tiniest sizes
    # show the head alone, which reads better than a tile at 16-32 px.
    for n in (1024, 512, 256):
        shaped(n, "round-rect").save(OUT / f"icon-{n}.png")
    ico = [alone(16), padded(24, HEAD16), alone(32)] + [shaped(n, "round-rect") for n in (48, 64, 128, 256)]
    ico[-1].save(OUT / "icon.ico", sizes=[(i.width, i.height) for i in ico], append_images=ico[:-1])
    icns = [alone(16), alone(32)] + [shaped(n, "round-rect") for n in (64, 128, 256, 512, 1024)]
    icns[-1].save(OUT / "icon.icns", append_images=icns[:-1])

    # Web (desktop app, phone app and web app share web/icons): tab icons and the header logo are the head alone;
    # the app icons (manifest, notifications, About) are rounded tiles; iPhones' home-screen icon is a full square.
    alone(16).save(WEB / "favicon-16.png")
    alone(32).save(WEB / "favicon-32.png")
    for k in (1, 2, 3):
        up(HEAD, k).save(WEB / f"logo-head-{32 * k}.png")
    for n in (64, 256, 512):
        shaped(n, "round-rect").save(WEB / f"icon-{n}.png")
    square(180).convert("RGB").save(WEB / "apple-touch-icon.png")
    shaped(256, "round-rect").save(DOCS / "icon.png")

    # The browser extension: the head alone in the toolbar (16, 32); the extensions page and the store want 96 px of
    # artwork inside 16 px of see-through padding at 128.
    alone(16).save(EXTENSION / "icons" / "icon-16.png")
    alone(32).save(EXTENSION / "icons" / "icon-32.png")
    shaped(48, "round-rect").save(EXTENSION / "icons" / "icon-48.png")
    store = padded(128, shaped(96, "round-rect"))
    store.save(EXTENSION / "icons" / "icon-128.png")
    store.save(DOCS / "extension" / "icon-128.png")
    store.save(EXTENSION / "store" / "images" / "store-icon-128.png")

    # Android: the older square and round icons, and the adaptive icon's foreground (the head alone; its background
    # is the dark tile, drawable/ic_launcher_background.xml). The foreground is 108 units with a 66-unit safe circle
    # in the middle: the head's farthest pixel must stay inside it.
    r = art_radius()
    for density, px in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
        d = ANDROID / f"mipmap-{density}"
        if not d.exists():
            continue
        shaped(px, "round-rect").save(d / "ic_launcher.png")
        shaped(px, "circle").save(d / "ic_launcher_round.png")
        fg = px * 108 // 48
        k = max(1, round(fg / 70))
        while k > 1 and r * k > fg * 33 / 108:
            k -= 1
        padded(fg, up(HEAD, k)).save(d / "ic_launcher_foreground.png")

    # iPhone: one full square with nothing see-through (the phone rounds the corners itself), and the opening screen:
    # the head alone on the app's dark background.
    if IOS.exists():
        square(1024).convert("RGB").save(IOS / "AppIcon.appiconset" / "AppIcon-512@2x.png")
        side = 2732
        splash = Image.new("RGBA", (side, side), NIGHT + (255,))
        splash.alpha_composite(up(HEAD, 16), ((side - 512) // 2, (side - 512) // 2))
        for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
            splash.convert("RGB").save(IOS / "Splash.imageset" / name, optimize=True)
    print("Icons written.")


if __name__ == "__main__":
    main()
