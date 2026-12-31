"""The desktop ships PyAV without the GPL encoders x264 and x265 (the owner's pick A, 2026-12-11).

.github/workflows/av-lgpl.yml builds it; release.yml installs it over PyPI's wheel and checks it
(tools/av-lgpl/check.py) before PyInstaller bundles it; licenses/ffmpeg.txt says so.
"""

from __future__ import annotations

import importlib.util
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "tools" / "av-lgpl"


def _load(name: str):
    spec = importlib.util.spec_from_file_location(name, TOOLS / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


patch = _load("patch_pyav_ffmpeg")
check = _load("check")

# The parts of pyav-ffmpeg 9.0.2-1 (commit bac88941) that the patch changes, as upstream has them.
UPSTREAM_PKG = '''codec_group = [
    Package(
        name="lamer",
        source_url="https://github.com/basswood-io/lamer/archive/refs/tags/v3.101.0.tar.gz",
        source_filename="lamer-3.101.0.tar.gz",
        sha256="81839b16fdc401e20b73389d05f32a7656008f43bcb960feff290d6f08fc109e",
        build_system="make",
    ),
    Package(
        name="opus",
    ),
    Package(
        name="x264",
    ),
    Package(
        name="x265",
    ),
]

alsa_package = Package(
    name="alsa-lib",
)
'''
UPSTREAM_BUILD = '''        "--enable-zlib",
    ]

    # x264 is skipped on 32-bit ARM (armv7)
    ffmpeg_package.build_arguments.append("--enable-libx265")
    if not is_arm32:
        ffmpeg_package.build_arguments.append("--enable-libx264")

    if use_cuda:

        for name in dll_names:
            shutil.copy(os.path.join(mingw_bindir, name), os.path.join(dest_dir, "bin"))
'''


def test_patch_takes_out_x264_and_x265():
    pkg = patch.patch_pkg(UPSTREAM_PKG)
    namespace: dict = {}

    class Package:  # stands in for pyav-ffmpeg's
        def __init__(self, name, **kw):
            self.name = name
            self.__dict__.update(kw)

    namespace["Package"] = Package
    exec(pkg, namespace)
    assert [p.name for p in namespace["codec_group"]] == ["lamer", "opus"]
    # The second GitHub run: the lamer repo was renamed bwlame, which changed its archive's hash.
    lame = namespace["codec_group"][0]
    assert lame.source_url == "https://github.com/basswood-io/bwlame/archive/refs/tags/v3.101.0.tar.gz"
    assert lame.sha256 == "506d8a6e855f59151a5407d848557f9ac10acad6ff61718c7b0b3441221bfe72"
    build = patch.patch_build(UPSTREAM_BUILD)
    assert "--enable-libx26" not in build
    for flag in ("--disable-gpl", "--disable-nonfree", "--disable-libx264", "--disable-libx265"):
        assert flag in build


UPSTREAM_GRAB = '''import hashlib

from pkg import all_packages
from cibuildpkg import fetch


def download_and_verify_package(package: Package) -> None:
    pass
'''


def test_patch_lets_grab_py_load():
    """Upstream's grab.py uses Package without importing it (the first GitHub run stopped on it)."""
    fixed = patch.patch_grab(UPSTREAM_GRAB)
    assert "from pkg import Package, all_packages" in fixed
    tree = __import__("ast").parse(fixed)
    imported = {a.name for n in tree.body if isinstance(n, __import__("ast").ImportFrom) for a in n.names}
    assert "Package" in imported
    with pytest.raises(SystemExit):
        patch.patch_grab(fixed)  # applies once only


def test_patch_fixes_windows_on_current_msys2(tmp_path):
    """The third GitHub run: libvpl vs newer mingw-w64 headers; MSYS2's zlib DLL renamed libz-1.dll."""
    build = patch.patch_build(UPSTREAM_BUILD)
    assert 'dll_names + ("libz-1.dll",)' in build
    loop = build[build.index("        # Tamkeen: MSYS2"):]
    compile(__import__("textwrap").dedent(loop), "build-ffmpeg.py", "exec")
    assert "+#if defined(_MSC_VER) && _MSC_VER < 1400" in patch.LIBVPL_PATCH
    assert "\t2026-10-19 10:14:14\n" in patch.LIBVPL_PATCH  # upstream's file, byte for byte
    root = tmp_path / "pyav-ffmpeg"
    (root / "scripts").mkdir(parents=True)
    (root / "patches").mkdir()
    (root / "scripts" / "pkg.py").write_text(UPSTREAM_PKG)
    (root / "scripts" / "build-ffmpeg.py").write_text(UPSTREAM_BUILD)
    (root / "scripts" / "grab.py").write_text(UPSTREAM_GRAB)
    patch.main(root)
    assert (root / "patches" / "libvpl.patch").read_bytes() == patch.LIBVPL_PATCH.encode()
    with pytest.raises(SystemExit):  # stops if upstream ever ships its own
        for name, text in (("pkg.py", UPSTREAM_PKG), ("build-ffmpeg.py", UPSTREAM_BUILD), ("grab.py", UPSTREAM_GRAB)):
            (root / "scripts" / name).write_text(text)
        patch.main(root)


def test_patch_stops_when_upstream_changes():
    with pytest.raises(SystemExit):
        patch.patch_build(UPSTREAM_BUILD.replace("# x264 is skipped", "# x264 is now skipped"))
    with pytest.raises(SystemExit):
        patch.patch_pkg(UPSTREAM_PKG.replace("alsa_package", "sound_package"))
    with pytest.raises(SystemExit):
        patch.patch_pkg(UPSTREAM_PKG.replace("81839b16", "00000000"))


def test_check_finds_every_gpl_part():
    files = [Path("avcodec-63-ab.dll"), Path("libx264-165-cd.dll"), Path("libx265.so.215"), Path("libopus-0.dll")]
    found = check.gpl_problems(files, {"libx264", "libopus"}, "--enable-version3 --enable-gpl --enable-libx265")
    assert "GPL library bundled: libx264-165-cd.dll" in found
    assert "GPL library bundled: libx265.so.215" in found
    assert "GPL encoder available: libx264" in found
    assert "FFmpeg configured with --enable-gpl" in found
    assert "FFmpeg configured with --enable-libx265" in found
    assert not any("opus" in p or "avcodec" in p for p in found)
    clean = check.gpl_problems([Path("avcodec-63.dll")], {"libopus", "libmp3lame"}, "--enable-version3 --disable-gpl")
    assert clean == []


def test_check_needs_what_the_desktop_uses():
    audio = (ROOT / "app" / "audio.py").read_text(encoding="utf-8")
    cloud = (ROOT / "app" / "transcriber" / "cloud.py").read_text(encoding="utf-8")
    for encoder in set(re.findall(r'"(lib\w+)"', audio + cloud)):
        assert encoder in check.NEED_ENCODERS, encoder


def test_release_installs_and_checks_the_lgpl_wheel_before_bundling():
    release = (ROOT / ".github" / "workflows" / "release.yml").read_text(encoding="utf-8")
    assert "  av:\n    uses: ./.github/workflows/av-lgpl.yml" in release
    assert "needs: [test, test-js, av]" in release
    swap = release.index("pip install --force-reinstall --no-deps av-lgpl/*.whl")
    assert release.index("pip install -r requirements-dev.txt", release.index("  build:")) < swap
    assert swap < release.index("python tools/av-lgpl/check.py") < release.index("pyinstaller packaging/app.spec")
    assert "name: av-lgpl-${{ matrix.target }}" in release


def test_workflow_builds_the_same_versions_pinned():
    wf = (ROOT / ".github" / "workflows" / "av-lgpl.yml").read_text(encoding="utf-8")
    reqs = (ROOT / "requirements.txt").read_text(encoding="utf-8")
    assert "av==19.0.1" in reqs and "PyAV tag v19.0.1" in wf
    assert re.search(r"PYAV_REF: [0-9a-f]{40}", wf) and re.search(r"PYAV_FFMPEG_REF: [0-9a-f]{40}", wf)
    assert re.search(r"cibuildwheel==\d", wf) and re.search(r"delvewheel==\d", wf)
    assert "python tools/av-lgpl/patch_pyav_ffmpeg.py pyav-ffmpeg" in wf
    assert "hashFiles('.github/workflows/av-lgpl.yml', 'tools/av-lgpl/patch_pyav_ffmpeg.py')" in wf
    assert wf.index("python tools/av-lgpl/check.py") < wf.index("actions/upload-artifact")
    for target in ("windows", "macos", "linux"):
        assert f"target: {target}" in wf


def test_licence_says_lgpl_only():
    text = (ROOT / "licenses" / "ffmpeg.txt").read_text(encoding="utf-8")
    head = text.split("The full texts follow")[0]
    assert "LGPL only, without x264 and x265" in head
    assert "GNU General Public License, version 2" not in head
    assert "GNU LESSER GENERAL PUBLIC LICENSE" in text and "Version 3, 29 June 2007" in text
    entry = next(e for e in json.loads((ROOT / "licenses" / "index.json").read_text(encoding="utf-8"))
                 if e["file"] == "ffmpeg.txt")
    assert entry["license"] == "LGPL v3 or later" and "GPL v2" not in entry["license"]
