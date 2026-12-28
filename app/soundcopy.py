"""Which copy of an episode a transcript was written from (the twin of web/js/soundcopy.js, which says why).

Many podcast servers put adverts into each download as it is asked for, so two downloads of one episode differ in length and
every word after an advert comes at another moment. What this computer transcribes, it downloaded: here is noted which copy
that was, with fingerprints ("marks") of about one in sixteen of its MP3 frames, so that a device which has to stream the
episode can find where the words are in the copy it is given. Kept in episodes.sound and inside the transcript's file in Drive.
"""

from __future__ import annotations

import base64
import json
import mmap
import zlib
from pathlib import Path
from typing import Any

_KBPS = {1: (0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320),
         2: (0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160)}
_RATES = {3: (44100, 48000, 32000), 2: (22050, 24000, 16000), 0: (11025, 12000, 8000)}
_HASHED = 160
_EVERY = 16
MAX_MARKS = 4_000_000  # characters: far more than the longest episode's


def _frame(buf: bytes | mmap.mmap, i: int) -> tuple[int, float, int] | None:
    """(bytes, seconds, kbps) of the MP3 frame starting at `i`, or None (stt.js mp3Frame)."""
    if i + 4 > len(buf) or buf[i] != 0xFF or (buf[i + 1] & 0xE0) != 0xE0:
        return None
    version, layer = (buf[i + 1] >> 3) & 3, (buf[i + 1] >> 1) & 3
    bitrate, rate_at = buf[i + 2] >> 4, (buf[i + 2] >> 2) & 3
    if version == 1 or layer != 1 or bitrate in (0, 15) or rate_at == 3:
        return None
    kbps, rate = _KBPS[1 if version == 3 else 2][bitrate], _RATES[version][rate_at]
    samples = 1152 if version == 3 else 576
    return samples // 8 * kbps * 1000 // rate + ((buf[i + 2] >> 1) & 1), samples / rate, kbps


def of_mp3(buf: bytes | mmap.mmap, src: str = "") -> dict[str, Any] | None:
    """What is kept for the MP3 `buf`; None when it isn't one."""
    i = 0
    if buf[:3] == b"ID3" and len(buf) >= 10:
        i = 10 + ((buf[6] & 0x7F) << 21 | (buf[7] & 0x7F) << 14 | (buf[8] & 0x7F) << 7 | (buf[9] & 0x7F))
    elif not any((f := _frame(buf, k)) and _frame(buf, k + f[0]) for k in range(min(len(buf), 4096))):
        return None
    marks = bytearray()
    n, seconds, synced = 0, 0.0, False
    kbps, length = 0, 0.0
    size = len(buf)
    while i + 4 <= size:
        f = _frame(buf, i)
        if f is None or i + f[0] > size or (not synced and not _frame(buf, i + f[0])):
            i += 1
            synced = False
            continue
        synced = True
        if not n:
            kbps, length = f[2], f[1]
        elif f[2] != kbps or f[1] != length:
            kbps = -1
        h = zlib.crc32(buf[i + 4:i + min(f[0], 4 + _HASHED)])
        if h % _EVERY == 0:
            marks += h.to_bytes(4, "big") + n.to_bytes(3, "big")
        n += 1
        seconds += f[1]
        i += f[0]
    if not n:
        return None
    return {"v": 1, "src": src, "bytes": size, "seconds": round(seconds, 3), "kbps": max(kbps, 0), "frame": length,
            "marks": base64.b64encode(marks).decode() if kbps > 0 else ""}


def of_file(path: Path, src: str = "", seconds: float | None = None) -> dict[str, Any] | None:
    """What is kept for the file an episode was transcribed from. Never stops a transcription: None when it can't be read."""
    try:
        found = None
        if path.suffix.lower() == ".mp3" and path.stat().st_size:
            with open(path, "rb") as fh, mmap.mmap(fh.fileno(), 0, access=mmap.ACCESS_READ) as buf:
                found = of_mp3(buf, src)  # (read where it lies: an episode can be 130 MB)
        return found or {"v": 1, "src": src, "bytes": path.stat().st_size, "seconds": round(seconds or 0, 3), "kbps": 0,
                         "frame": 0, "marks": ""}
    except (OSError, ValueError):
        return None


def clean(x: Any) -> dict[str, Any] | None:
    """A `sound` that came with a transcript, checked (cleanSound in the twin)."""
    if isinstance(x, str):
        try:
            x = json.loads(x)
        except ValueError:
            return None
    if not isinstance(x, dict) or x.get("v") != 1:
        return None

    def num(v: Any) -> float:
        return v if isinstance(v, (int, float)) and not isinstance(v, bool) and 0 < v < 1e12 else 0

    src, marks = x.get("src"), x.get("marks")
    return {"v": 1, "src": src[:4000] if isinstance(src, str) and src.lower().startswith(("http://", "https://")) else "",
            "bytes": num(x.get("bytes")), "seconds": num(x.get("seconds")), "kbps": num(x.get("kbps")), "frame": num(x.get("frame")),
            "marks": marks if isinstance(marks, str) and len(marks) < MAX_MARKS else ""}


def stored(x: Any) -> str | None:
    """As kept in episodes.sound."""
    c = clean(x)
    return json.dumps(c) if c else None
