"""Take x264 and x265 out of a pyav-ffmpeg checkout, so the FFmpeg it builds is LGPL only.

The owner's pick A (2026-12-11): the desktop app ships PyAV, whose wheels on PyPI bundle the GPL
encoders x264 and x265 (licenses/ffmpeg.txt). We build the same FFmpeg the PyAV 19.0.1 wheels use
(pyav-ffmpeg 9.0.2-1) with every other library unchanged, minus those two. The desktop never
encodes video: it decodes the sound of any audio or video file and encodes Opus and MP3, so
nothing it does changes.

Usage: python tools/av-lgpl/patch_pyav_ffmpeg.py <pyav-ffmpeg checkout>
Each change must apply exactly once, or this stops: a new pyav-ffmpeg version needs a fresh look.
Run by .github/workflows/av-lgpl.yml; tests/test_av_lgpl.py checks it on upstream's text.
"""

from __future__ import annotations

import sys
from pathlib import Path

# pkg.py: the source packages. Dropping them from codec_group also keeps grab.py from fetching them.
PKG_ANCHOR = "\nalsa_package = Package("
PKG_INSERT = (
    "\n# Tamkeen: LGPL only, no GPL encoders (tools/av-lgpl/patch_pyav_ffmpeg.py)\n"
    'codec_group = [p for p in codec_group if p.name not in ("x264", "x265")]\n'
)

# build-ffmpeg.py: FFmpeg's configure flags.
BUILD_OLD = """    # x264 is skipped on 32-bit ARM (armv7)
    ffmpeg_package.build_arguments.append("--enable-libx265")
    if not is_arm32:
        ffmpeg_package.build_arguments.append("--enable-libx264")
"""
BUILD_NEW = """    # Tamkeen: LGPL only, no GPL encoders (tools/av-lgpl/patch_pyav_ffmpeg.py)
    ffmpeg_package.build_arguments.extend(
        ["--disable-gpl", "--disable-nonfree", "--disable-libx264", "--disable-libx265"]
    )
"""

# grab.py (fetches the sources) uses Package in a type hint but never imports it. Upstream runs it on
# Python 3.14, which no longer evaluates type hints when a file loads; on our 3.12 it stops with
# "NameError: name 'Package' is not defined" before fetching anything (first GitHub run, 2026-12-12).
GRAB_OLD = "from pkg import all_packages\n"
GRAB_NEW = "from pkg import Package, all_packages  # Tamkeen: Package was missing upstream\n"


def patch_pkg(text: str) -> str:
    if text.count(PKG_ANCHOR) != 1 or 'name="x264"' not in text or 'name="x265"' not in text:
        raise SystemExit("scripts/pkg.py is not as expected: check the new pyav-ffmpeg version by hand")
    return text.replace(PKG_ANCHOR, PKG_INSERT + PKG_ANCHOR)


def patch_build(text: str) -> str:
    if text.count(BUILD_OLD) != 1:
        raise SystemExit("scripts/build-ffmpeg.py is not as expected: check the new pyav-ffmpeg version by hand")
    text = text.replace(BUILD_OLD, BUILD_NEW)
    if "--enable-libx26" in text or "--enable-gpl" in text:
        raise SystemExit("scripts/build-ffmpeg.py still turns on a GPL part")
    return text


def patch_grab(text: str) -> str:
    if text.count(GRAB_OLD) != 1 or "package: Package" not in text:
        raise SystemExit("scripts/grab.py is not as expected: check the new pyav-ffmpeg version by hand")
    return text.replace(GRAB_OLD, GRAB_NEW)


def main(root: Path) -> None:
    for name, fix in (("pkg.py", patch_pkg), ("build-ffmpeg.py", patch_build), ("grab.py", patch_grab)):
        path = root / "scripts" / name
        path.write_text(fix(path.read_text(encoding="utf-8")), encoding="utf-8", newline="")  # keep LF
        print(f"patched {path}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
