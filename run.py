"""Start Tamkeen.

    python run.py              # native window
    python run.py --browser    # open in your default browser instead
    python run.py --server --port 8790   # server only (development)
    python run.py --smoke-test # headless self-test (used by CI on packaged builds)
    python run.py "tamkeen://watch?v=<id>"   # open a YouTube video (how other apps ask; see app/applink.py)
    python run.py --background # start with the window hidden (for apps showing the player from /embed)

Only one Tamkeen runs at a time: a second launch hands over to the one already running.
"""

from __future__ import annotations

import argparse
import multiprocessing
import os
import sys

# numpy's maths library (OpenBLAS) sets aside a buffer for every processor thread as soon as numpy loads: about
# 370 MB of the app's memory on a 12-thread computer (506 MB in all; 135 MB with one thread). The app only does small
# sums with it (the heavy work, Whisper and the vowel model, has thread pools of its own), so one thread is plenty.
# Must be set before anything imports numpy.
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")


def main() -> int:
    multiprocessing.freeze_support()
    parser = argparse.ArgumentParser(description="Tamkeen")
    parser.add_argument("--browser", action="store_true", help="open in the default browser instead of a window")
    parser.add_argument("--server", action="store_true", help="run only the local server (no window or browser)")
    parser.add_argument("--port", type=int, default=None, help="fixed port (default: a free one)")
    parser.add_argument("--smoke-test", action="store_true", help="run a headless self-test and exit")
    parser.add_argument("--smoke-audio", default=None, help="audio file for the smoke test")
    parser.add_argument("--background", action="store_true",
                        help="start with the window hidden (another app shows the player from /embed)")
    parser.add_argument("link", nargs="?", default=None, help="a tamkeen://watch?v=<id> link to open")
    args = parser.parse_args()

    link = None
    # The usual app window (not a server, browser or test run): only one runs at a time.
    single = not (args.server or args.browser or args.port or args.smoke_test)
    if args.link or single:
        from app import applink

        if args.link and applink.is_link(args.link):  # anything else is ignored: the app just starts
            link = args.link
            if applink.hand_off(link):
                return 0  # Tamkeen was already running and has the link: no second window
        elif single and applink.hand_off("", show=not args.background):
            return 0  # already running: its window came forward (or, --background, nothing to do)

    if args.smoke_test:
        from app.smoke import run_smoke_test

        return run_smoke_test(args.smoke_audio)

    from app.audio import check_ffmpeg

    ok, message = check_ffmpeg()
    if not ok:
        if sys.stderr is not None:
            print("\n" + "=" * 70 + "\nCannot start: " + message + "\n" + "=" * 70, file=sys.stderr)
        if not getattr(sys, "frozen", False):
            return 1
        # Packaged app: keep going; the UI shows the error banner from /api/status.

    from app.desktop import run

    run(browser=args.browser, port=args.port, headless=args.server, link=link, background=args.background)
    return 0


if __name__ == "__main__":
    sys.exit(main())
