"""Check the installed PyAV is the LGPL-only build, and that everything the desktop does with it works.

Run by the release workflow after it installs the wheel from .github/workflows/av-lgpl.yml, before
PyInstaller bundles it (and by that workflow on the wheel it built). It fails (exit 1) if:
- any GPL part is present: an x264, x265 or postproc library file next to PyAV, the libx264 or
  libx265 encoder, or a GPL flag in FFmpeg's configure line;
- a codec or container the desktop needs is missing;
- the desktop's own audio code (app/audio.py) can't do its jobs on a test sound: read the
  length, decode to 16 kHz for transcription, make the Opus speech copy, cut Opus and MP3
  clips (shared words, Anki), and take the sound out of an M4A and out of a video file.

Usage: python tools/av-lgpl/check.py [--gpl-allowed]
(--gpl-allowed skips the GPL part, to try the audio checks on a developer's PyPI wheel.)
"""

from __future__ import annotations

import math
import re
import sys
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GPL_FILE = re.compile(r"(x264|x265|postproc)", re.IGNORECASE)
GPL_FLAGS = ("--enable-gpl", "--enable-nonfree", "--enable-libx264", "--enable-libx265")
NEED_ENCODERS = ("libopus", "libmp3lame", "aac", "mpeg4")
NEED_DECODERS = ("aac", "mp3", "mp3float", "opus", "vorbis", "flac", "alac", "pcm_s16le", "h264", "hevc")
NEED_FORMATS = ("mov,mp4,m4a,3gp,3g2,mj2", "matroska,webm", "ogg", "mp3", "wav", "flac", "aac")


def library_files(av_dir: Path) -> list[Path]:
    """The shared libraries bundled with PyAV (av.libs on Windows and Linux, av/.dylibs on macOS)."""
    places = [av_dir.parent / "av.libs", av_dir / ".dylibs", av_dir.parent / "av.libs" / "lib"]
    found: list[Path] = []
    for place in places:
        if place.is_dir():
            found += [p for p in place.iterdir() if p.is_file()]
    return found


def gpl_problems(files: list[Path], encoders: set[str], configuration: str) -> list[str]:
    problems = [f"GPL library bundled: {p.name}" for p in files if GPL_FILE.search(p.name)]
    problems += [f"GPL encoder available: {c}" for c in ("libx264", "libx265") if c in encoders]
    problems += [f"FFmpeg configured with {flag}" for flag in GPL_FLAGS if flag in configuration]
    return problems


def tone(path: Path, seconds: float = 3.0, rate: int = 44100) -> None:
    """A plain WAV test sound: a 440 Hz tone."""
    frames = bytearray()
    for i in range(int(seconds * rate)):
        v = int(12000 * math.sin(2 * math.pi * 440 * i / rate))
        frames += v.to_bytes(2, "little", signed=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(bytes(frames))


def write_with_av(src: Path, dst: Path, fmt: str, audio_codec: str, video: bool) -> None:
    """Copy src's sound into a new file (M4A, or MP4 with a moving picture) using FFmpeg's own LGPL encoders."""
    import av
    import numpy as np

    with av.open(str(src)) as inp, av.open(str(dst), "w", format=fmt) as out:
        ins = next(s for s in inp.streams if s.type == "audio")
        ast = out.add_stream(audio_codec, rate=44100, layout="mono")
        vst = None
        if video:
            vst = out.add_stream("mpeg4", rate=25)
            vst.width, vst.height, vst.pix_fmt = 160, 120, "yuv420p"
            for i in range(75):
                img = np.full((120, 160, 3), (i * 3) % 255, dtype=np.uint8)
                for pkt in vst.encode(av.VideoFrame.from_ndarray(img, format="rgb24")):
                    out.mux(pkt)
        resampler = av.AudioResampler(format="fltp", layout="mono", rate=44100)
        for frame in inp.decode(ins):
            for f in resampler.resample(frame):
                f.pts = None
                for pkt in ast.encode(f):
                    out.mux(pkt)
        for stream in (ast, vst):
            if stream is not None:
                for pkt in stream.encode(None):
                    out.mux(pkt)


def audio_problems() -> list[str]:
    sys.path.insert(0, str(ROOT))
    from app import audio

    problems: list[str] = []

    def expect(name: str, ok: bool, detail: str = "") -> None:
        print(f"  {'ok ' if ok else 'BAD'} {name}{': ' + detail if detail else ''}")
        if not ok:
            problems.append(f"{name} {detail}".strip())

    with tempfile.TemporaryDirectory() as tmp:
        d = Path(tmp)
        wav = d / "tone.wav"
        tone(wav)
        length = audio.probe_duration(wav)
        expect("probe a WAV", abs(length - 3.0) < 0.05, f"{length:.2f} s")
        pcm = audio.decode(wav)
        expect("decode to 16 kHz", abs(len(pcm) - 48000) < 400, f"{len(pcm)} samples")
        speech = audio.encode_speech_copy(wav, d / "speech.ogg")
        expect("Opus speech copy", speech.exists() and abs(audio.probe_duration(speech) - 3.0) < 0.1)
        (d / "rec.ogg").write_bytes(audio.encode_pcm_opus(pcm, 16000))
        got = len(audio.decode(d / "rec.ogg")) / 16000
        expect("Opus from samples (recordings)", abs(got - 3.0) < 0.1, f"{got:.2f} s")
        for kind in ("opus", "mp3"):
            clip = d / f"clip.{'ogg' if kind == 'opus' else 'mp3'}"
            audio.cut_clip(wav, 0.5, 2.0, clip, kind=kind)
            got = len(audio.decode(clip)) / 16000 if clip.exists() else 0
            expect(f"{kind} clip", 1.3 < got < 1.8, f"{got:.2f} s")
        m4a = d / "phone.m4a"
        write_with_av(wav, m4a, "mp4", "aac", video=False)
        got = len(audio.decode(m4a)) / 16000
        expect("sound from an M4A", abs(got - 3.0) < 0.1, f"{got:.2f} s")
        mp4 = d / "video.mp4"
        write_with_av(wav, mp4, "mp4", "aac", video=True)
        got = len(audio.decode(mp4)) / 16000
        expect("sound from a video file", abs(got - 3.0) < 0.1, f"{got:.2f} s")
    return problems


def main(gpl_allowed: bool) -> int:
    import av

    meta = av._core.library_meta["libavcodec"]
    encoders = {c for c in av.codecs_available if _is(c, "encoder")}
    decoders = {c for c in av.codecs_available if _is(c, "decoder")}
    files = library_files(Path(av.__file__).parent)
    print(f"PyAV {av.__version__}, libavcodec {'.'.join(map(str, meta['version']))}, {meta['license']}")
    print(f"{len(files)} bundled libraries: {', '.join(sorted(p.name.split('-')[0] for p in files))}")

    problems = [] if gpl_allowed else gpl_problems(files, encoders, meta["configuration"])
    problems += [f"encoder missing: {c}" for c in NEED_ENCODERS if c not in encoders]
    problems += [f"decoder missing: {c}" for c in NEED_DECODERS if c not in decoders]
    problems += [f"file type missing: {f}" for f in NEED_FORMATS if f not in av.formats_available]
    print("The desktop's audio jobs:")
    problems += audio_problems()
    for p in problems:
        print(f"PROBLEM: {p}")
    print("FAILED" if problems else "OK: LGPL-only PyAV, and every audio job works")
    return 1 if problems else 0


def _is(name: str, mode: str) -> bool:
    import av

    try:
        av.Codec(name, "w" if mode == "encoder" else "r")
        return True
    except Exception:
        return False


if __name__ == "__main__":
    sys.exit(main("--gpl-allowed" in sys.argv[1:]))
