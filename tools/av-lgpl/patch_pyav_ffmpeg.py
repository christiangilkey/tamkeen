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

# pkg.py's LAME (the MP3 encoder the desktop uses for Anki clips): basswood-io renamed the repo
# lamer -> bwlame (2026-10). GitHub's archive of the same tag v3.101.0 (tag commit 3ffd14f5,
# "Release 3.101.0") now unpacks into bwlame-3.101.0/, so its sha256 changed. Upstream made exactly
# this change in pyav-ffmpeg 2ed174b1c ("Use renamed bwlame repo"); the second GitHub run
# (48976899653) downloaded the same new hash. The name stays "lamer": cibuildpkg.py builds by name.
LAME_OLD = """        source_url="https://github.com/basswood-io/lamer/archive/refs/tags/v3.101.0.tar.gz",
        source_filename="lamer-3.101.0.tar.gz",
        sha256="81839b16fdc401e20b73389d05f32a7656008f43bcb960feff290d6f08fc109e",
"""
LAME_NEW = """        source_url="https://github.com/basswood-io/bwlame/archive/refs/tags/v3.101.0.tar.gz",
        source_filename="bwlame-3.101.0.tar.gz",
        sha256="506d8a6e855f59151a5407d848557f9ac10acad6ff61718c7b0b3441221bfe72",
"""

# Windows, current MSYS2 (the third GitHub run, 48977375754, failed here). Both fixes are upstream's own.
# 1. libvpl 2.16.0 defines wcscpy_s as a statement macro whenever _MSC_VER < 1400, which MinGW (no
#    _MSC_VER) matches; newer mingw-w64 stralign.h calls wcscpy_s inside an expression, so the build
#    stops in mfx_dispatcher.cpp. pyav-ffmpeg e5604a61b ("Patch libvpl for newer mingw-w64 headers")
#    added this patches/libvpl.patch, byte for byte; cibuildpkg.py applies patches/<name>.patch itself.
LIBVPL_PATCH = (
    "Backport of https://github.com/intel/libvpl/pull/198 (unmerged as of v2.17.0).\n"
    "\n"
    "diff -ruN a/libvpl/src/windows/mfx_dispatcher_defs.h b/libvpl/src/windows/mfx_dispatcher_defs.h\n"
    "--- a/libvpl/src/windows/mfx_dispatcher_defs.h\t2026-10-19 10:14:14\n"
    "+++ b/libvpl/src/windows/mfx_dispatcher_defs.h\t2026-10-19 10:14:14\n"
    "@@ -17,7 +17,7 @@\n"
    " #define MAX_PLUGIN_PATH 4096\n"
    " #define MAX_PLUGIN_NAME 4096\n"
    " \n"
    "-#if _MSC_VER < 1400\n"
    "+#if defined(_MSC_VER) && _MSC_VER < 1400\n"
    "     #define wcscpy_s(to, to_size, from) \\\n"
    "         (void)(to_size);                \\\n"
    "         wcscpy(to, from)\n"
)
# 2. MSYS2's zlib 1.4 (2026-11-07) names its DLL libz-1.dll, which the FFmpeg DLLs then import, but this
#    build-ffmpeg.py copies only a fixed list with the old zlib1.dll. Upstream fixed it in a1718a8d6
#    ("Ship the MinGW DLLs that the Windows DLLs import"); this is the small form of it. A DLL still
#    missing makes delvewheel stop the PyAV build, so nothing can be left out silently.
DLLS_OLD = """        for name in dll_names:
            shutil.copy(os.path.join(mingw_bindir, name), os.path.join(dest_dir, "bin"))
"""
DLLS_NEW = """        # Tamkeen: MSYS2's zlib is libz-1.dll since zlib 1.4 (upstream a1718a8d6); copy whichever exists
        for name in dll_names + ("libz-1.dll",):
            if name in ("zlib1.dll", "libz-1.dll") and not os.path.exists(os.path.join(mingw_bindir, name)):
                continue
            shutil.copy(os.path.join(mingw_bindir, name), os.path.join(dest_dir, "bin"))
"""


def patch_pkg(text: str) -> str:
    if (
        text.count(PKG_ANCHOR) != 1
        or text.count(LAME_OLD) != 1
        or 'name="x264"' not in text
        or 'name="x265"' not in text
    ):
        raise SystemExit("scripts/pkg.py is not as expected: check the new pyav-ffmpeg version by hand")
    return text.replace(LAME_OLD, LAME_NEW).replace(PKG_ANCHOR, PKG_INSERT + PKG_ANCHOR)


def patch_build(text: str) -> str:
    if text.count(BUILD_OLD) != 1:
        raise SystemExit("scripts/build-ffmpeg.py is not as expected: check the new pyav-ffmpeg version by hand")
    if text.count(DLLS_OLD) != 1:
        raise SystemExit("scripts/build-ffmpeg.py's MinGW DLL list is not as expected: check by hand")
    text = text.replace(BUILD_OLD, BUILD_NEW).replace(DLLS_OLD, DLLS_NEW)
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
    vpl = root / "patches" / "libvpl.patch"
    if vpl.exists():
        raise SystemExit("pyav-ffmpeg already has patches/libvpl.patch: check the new version by hand")
    vpl.write_text(LIBVPL_PATCH, encoding="utf-8", newline="")
    print(f"added {vpl}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
