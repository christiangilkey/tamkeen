"""Does anything move when an answer is picked? A measured check, in a hidden browser (Edge or Chrome over its
debugging port). The owner, 2026-12-01: "Fix all issues like this where things shift when selecting a response".

    python -u tools/design/steady.py OUTDIR --case practice|spot|known|farm
        [--width 412] [--height 915] [--lang en] [--data FOLDER] [--repo PATH] [--browser PATH] [--tag NAME]

For each screen it records where the answer buttons and everything round them are laid out (their layout boxes, which
an animation's transform doesn't change), picks an answer, records them again while the feedback shows (three times
over, so that something that moves and comes back is caught too), and again on the next question. Any difference is
printed in pixels, pictures of before and after go to OUTDIR, and it ends with exit code 1 if anything moved.

It starts the app's own server itself, on a new data folder in the temp folder that it fills with test words and
removes at the end (--data FOLDER uses one of yours and keeps it). It stops at once if the folder is signed in to
Google Drive: a test must never write to a real Drive. --repo runs the app from another copy of the code (a clean copy of a commit, say, to measure
"before"). It needs the `websockets` package, which the app's own server already brings.

The screens it knows (`--case`):
  practice  the games' Review round under the pond: five questions, wrong and right answers, long meanings
  spot      the games' spot check over the docked cards
  known     the check before a unit of a word course is marked known (Content, Words)
  farm      the farm's question for watering and digging up
To add a screen: write an `async def case_xxx(page)` that opens it and calls
`await picked(page, name, parts, pick_js)` for each answer (`parts`: CSS selectors of everything that must stay
put), and `await compare(...)` against the record of the question before.
"""
import asyncio
import base64
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

if len(sys.argv) < 2 or sys.argv[1].startswith("-"):
    raise SystemExit(__doc__)
OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
ARGS = dict(zip(sys.argv[2::2], sys.argv[3::2]))
REPO = Path(ARGS["--repo"]) if "--repo" in ARGS else Path(__file__).resolve().parents[2]
CASE = ARGS.get("--case", "practice")
W = int(ARGS.get("--width", 412))
H = int(ARGS.get("--height", 915))
LANG = ARGS.get("--lang", "en")
TAG = ARGS.get("--tag", f"{CASE}-{W}x{H}-{LANG}")


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


SERVER_PORT = free_port()  # (ports nobody is using: two runs, or a browser left over from one, never share)
URL = f"http://localhost:{SERVER_PORT}"
PORT = free_port()
# Each run starts from nothing: a new data folder and a new browser profile in the temp folder, removed at the end. (A
# run leaves cards due and a game played, and the next run's screen would open differently: the Review round is only
# offered when no card is due.) --data and --profile use a folder of yours instead, and leave it there.
for old in Path(tempfile.gettempdir()).glob("tamkeen-steady-*"):  # (an earlier run's, if it could not remove its own)
    try:
        if time.time() - old.stat().st_mtime > 600:
            shutil.rmtree(old, ignore_errors=True)
    except OSError:
        pass  # (another run, started at the same moment, has just removed it)
OWN = Path(tempfile.mkdtemp(prefix="tamkeen-steady-")) if "--data" not in ARGS or "--profile" not in ARGS else None
DATA = Path(ARGS["--data"]) if "--data" in ARGS else OWN / "data"
PROFILE = Path(ARGS["--profile"]) if "--profile" in ARGS else OWN / "browser"
BROWSERS = [r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            shutil.which("msedge") or "", shutil.which("google-chrome") or "", shutil.which("chromium") or ""]
EDGE = ARGS.get("--browser") or next((b for b in BROWSERS if b and Path(b).exists()), "")
if not EDGE:
    raise SystemExit("No Edge or Chrome found: give one with --browser PATH")

import websockets  # noqa: E402

RESULTS = []  # (name, moved px, notes)


class Page:
    def __init__(self, ws):
        self.ws = ws
        self.n = 0
        self.waiting = {}

    async def pump(self):
        async for raw in self.ws:
            msg = json.loads(raw)
            if "id" in msg and msg["id"] in self.waiting:
                self.waiting.pop(msg["id"]).set_result(msg)

    async def send(self, method, params=None):
        self.n += 1
        i = self.n
        fut = asyncio.get_event_loop().create_future()
        self.waiting[i] = fut
        await self.ws.send(json.dumps({"id": i, "method": method, "params": params or {}}))
        return await asyncio.wait_for(fut, 40)

    async def js(self, code):
        r = await self.send("Runtime.evaluate", {"expression": f"(async () => {{ {code} }})()", "awaitPromise": True, "returnByValue": True})
        res = r.get("result", {})
        if "exceptionDetails" in res:
            raise RuntimeError(json.dumps(res["exceptionDetails"])[:900])
        return res.get("result", {}).get("value")

    async def key(self, key):
        await self.js(f"document.dispatchEvent(new KeyboardEvent('keydown', {{key: {json.dumps(key)}, bubbles: true}}));")

    async def shot(self, name):
        r = await self.send("Page.captureScreenshot", {"format": "png"})
        path = OUT / f"{TAG}-{name}.png"
        path.write_bytes(base64.b64decode(r["result"]["data"]))
        return path


# The measuring part, in the page. A layout box is where an element is laid out (offsets summed up to the page), so a
# shake or a pop played with a transform doesn't count as moving: only a real change of layout does.
MEASURE = """window.__st = (() => {
  const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const box = (e) => { let x = 0, y = 0; for (let n = e; n; n = n.offsetParent) { x += n.offsetLeft - (n === e ? 0 : n.scrollLeft); y += n.offsetTop - (n === e ? 0 : n.scrollTop); }
    return [x, y, e.offsetWidth, e.offsetHeight]; };
  const snap = (sels) => Object.fromEntries(sels.map((s) => [s, [...document.querySelectorAll(s)].filter(vis).map(box)]));
  const diff = (a, b) => { let max = 0; const notes = [];
    for (const s of Object.keys(a)) {
      if (a[s].length !== b[s].length) { notes.push(s + ': ' + a[s].length + ' -> ' + b[s].length + ' on screen'); max = Math.max(max, 999); continue; }
      a[s].forEach((r, i) => r.forEach((n, k) => { const d = Math.abs(n - b[s][i][k]); if (d > max) max = d; if (d > 0) notes.push(s + '[' + i + '] ' + ['left', 'top', 'width', 'height'][k] + ' ' + n + ' -> ' + b[s][i][k]); })); }
    return { max, notes: notes.slice(0, 5) }; };
  return { snap, diff };
})(); return 1;"""


async def picked(page, name, parts, pick_js, settle=0.45, shots=True):
    """Record `parts` (CSS selectors), run `pick_js` (the answer), and record again while the feedback shows, a few times
    over, so that something that moves and comes back is caught too. Returns the 'after' record."""
    sels = json.dumps(parts)
    before = await page.js(f"return JSON.stringify(window.__st.snap({sels}));")
    if shots:
        await page.shot(f"{name}-1-before")
    await page.js(pick_js + "; return 1;")
    worst, notes, after = 0, [], before
    for wait in (0.05, 0.15, settle):
        await asyncio.sleep(wait)
        out = json.loads(await page.js(f"const now = window.__st.snap({sels}); return JSON.stringify({{ d: window.__st.diff({before}, now), now }});"))
        after = json.dumps(out["now"])
        if out["d"]["max"] > worst:
            worst, notes = out["d"]["max"], out["d"]["notes"]
    if shots:
        await page.shot(f"{name}-2-after")
    counts = {s: len(v) for s, v in json.loads(before).items()}
    RESULTS.append((name, worst, notes))
    first = (json.loads(before).get(parts[0]) or [[0, 0, 0, 0]])[0]
    print(f"  {name:34s} {'OK   nothing moved' if worst == 0 else 'MOVED ' + str(worst) + ' px'}   ({sum(counts.values())} parts measured; the first answer's top: {first[1]})")
    for n in notes:
        print("        " + n)
    return after


async def compare(page, name, parts, before):
    """Against an earlier record (the question before): the same parts in the same places?"""
    sels = json.dumps(parts)
    out = json.loads(await page.js(f"return JSON.stringify(window.__st.diff({before}, window.__st.snap({sels})));"))
    RESULTS.append((name, out["max"], out["notes"]))
    print(f"  {name:34s} {'OK   same places' if out['max'] == 0 else 'DIFFERENT by ' + str(out['max']) + ' px'}")
    for n in out["notes"]:
        print("        " + n)


WORDS = [("كتاب", "book"), ("بيت", "house"), ("شمس", "sun"), ("قمر", "moon"), ("ماء", "water"), ("خبز", "bread"), ("باب", "door"), ("ولد", "boy"),
         ("بنت", "girl"), ("مدرسة", "school"), ("سيارة", "car"), ("طريق", "road"), ("مدينة", "city"), ("بحر", "sea"), ("جبل", "mountain"), ("نهر", "river"),
         ("شجرة", "tree"), ("زهرة", "flower"), ("قلم", "pen"), ("ورقة", "paper"), ("طاولة", "table"), ("كرسي", "chair"), ("نافذة", "window"), ("سماء", "sky"),
         ("نجمة", "star"), ("طعام", "food"), ("حليب", "milk"), ("شاي", "tea"), ("قهوة", "coffee"), ("سوق", "market"), ("صديق", "friend"), ("عائلة", "family"),
         ("أم", "mother"), ("أب", "father"), ("أخ", "brother"), ("أخت", "sister"), ("يد", "hand"), ("عين", "eye"), ("قلب", "heart"), ("رأس", "head"),
         ("يوم", "day"), ("ليل", "night"), ("صباح", "morning"), ("مساء", "evening"), ("وقت", "time"), ("سنة", "year"), ("شهر", "month"), ("أسبوع", "week"),
         ("عمل", "work"), ("مال", "money"), ("لغة", "language"), ("كلمة", "word"), ("سؤال", "question"), ("جواب", "answer"), ("درس", "lesson"), ("حلم", "dream"),
         ("طبيب", "doctor"), ("مطبخ", "kitchen"), ("حديقة", "garden"), ("قطة", "cat"),
         ("جامعة الدول العربية", "the League of Arab States, the organisation of Arab countries founded in Cairo in 1945"),
         ("على الرغم من ذلك", "in spite of that; nevertheless; even so (a long meaning that wraps over several lines in a narrow button)")]

RP_PARTS = [".rp-check .rp-opt", ".rp-check .rp-check-word", ".rp-check .rp-check-ask", ".rp-check .rp-check-bar", ".rp-check .rp-practice-note",
            ".rp-check .rp-check-head > b", ".rp-check .rp-practice-done", ".rp-check"]


async def open_pond(page, new_per_day):
    await page.js(f"localStorage.setItem('reviewNewPerDay', '{new_per_day}'); return 1;")
    await page.send("Page.reload", {"ignoreCache": True})
    await asyncio.sleep(3.5)
    await page.js(MEASURE)
    return await page.js("""const m = await import('/js/game/fishing-ui.js'); m.openPond(); await new Promise((r) => setTimeout(r, 2800));
        return document.querySelector('.rv.rv-docked') ? 'docked' : 'no docked reviewer';""")


async def case_practice(page):
    """The practice round under the pond (the summary's Review button): several questions, wrong and right answers."""
    print("  pond:", await open_pond(page, 0))
    await page.js("const b = document.querySelector('.rv-practice'); if (b) b.click(); await new Promise((r) => setTimeout(r, 900)); return 1;")
    last = None
    for n in range(1, 6):
        if await page.js("const b = document.querySelector('.rp-check'); return !b || b.hidden;"):
            print("  no practice box")
            RESULTS.append(("practice box", 999, ["it did not open"]))
            return
        if last is not None:
            await compare(page, f"question {n} against question {n - 1}", [".rp-check .rp-opt", ".rp-check .rp-check-head > b", ".rp-check"], last)
        # the first answer wrong on purpose (the last button is rarely the right one twice), then others
        pick = "const o = [...document.querySelectorAll('.rp-check .rp-opt')]; o[" + str((n * 3) % 4) + "].click()"
        await picked(page, f"practice question {n}", RP_PARTS, pick, shots=n <= 2)
        said = await page.js("const v = [...document.querySelectorAll('.rp-check-verdict:not(.steady-ghost), .rp-check-said')].filter((e) => !e.hidden && e.getClientRects().length).map((e) => e.textContent.trim()); return v.join(' / ');")
        print(f"        it said: {said}")
        last = await page.js(f"return JSON.stringify(window.__st.snap({json.dumps(['.rp-check .rp-opt', '.rp-check .rp-check-head > b', '.rp-check'])}));")
        await asyncio.sleep(2.3)
    await page.js("const d = document.querySelector('.rp-practice-done'); if (d) d.click(); return 1;")


async def case_spot(page):
    """A spot check over the docked cards: every remembered card asks for one (the dice are told to), two cards later."""
    print("  pond:", await open_pond(page, 50))
    await page.js("""const real = Math.random; Math.random = () => (new Error().stack.includes('/game/spotcheck.js') ? 0 : real()); return 1;""")
    seen = 0
    for n in range(12):
        # (open and not yet answered: a key meant for the card under it can answer a check that opened just then, and
        # that one is on its way out, so it is left alone)
        box = await page.js("const b = document.querySelector('.rp-check'); return !b || b.hidden ? '' : b.querySelector('.rp-opt:not(:disabled)') ? 'open' : 'answered';")
        if box == "answered":
            await asyncio.sleep(1.2)
            continue
        if box:
            seen += 1
            pick = "const o = [...document.querySelectorAll('.rp-check .rp-opt')]; o[" + str(seen % 4) + "].click()"
            await picked(page, f"spot check {seen}", RP_PARTS, pick, shots=seen <= 2)
            print("        it said:", await page.js("const v = document.querySelector('.rp-check-verdict:not(.steady-ghost)'); return v && !v.hidden ? v.textContent.trim() : '';"))
            # is the verdict in view, or under the bottom of the screen / the box?
            print("        verdict in view:", await page.js("""const v = document.querySelector('.rp-check-verdict:not(.steady-ghost)'); const b = document.querySelector('.rp-check');
                if (!v || v.hidden) return 'none'; const r = v.getBoundingClientRect(), br = b.getBoundingClientRect();
                const low = Math.min(innerHeight, br.bottom);
                return (r.bottom <= low + 0.5 ? 'yes' : 'NO, cut by ' + Math.round(r.bottom - low) + 'px') + '; box ' + Math.round(br.top) + '..' + Math.round(br.bottom) + ' of ' + innerHeight
                  + ', scroll ' + b.scrollHeight + '/' + b.clientHeight + ', lifted ' + (b.style.top || '0') + ', rows ' + [...b.querySelectorAll('.rp-opt')].map((o) => o.offsetHeight).join(' ');"""))
            await asyncio.sleep(2.6)
            if seen >= 3:
                break
            continue
        await page.key(" ")
        await asyncio.sleep(1.7)
        await page.key("2")
        await asyncio.sleep(1.5)
    if not seen:
        RESULTS.append(("spot check", 999, ["none came up"]))
        print("  no spot check came up")


async def case_known(page):
    """The check before a unit of a word course is marked known (Content, Words): a popup with a word and four meanings."""
    await page.js(MEASURE)
    words = [{"n": i + 1, "word": w, "meaning": m} for i, (w, m) in enumerate(WORDS[-22:])]
    await page.js("const m = await import('/js/components/courseknown.js'); const words = " + json.dumps(words, ensure_ascii=False) + """;
        m.openUnitCheck({ unit: { n: 1, words }, known: new Set(), pool: words, lang: 'ar', onPass() {} }); await new Promise((r) => setTimeout(r, 700)); return 1;""")
    parts = [".ck .ck-opt", ".ck .ck-word", ".ck .ck-ask", ".ck .ck-bar", ".ck .ck-head", ".modal-box"]
    for n in range(1, 5):
        if not await page.js("return !!document.querySelector('.ck .ck-opt');"):
            RESULTS.append(("known check", 999, ["it did not open"]))
            print("  no known check")
            return
        await picked(page, f"known check question {n}", parts, "document.querySelectorAll('.ck .ck-opt')[" + str(n % 4) + "].click()", settle=0.35, shots=n <= 2)
        await asyncio.sleep(1.6)
    await page.js("const x = document.querySelector('.modal-back'); if (x) x.remove(); return 1;")


async def case_farm(page):
    """The farm's own question card (watering, digging up): a popup, on the bottom of a phone's screen."""
    await page.js(MEASURE)
    key = await page.js("""const { getGame, saveGame } = await import('/js/game/game.js'); const farm = await import('/js/game/farm.js');
        const g = getGame(); const f = farm.farmOf(g); const crop = farm.CROPS.find((c) => !c.rare && farm.inSeason(c)) || farm.CROPS[0];
        const spot = farm.spots(g)[0]; const key = spot.key || spot.k || (Array.isArray(spot) ? spot.join(',') : String(spot));
        f.seeds = f.seeds || {}; f.seeds[crop.id] = 9; const r = farm.plant(g, key, crop.id); saveGame();
        return JSON.stringify({ key, crop: crop.id, planted: r, state: !!farm.plantState(g, key) });""")
    print("  farm:", key)
    key = json.loads(key)["key"]
    parts = [".farm-q .lbq-opt", ".farm-q .lbq-prompt", ".farm-q .lbq-ask", ".farm-q .farm-q-title", ".farm-q .farm-q-scene", ".farm-q .farm-q-progress", ".farm-q"]
    for n, (job, fn) in enumerate([("watering", "askToWater"), ("watering again", "askToWater"), ("digging up", "askToDig")], 1):
        await page.js(f"const m = await import('/js/game/farm-ui.js'); window.__job = m.{fn}({json.dumps(key)}); await new Promise((r) => setTimeout(r, 900)); return 1;")
        if not await page.js("return !!document.querySelector('.farm-q .lbq-opt');"):
            RESULTS.append((f"farm {job}", 999, ["no question card"]))
            print(f"  no farm card for {job}")
            continue
        await picked(page, f"farm {job}", parts, "document.querySelectorAll('.farm-q .lbq-opt')[" + str(n % 4) + "].click()", settle=0.5)
        print("        it said:", await page.js("const v = document.querySelector('.farm-q .lbq-verdict:not(.steady-ghost)'); return v && !v.hidden ? v.textContent.trim() : '';"))
        await asyncio.sleep(3.8)


def quiet(loop, context):
    if not isinstance(context.get("exception"), ConnectionResetError):
        loop.default_exception_handler(context)


async def main():
    asyncio.get_running_loop().set_exception_handler(quiet)
    DATA.mkdir(parents=True, exist_ok=True)
    PROFILE.mkdir(parents=True, exist_ok=True)
    os.environ["APS_DATA_DIR"] = str(DATA)
    os.environ["APS_DESKTOP"] = "0"
    os.chdir(REPO)
    sys.path.insert(0, str(REPO))
    from app.desktop import Server
    server = Server(SERVER_PORT)
    server.start()
    proc = subprocess.Popen([EDGE, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={PROFILE}", f"--window-size={W},{H}", "--hide-scrollbars",
                             "--mute-audio", "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--disable-extensions", "about:blank"])
    try:
        target = None
        for _ in range(80):
            try:
                tabs = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json"))
                target = next(t for t in tabs if t["type"] == "page")
                break
            except Exception:
                time.sleep(0.25)
        async with websockets.connect(target["webSocketDebuggerUrl"], max_size=None) as ws:
            page = Page(ws)
            pump = asyncio.ensure_future(page.pump())
            for m in ("Page.enable", "Runtime.enable", "Network.enable"):
                await page.send(m)
            await page.send("Network.setCacheDisabled", {"cacheDisabled": True})
            await page.send("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 1, "mobile": W < 700})
            await page.send("Emulation.setEmulatedMedia", {"features": [{"name": "prefers-color-scheme", "value": "dark"}]})
            await page.send("Page.navigate", {"url": f"{URL}/#/vocab"})
            await asyncio.sleep(1.5)
            await page.send("Page.reload", {"ignoreCache": True})
            await asyncio.sleep(3)
            await page.js("""localStorage.setItem('tamkeenSetupLater', '1'); localStorage.setItem('reviewAutoplay', 'false');
                localStorage.setItem('tamkeenToursSeen', JSON.stringify({vocab: 1, review: 1, home: 1, library: 1, game: 1, fish: 1, farm: 1, pond: 1})); return 1;""")
            # (never on a data folder that is signed in to Google Drive: what a test writes would sync to a real Drive)
            drive = await page.js("const { api } = await import('/js/app.js'); const s = await api('/settings'); return String(s.google_email || '');")
            if drive:
                raise SystemExit(f"STOPPED: the data folder {DATA} is signed in to Google Drive. Use another with --data.")
            print("  data folder:", DATA, "(not signed in to Google Drive)")
            await page.js(f"const {{ saveSettings }} = await import('/js/app.js'); await saveSettings({{ welcome_seen: true, study_language: 'ar', ui_language: '{LANG}' }}); return 1;")
            have = await page.js("const { api } = await import('/js/app.js'); const v = await api('/vocab'); return (Array.isArray(v) ? v : v.vocab).length;")
            if have < 40:
                await page.js("const { api } = await import('/js/app.js'); const words = " + json.dumps(WORDS, ensure_ascii=False) + """;
                    for (const [text, meaning] of words) await api('/vocab', { method: 'POST', body: { text, meaning, sentence: '', language: 'ar', source: 'test' } }); return 1;""")
                # (some of them learned already, so that the practice round has words to ask)
                await page.js("""const { api } = await import('/js/app.js'); const { dayNumber } = await import('/js/review/fsrs.js'); const v = await api('/vocab');
                    const list = (Array.isArray(v) ? v : v.vocab); let n = 0;
                    for (const w of list.slice(0, 30)) { try { await api('/reviews', { method: 'POST', body: { uid: String(w.uid || w.id), t: Date.now() - 86400000, rating: 3, day: dayNumber() - 1, ms: 3000 } }); n++; } catch (e) { return 'reviews: ' + e.message; } }
                    return n;""")
                print("  seeded", len(WORDS), "words")
            await asyncio.sleep(2.5)
            await page.js("location.hash = '#/vocab'; return 1;")
            await asyncio.sleep(0.6)
            await page.send("Page.reload", {"ignoreCache": True})
            await asyncio.sleep(3.5)
            await page.js("""window.__errs = []; window.addEventListener('error', (e) => window.__errs.push(String(e.message)));
                window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + String(e.reason && e.reason.message || e.reason)));
                for (let i = 0; i < 3; i++) { const nn = [...document.querySelectorAll('button')].find((x) => /^(Not now)$/.test(x.textContent.trim())) || document.querySelector('.lex-offer button:last-of-type');
                if (nn) nn.click(); await new Promise((r) => setTimeout(r, 400)); } return 1;""")
            await globals()[f"case_{CASE}"](page)
            errs = await page.js("return JSON.stringify(window.__errs || []);")
            print("  page errors:", errs)
            if errs != "[]":
                RESULTS.append(("page errors", 999, [errs]))
            if LANG != "en":
                await page.js("const { saveSettings } = await import('/js/app.js'); await saveSettings({ ui_language: 'en' }); return 1;")
            try:  # (the whole browser, not only the process that started it)
                await asyncio.wait_for(page.send("Browser.close"), 5)
            except Exception:
                pass
            pump.cancel()
    finally:
        proc.terminate()
        try:
            server.stop()
        except Exception as exc:
            print("server stop:", exc)
        if OWN:  # (what the app still holds open stays until the next run sweeps it)
            shutil.rmtree(OWN, ignore_errors=True)
    moved = [(n, d) for n, d, _ in RESULTS if d > 0 and "against question" not in n]
    between = [(n, d) for n, d, _ in RESULTS if d > 0 and "against question" in n]
    print(f"RESULT {TAG}: {len(RESULTS)} checks; moved on an answer: {moved or 'none'}; different between questions: {between or 'none'}")
    return 1 if moved or between or not RESULTS else 0


sys.exit(asyncio.run(main()))
