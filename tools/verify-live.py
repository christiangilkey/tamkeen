"""Proves the live web app really works, after every release (the owner's ask, 2026-12-14).

On 2026-12-14 GitHub's CDN served some of the app's JS files as empty "200 OK" answers, but only to browsers that
asked for compressed files, so the app hung on "Opening Tamkeen…" or showed a white screen. This script checks
both live addresses for exactly that, and that the app really starts:

1. Files: every file of the local build (docs/app) must be on the live site with the same bytes. Code and data
   files (js, css, html, json, ...) are fetched twice, once asking for compression ("Accept-Encoding: gzip,
   deflate, br", what browsers send) and once with no Accept-Encoding header, and each answer is unpacked and
   compared by size and SHA-256. Of the binary files (images, fonts, word data) a random 150 get a HEAD request
   (size only) and a random 20 are fetched in full both ways (--full fetches all of them). js/version.js must say
   the expected version.
   Gentle on purpose: GitHub Pages answers "429 Too Many Requests" to an address that asks too much, and then
   that whole internet connection (the owner's phone and PC included) sees "Rate limit exceeded" instead of the
   app for a while. That happened on 2026-12-14 after about 17,000 requests in an hour. So the requests go
   10 a second at most (about 1,550 a site, 5-6 minutes for both), and the first 429 stops everything.
2. Browser: the app is opened in a fresh WebKit (Safari's engine) and Chromium (Chrome's) phone-sized page. It
   passes when the welcome screen ("Which language are you learning?") or another screen has replaced the
   "Opening Tamkeen…" mark within 30 s, without the page reloading itself (the 20 s self-rescue in index.html).
   The page's own version.js must say the expected version. Page errors are listed.
3. Never a visitor: inside the test browser every request to a host other than the site itself is blocked
   (Supabase's "here" count, sign-ins, fonts, anything), WebSockets too, and service workers are off, so the
   owner's user numbers never move. The app's code is not changed. Plain file fetches (step 1) never run the app.

Run (from podcast-studio, with the project's .venv, which has Playwright 1.66 + WebKit + Chromium):
    .venv/Scripts/python tools/verify-live.py                     # both addresses, files + both browsers
    .venv/Scripts/python tools/verify-live.py --site github       # only christiangilkey.github.io/tamkeen/app/
    .venv/Scripts/python tools/verify-live.py --files-only        # no browser
    .venv/Scripts/python tools/verify-live.py --expect-version 0.95.0
Prints one PASS/FAIL line per address and check (files, webkit, chromium), the details of every failure under it,
and exits with 1 when anything failed (2 when it couldn't run at all). Light enough to run on a schedule later
(one address, `--files-only`, would be about 2.5 minutes).
"""

import argparse
import asyncio
import gzip
import hashlib
import http.client
import os
import random
import re
import subprocess
import sys
import threading
import time
import zlib
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlparse

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "docs" / "app"
SITES = {
    "github": "https://christiangilkey.github.io/tamkeen/app/",
    "learntamkeen": "https://learntamkeen.com/app/",
}
# Fetched whole, both ways, every time: the files whose loss stops the app (and the small text it reads).
CODE_EXT = {".js", ".mjs", ".css", ".html", ".json", ".webmanifest", ".md", ".txt", ""}
BROWSER_AE = "gzip, deflate, br"
UA = "tamkeen-verify-live/1 (release check)"
BOOT_LIMIT_S = 30
WELCOME = "Which language are you learning?"
ENGINES = ("webkit", "chromium")
PROBE = "https://ktzgcohmgmbccvegwxqz.supabase.co/rest/v1/"  # the app's Supabase (web/js/social.js SUPABASE_URL)
DEVICES = {"webkit": "iPhone 13", "chromium": "Pixel 7"}  # most students use Safari on an iPhone


class RateLimited(Exception):
    """GitHub Pages said 429: stop asking at once, or the block on this connection only grows."""


# ---------------------------------------------------------------- 1. files

def local_version():
    m = re.search(r'APP_VERSION = "([^"]+)"', (BUILD / "js" / "version.js").read_text(encoding="utf-8"))
    return m.group(1) if m else None


def build_files():
    """Every file of the build: (path relative to docs/app with /, size, sha256)."""
    out = []
    for p in sorted(BUILD.rglob("*")):
        if p.is_file():
            data = p.read_bytes()
            out.append((p.relative_to(BUILD).as_posix(), len(data), hashlib.sha256(data).hexdigest()))
    return out


def unpack(body, encoding):
    enc = (encoding or "").strip().lower()
    if enc in ("", "identity"):
        return body
    if enc == "gzip":
        return gzip.decompress(body)
    if enc == "deflate":
        try:
            return zlib.decompress(body)
        except zlib.error:
            return zlib.decompress(body, -zlib.MAX_WBITS)
    if enc == "br":
        import brotli  # only needed if the CDN ever starts answering in brotli
        return brotli.decompress(body)
    raise ValueError(f"unknown Content-Encoding {encoding!r}")


class Fetcher:
    """One kept-open HTTPS connection per thread, with a retry for network trouble (not for wrong answers)."""

    def __init__(self, base, rate):
        u = urlparse(base)
        self.gap = 1 / rate if rate > 0 else 0
        self.slot, self.slot_lock = 0.0, threading.Lock()
        self.stopped = threading.Event()
        self.sent = 0
        self.host, self.port, self.prefix = u.hostname, u.port, u.path
        self.cls = http.client.HTTPConnection if u.scheme == "http" else http.client.HTTPSConnection  # http: local tests
        self.local = threading.local()

    def _conn(self, fresh=False):
        c = getattr(self.local, "conn", None)
        if fresh or c is None:
            if c is not None:
                c.close()
            c = self.local.conn = self.cls(self.host, self.port, timeout=30)
        return c

    def _wait_turn(self):
        """At most `rate` requests a second, shared by all threads."""
        with self.slot_lock:
            now = time.monotonic()
            t = max(now, self.slot)
            self.slot = t + self.gap
            self.sent += 1
        if t > now:
            time.sleep(t - now)

    def request(self, method, rel, accept_encoding):
        path = self.prefix + quote(rel)
        last = None
        for attempt in range(3):
            if self.stopped.is_set():
                raise RateLimited()
            self._wait_turn()
            try:
                c = self._conn(fresh=attempt > 0)
                # skip_accept_encoding: http.client would otherwise add "Accept-Encoding: identity" itself;
                # the "no header at all" case must really send none.
                c.putrequest(method, path, skip_accept_encoding=True)
                c.putheader("User-Agent", UA)
                if accept_encoding:
                    c.putheader("Accept-Encoding", accept_encoding)
                c.endheaders()
                r = c.getresponse()
                body = r.read()
                if r.status == 429:
                    self.stopped.set()
                    raise RateLimited()
                if r.status >= 500 and attempt < 2:
                    last = f"HTTP {r.status}"
                    time.sleep(1 + attempt)
                    continue
                return r.status, {k.lower(): v for k, v in r.getheaders()}, body
            except (OSError, http.client.HTTPException) as e:
                last = f"{type(e).__name__}: {e}"
                time.sleep(1 + attempt)
        raise ConnectionError(last)


def check_get(f, rel, size, sha, accept_encoding):
    label = "gzip" if accept_encoding else "no-AE"
    try:
        status, h, body = f.request("GET", rel, accept_encoding)
    except ConnectionError as e:
        return f"{rel} [{label}]: no answer ({e})"
    if status != 200:
        return f"{rel} [{label}]: HTTP {status}"
    cl = h.get("content-length")
    if cl is not None and int(cl) != len(body):
        return f"{rel} [{label}]: cut short, Content-Length {cl} but {len(body)} bytes arrived"
    enc = h.get("content-encoding", "")
    if not body and size:
        return f"{rel} [{label}]: EMPTY 200 answer (0 bytes{', ' + enc if enc else ''}), local file is {size} bytes"
    try:
        data = unpack(body, enc)
    except Exception as e:  # noqa: BLE001 (a broken gzip is exactly what this looks for)
        return f"{rel} [{label}]: can't unpack its {enc or 'plain'} answer ({len(body)} bytes): {e}"
    if len(data) != size or hashlib.sha256(data).hexdigest() != sha:
        return (f"{rel} [{label}]: differs, live {len(data)} bytes{' (' + enc + ')' if enc else ''},"
                f" local {size} bytes")
    return None


def check_head(f, rel, size):
    try:
        status, h, _ = f.request("HEAD", rel, None)
    except ConnectionError as e:
        return f"{rel} [HEAD]: no answer ({e})"
    if status != 200:
        return f"{rel} [HEAD]: HTTP {status}"
    cl = h.get("content-length")
    if cl is None:  # no size given: fetch it after all
        return None
    if int(cl) != size:
        return f"{rel} [HEAD]: live {cl} bytes, local {size} bytes"
    return None


def check_files(base, files, expect, full, sample, heads, workers, rate, rng):
    """Returns (problems, summary, rate_limited)."""
    f = Fetcher(base, rate)
    jobs = []
    code = [x for x in files if full or Path(x[0]).suffix.lower() in CODE_EXT]
    rest = [x for x in files if not (full or Path(x[0]).suffix.lower() in CODE_EXT)]
    sampled = rng.sample(rest, min(sample, len(rest)))
    sampled_set = {x[0] for x in sampled}
    others = [x for x in rest if x[0] not in sampled_set]
    headed = others if heads < 0 else rng.sample(others, min(heads, len(others)))
    for rel, size, sha in code + sampled:
        jobs.append((check_get, rel, size, sha, BROWSER_AE))
        jobs.append((check_get, rel, size, sha, None))
    for rel, size, _ in headed:
        jobs.append((check_head, rel, size))
    rng.shuffle(jobs)  # spread the two fetches of one file apart, and the kinds of file

    def run(j):
        try:
            return j[0](f, *j[1:])
        except RateLimited:
            return None

    t0 = time.time()
    with ThreadPoolExecutor(workers) as pool:
        problems = [p for p in pool.map(run, jobs) if p]
    # The version the live site says (both ways, so a cached old copy for one encoding shows up too).
    for ae in (BROWSER_AE, None):
        if f.stopped.is_set():
            break
        try:
            status, h, body = f.request("GET", "js/version.js", ae)
            m = re.search(r'APP_VERSION = "([^"]+)"', unpack(body, h.get("content-encoding", "")).decode("utf-8", "replace"))
            live = m.group(1) if m else None
        except Exception as e:  # noqa: BLE001
            live = f"? ({e})"
        if live != expect:
            problems.append(f"js/version.js [{'gzip' if ae else 'no-AE'}]: live says {live!r}, expected {expect!r}")
    summary = (f"{len(code)} code files x2 encodings, {len(sampled)} sampled binaries x2, "
               f"{len(headed)} more by size (HEAD), {len(others) - len(headed)} binaries not asked for; "
               f"{f.sent} requests in {time.time() - t0:.0f} s")
    if f.stopped.is_set():
        problems.insert(0, f"RATE LIMITED: GitHub Pages answered 429 Too Many Requests after {f.sent} requests, so the "
                           "check stopped at once (asking more only makes the block on this connection last longer). "
                           "Nothing is known to be wrong with the site; wait 15 minutes or more and run it again.")
    return problems, summary, f.stopped.is_set()


# ---------------------------------------------------------------- 2. + 3. the browser

async def check_browser(pw, engine, base, expect):
    """Opens the app like a first-time visitor, with everything but the site itself blocked."""
    site_host = urlparse(base).hostname
    problems, notes = [], []
    blocked, leaked, errors, own_bad = Counter(), [], [], []
    loads = 0
    browser = await getattr(pw, engine).launch()
    try:
        ctx = await browser.new_context(**pw.devices[DEVICES[engine]], service_workers="block")

        async def gate(route):
            u = urlparse(route.request.url)
            if u.scheme in ("http", "https") and u.hostname != site_host:
                blocked[u.hostname] += 1
                await route.abort("blockedbyclient")
            else:
                await route.continue_()

        async def gate_ws(ws):
            blocked[urlparse(ws.url).hostname + " (websocket)"] += 1
            await ws.close()  # never connected: the socket is answered here and closed

        await ctx.route("**/*", gate)
        await ctx.route_web_socket(re.compile(".*"), gate_ws)
        # A request to another host that got through anyway would be a leak: listed, and a failure.
        ctx.on("requestfinished", lambda r: leaked.append(r.url) if urlparse(r.url).hostname not in (site_host, None) and urlparse(r.url).scheme in ("http", "https") else None)
        page = await ctx.new_page()

        def on_load(_):
            nonlocal loads
            loads += 1

        page.on("load", on_load)
        page.on("pageerror", lambda e: errors.append(str(e).splitlines()[0][:300]))
        page.on("response", lambda r: own_bad.append(f"HTTP {r.status} {r.url}") if r.status >= 400 and urlparse(r.url).hostname == site_host else None)
        page.on("requestfailed", lambda r: own_bad.append(f"failed {r.url} ({r.failure})") if urlparse(r.url).hostname == site_host else None)

        t0 = time.time()
        await page.goto(base, wait_until="commit", timeout=BOOT_LIMIT_S * 1000)
        state = None
        while time.time() - t0 < BOOT_LIMIT_S:
            state = await page.evaluate("""(welcome) => {
                const v = document.getElementById('view');
                if (!v) return 'no-view';
                if (v.querySelector('.boot-mark')) return 'opening';
                if ((document.body.innerText || '').includes(welcome)) return 'welcome';
                return v.children.length ? 'screen' : 'empty';
            }""", WELCOME)
            if state in ("welcome", "screen") and loads >= 1:
                break
            await page.wait_for_timeout(250)
        took = time.time() - t0
        if state not in ("welcome", "screen"):
            body = (await page.evaluate("document.body ? document.body.innerText : ''"))[:160].replace("\n", " | ")
            problems.append(f"not started after {BOOT_LIMIT_S} s: {state} (page shows: {body!r})")
        else:
            await page.wait_for_timeout(2000)  # a moment for late errors or a reload
            notes.append(f"{'welcome screen' if state == 'welcome' else 'a screen'} in {took:.1f} s")
            try:
                live = await page.evaluate("import('./js/version.js').then(m => m.APP_VERSION)")
            except Exception as e:  # noqa: BLE001
                live = f"? ({str(e).splitlines()[0]})"
            if live != expect:
                problems.append(f"the page runs version {live!r}, expected {expect!r}")
            else:
                notes.append(f"v{live}")
        # Proof the gate is shut: the page asks Supabase's bare address (not the "here" count) and must be refused.
        probe = await page.evaluate("u => fetch(u, {cache: 'no-store'}).then(() => 'through', () => 'blocked')", PROBE)
        if probe != "blocked":
            problems.append(f"the block test reached {PROBE}: outside requests are NOT blocked")
        if loads > 1:
            problems.append(f"the page loaded {loads} times (it reloaded itself: the 20 s self-rescue or a load failure)")
        if leaked:
            problems.append("requests to other hosts got through: " + ", ".join(sorted(set(leaked))[:5]))
        problems += [f"page error: {e}" for e in errors]
        if any(b.startswith("HTTP 429 ") for b in own_bad):
            problems.insert(0, "RATE LIMITED: GitHub Pages answered 429 Too Many Requests to the page; the remaining "
                               "browser checks are skipped. Wait 15 minutes or more and run it again.")
        for b in sorted(set(own_bad))[:10]:
            notes.append(f"warning: {b}")
        notes.append("blocked (1 is the block test) " + (", ".join(f"{h} x{n}" for h, n in blocked.most_common()) if blocked else "nothing (no outside requests)"))
        await ctx.close()
    finally:
        await browser.close()
    return problems, notes


async def run_browsers(targets, engines, expect, results):
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        for name, base in targets:
            for engine in engines:
                try:
                    problems, notes = await check_browser(pw, engine, base, expect)
                except Exception as e:  # noqa: BLE001
                    problems, notes = [f"couldn't run: {str(e).splitlines()[0][:300]}"], []
                results.append((name, engine, problems, notes))
                report(name, engine, problems, "; ".join(n for n in notes if not n.startswith("warning:")),
                       [n for n in notes if n.startswith("warning:")])
                if problems and problems[0].startswith("RATE LIMITED"):
                    return


# ---------------------------------------------------------------- output

def report(name, check, problems, summary, extra=()):
    print(f"{'FAIL' if problems else 'PASS'}  {name:<13} {check:<9} "
          + (f"{len(problems)} problem(s); {summary}" if problems else summary), flush=True)
    for p in problems[:200]:
        print(f"      - {p}", flush=True)
    if len(problems) > 200:
        print(f"      ... and {len(problems) - 200} more", flush=True)
    for x in extra:
        print(f"      {x}", flush=True)


def main():
    ap = argparse.ArgumentParser(description="Check that the live Tamkeen web app matches the build and starts.")
    ap.add_argument("--site", action="append",
                    help="github, learntamkeen, all (default) or a full https://…/app/ address; repeatable")
    ap.add_argument("--files-only", action="store_true", help="only the file check, no browser")
    ap.add_argument("--browser-only", action="store_true", help="only the browser check")
    ap.add_argument("--engine", action="append", choices=ENGINES, help="webkit and/or chromium (default both)")
    ap.add_argument("--expect-version", help="the version the live site must have (default: docs/app's)")
    ap.add_argument("--full", action="store_true", help="fetch every binary file in full too (about 50 MB a site)")
    ap.add_argument("--sample", type=int, default=20, help="binary files fetched in full, at random (default 20)")
    ap.add_argument("--heads", type=int, default=150,
                    help="other binary files checked by size with HEAD, at random (default 150; -1 = all, ~2,800)")
    ap.add_argument("--workers", type=int, default=4, help="file requests at once (default 4)")
    ap.add_argument("--rate", type=float, default=10,
                    help="most file requests a second (default 10; GitHub Pages locks out addresses that ask too much)")
    ap.add_argument("--seed", type=int, help="fix the random sample")
    a = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # the Windows console's own code page mangles "…"

    names = a.site or ["all"]
    targets = []
    for n in names:
        if n == "all":
            targets += list(SITES.items())
        elif n in SITES:
            targets.append((n, SITES[n]))
        elif n.startswith("https://") or n.startswith("http://"):
            targets.append((urlparse(n).hostname, n if n.endswith("/") else n + "/"))
        else:
            ap.error(f"unknown site {n!r}")
    targets = list(dict.fromkeys(targets))

    if not (BUILD / "js" / "version.js").exists():
        print(f"No build at {BUILD}: run webapp/build-web.mjs first.")
        return 2
    built = local_version()
    expect = a.expect_version or built
    print(f"Tamkeen live check: expecting v{expect} (docs/app is v{built})", flush=True)
    failed = False
    if a.expect_version and built != a.expect_version:
        print(f"FAIL  {'local build':<13} {'version':<9} docs/app is v{built}, not v{a.expect_version}: "
              "the file comparison would be against the wrong build", flush=True)
        failed = True
    try:
        dirty = subprocess.run(["git", "status", "--porcelain", "--", "docs/app"], cwd=ROOT, capture_output=True,
                               text=True, timeout=60).stdout.strip()
        if dirty:
            print(f"      warning: docs/app has uncommitted changes ({len(dirty.splitlines())} files): "
                  "it may not be what was released", flush=True)
    except Exception:  # noqa: BLE001
        pass

    if not a.browser_only:
        files = build_files()
        rng = random.Random(a.seed)
        for name, base in targets:
            problems, summary, limited = check_files(base, files, expect, a.full, a.sample, a.heads, a.workers,
                                                     a.rate, rng)
            report(name, "files", problems, summary)
            failed |= bool(problems)
            if limited:
                print("RESULT: FAIL (rate limited: the other checks were skipped so the block ends sooner)", flush=True)
                return 1

    if not a.files_only:
        results = []
        try:
            asyncio.run(run_browsers(targets, a.engine or list(ENGINES), expect, results))
        except ImportError:
            print("FAIL  browser: Playwright isn't installed in this Python. Use the project's .venv "
                  "(uv pip install --python .venv/Scripts/python.exe playwright==1.66.0, then "
                  ".venv/Scripts/python -m playwright install chromium webkit)", flush=True)
            return 2
        failed |= any(p for _, _, p, _ in results)

    print("RESULT:", "FAIL" if failed else "PASS", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
