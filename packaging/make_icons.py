"""Make every app icon from the logo, the hooded Muffle (chosen by the owner, 2026-12-18).

The drawings are packaging/brand/logo.svg (64 px and up), logo-48.svg, logo-32.svg and logo-16.svg (redrawn on whole
pixels for those sizes) and logo-mono.svg (one colour). A browser turns them into pictures, so this needs Microsoft
Edge or Google Chrome on the computer:

    .venv/Scripts/python.exe packaging/make_icons.py

It does not touch docs/ (a copy of web/icons, made at each release) apart from docs/icon.png, and that only with
--site: the picture on the privacy, terms and cookies pages, which the release copies to learntamkeen.com.
The gold calligraphy logo before this one, with all its icons, is in packaging/brand/archive-calligraphy/.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / "packaging" / "brand"
OUT = ROOT / "packaging" / "icons"
WEB = ROOT / "web" / "icons"
EXTENSION = Path(os.environ.get("TAMKEEN_EXT_ICONS") or ROOT / "extension" / "icons")
ANDROID = ROOT / "mobile" / "android" / "app" / "src" / "main" / "res"
IOS = ROOT / "mobile" / "ios" / "App" / "App" / "Assets.xcassets"
S = 1024
PAGE = (19, 17, 22)  # the app's dark page colour, behind the iPhone's opening picture


def browser() -> str:
    places = [Path(os.environ.get(v, "")) / p for v in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA")
              for p in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe")]
    places += [Path(p) for n in ("google-chrome", "chromium", "microsoft-edge") if (p := shutil.which(n))]
    for p in places:
        if p.is_file():
            return str(p)
    raise SystemExit("No Edge or Chrome found to draw the SVG files with.")


def draw(svg: str, size: int, box: tuple[float, float, float] | None = None, ground: bool = True) -> Image.Image:
    """One drawing as a `size` px square. `box` = (left, top, side) to show in the drawing's own units, for more edge
    around it; ground=False leaves out the teal behind the Muffle."""
    text = (BRAND / svg).read_text(encoding="utf-8")
    if box:
        text = text.replace('viewBox="0 0 1024 1024"', f'viewBox="{box[0]} {box[1]} {box[2]} {box[2]}"', 1)
    if not ground:
        text = text.replace('<rect id="bg"', '<rect id="bg" display="none"', 1)
    text = text.replace("<svg ", f'<svg width="{size}" height="{size}" style="display:block" ', 1)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        page, shot = Path(tmp) / "p.html", Path(tmp) / "p.png"
        page.write_text(f'<!doctype html><meta charset="utf-8"><body style="margin:0;background:transparent">{text}', encoding="utf-8")
        subprocess.run([browser(), "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--force-device-scale-factor=1",
                        "--force-color-profile=srgb", "--default-background-color=00000000", f"--user-data-dir={tmp}/profile",
                        f"--window-size={max(size, 600)},{size + 200}", f"--screenshot={shot}", page.as_uri()],
                       check=True, timeout=120, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(80):  # on Windows the command can end before the picture is written
            try:
                with Image.open(shot) as im:
                    return im.convert("RGBA").crop((0, 0, size, size))
            except OSError:
                time.sleep(0.25)
    raise SystemExit(f"The browser didn't draw {svg}.")


def shrink(img: Image.Image, n: int) -> Image.Image:
    """Whole-number steps use plain averaging, so shapes drawn on whole pixels stay sharp."""
    return img.resize((n, n), Image.BOX if img.width % n == 0 else Image.LANCZOS)


def cut(img: Image.Image, inset: float, radius: float) -> Image.Image:
    """Rounded corners; inset and radius are parts of the side."""
    n = img.width
    big = Image.new("L", (n * 4, n * 4), 0)
    a = round(n * 4 * inset)
    ImageDraw.Draw(big).rounded_rectangle([a, a, n * 4 - a - 1, n * 4 - a - 1], radius=round(n * 4 * radius), fill=255)
    out = img.copy()
    out.putalpha(big.resize((n, n), Image.BOX))
    return out


def centred(scale: float) -> tuple[float, float, float]:
    """The box that shows the drawing at `scale` of its usual size in the middle of the square."""
    side = S / scale
    return (S / 2 - side / 2, S / 2 - side / 2, side)


def main() -> None:
    master = draw("logo.svg", 2048)
    icon = shrink(cut(master, 0.04, 0.215), S)                    # rounded tile, for 64 px and up
    # The small sizes have their own drawings and use the whole square, so there is more to see.
    small = {48: cut(draw("logo-48.svg", 1536), 0, 0.215), 32: cut(draw("logo-32.svg", 1024), 0, 0.21),
             16: cut(draw("logo-16.svg", 1024), 0, 0.19)}

    def tile(n: int) -> Image.Image:
        return shrink(small[16] if n <= 20 else small[48] if n in (24, 48) else small[32] if n <= 40 else icon, n)

    for d in (OUT, WEB, EXTENSION):
        d.mkdir(parents=True, exist_ok=True)
    icon.save(OUT / "icon-1024.png")
    for n in (512, 256):
        tile(n).save(OUT / f"icon-{n}.png")
    sizes = (16, 20, 24, 32, 40, 48, 64, 128, 256)
    tile(256).save(OUT / "icon.ico", sizes=[(n, n) for n in sizes], append_images=[tile(n) for n in sizes[:-1]])
    icon.save(OUT / "icon.icns", append_images=[tile(n) for n in (16, 32, 64, 128, 256, 512)])

    # The web app and the desktop app's own pages. icon-64 is only ever shown at 26 to 32 px (the header, the
    # browser tab on sharp screens), so it is the 32 px drawing at double size.
    shrink(small[32], 64).save(WEB / "icon-64.png")
    for n in (192, 256, 512):
        tile(n).save(WEB / f"icon-{n}.png")
    for n in (16, 32):
        tile(n).save(WEB / f"favicon-{n}.png")
    # Home-screen icons (webapp/build-web.mjs lists them). "maskable": the teal fills the whole square, nothing
    # see-through, with the Muffle inside the middle 80% circle, so a phone can cut it to any shape and it still fills
    # it. Apple touch icons: the full square too (the iPhone rounds the corners itself).
    maskable = draw("logo.svg", 2048, centred(0.94)).convert("RGB")
    for n in (192, 512):
        shrink(maskable, n).save(WEB / f"maskable-{n}.png")
    full = master.convert("RGB")
    for n, name in ((180, "apple-touch-icon.png"), (167, "apple-touch-icon-167.png"), (152, "apple-touch-icon-152.png")):
        shrink(full, n).save(WEB / name)

    # The browser extension's toolbar and menu icons. The store asks for 96 px of picture inside 128 with an empty
    # edge, and Chrome shows the same file on its extensions page.
    for n in (16, 32, 48):
        tile(n).save(EXTENSION / f"icon-{n}.png")
    store = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    store.alpha_composite(shrink(cut(master, 0, 0.22), 96), (16, 16))
    store.save(EXTENSION / "icon-128.png")

    # Android: the old square and round icons, and the adaptive icon's front layer: the Muffle alone, everything that
    # matters inside the middle 66 of 108 units (behind it: drawable/ic_launcher_background.xml, the teal).
    round_icon = cut(maskable.convert("RGBA"), 0, 0.5)
    front = draw("logo.svg", 2048, centred(0.74), ground=False)
    for density, px in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
        d = ANDROID / f"mipmap-{density}"
        if not d.exists():
            continue
        tile(px).save(d / "ic_launcher.png")
        shrink(round_icon, px).save(d / "ic_launcher_round.png")
        shrink(front, round(px * 108 / 48)).save(d / "ic_launcher_foreground.png")

    # iPhone: one full square with no see-through parts, and the opening picture: the rounded tile on the app's dark.
    if IOS.exists():
        shrink(full, S).save(IOS / "AppIcon.appiconset" / "AppIcon-512@2x.png")
        side = 2732
        splash = Image.new("RGB", (side, side), PAGE)
        mark = shrink(icon, 560)
        splash.paste(mark, ((side - 560) // 2, (side - 560) // 2), mark)
        for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
            splash.save(IOS / "Splash.imageset" / name, optimize=True)

    if "--site" in sys.argv:
        tile(256).save(ROOT / "docs" / "icon.png")
    print("Icons written.")


if __name__ == "__main__":
    main()
