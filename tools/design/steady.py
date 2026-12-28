"""Does anything move when an answer is picked? A measured check, in a hidden browser (Edge or Chrome over its
debugging port). The owner, 2026-12-01: "Fix all issues like this where things shift when selecting a response".

    python -u tools/design/steady.py OUTDIR --case practice|spot|known|farm|senses|battle|delete|review|reviewgolden|feed|dress|cottage|dictation|dictationplayer|onboarding|stamps|market|words|wordsrows|courseword|bosses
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
  senses    Add words, "Which meaning?": choosing "My own meaning"
  battle    a battle's questions (a wild battle between wild creatures)
  bosses    not about moving: every Adventure guardian is fought for a few seconds on the real screen, whole, half beaten and nearly
            beaten, then beaten, and any page error fails it, as does a fight that stands still. (A battle logs only the first frame
            that fails and carries on, so a fight can freeze with every ordinary test green.) --areas willow,shore: only those;
            --seconds 5: how long for each part; --today 1: today's fights, not those of adv_boss_ideas; --shots 1: a picture of each part
  delete    the reviewer's "Delete this word?" box, for a word with a card in a synced Anki deck (faked)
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
        path = OUT / (f"{TAG}-{name}".translate({ord(ch): None for ch in r'<>:"/\|?*'}) + ".png")  # (a name Windows takes)
        path.write_bytes(base64.b64decode(r["result"]["data"]))
        return path


# The measuring part, in the page. A layout box is where an element is laid out (offsets summed up to the page), so a
# shake or a pop played with a transform doesn't count as moving: only a real change of layout does. (Each step up adds
# the border of the box the offset is measured from: an offset starts inside it. Without that, a sheet with a 12px
# frame read 12px off whenever an animation's transform made it one of those boxes.) Offsets are whole pixels, each
# rounded from its own box, so the same layout can read a pixel off when those boxes change (a sheet put away and
# opened again): a part counts as moved only when its place on the screen, to the hundredth of a pixel, differs as well.
MEASURE = """window.__st = (() => {
  const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const box = (e) => { let x = 0, y = 0; for (let n = e; n; n = n.offsetParent) { const p = n.offsetParent;
      x += n.offsetLeft - (n === e ? 0 : n.scrollLeft) + (p ? p.clientLeft : 0); y += n.offsetTop - (n === e ? 0 : n.scrollTop) + (p ? p.clientTop : 0); }
    const r = e.getBoundingClientRect();
    return [x, y, e.offsetWidth, e.offsetHeight, r.left, r.top, r.width, r.height]; };
  const snap = (sels) => Object.fromEntries(sels.map((s) => [s, [...document.querySelectorAll(s)].filter(vis).map(box)]));
  const diff = (a, b, least = 1) => { let max = 0; const notes = [];
    for (const s of Object.keys(a)) {
      if (a[s].length !== b[s].length) { notes.push(s + ': ' + a[s].length + ' -> ' + b[s].length + ' on screen'); max = Math.max(max, 999); continue; }
      a[s].forEach((r, i) => [0, 1, 2, 3].forEach((k) => { const n = r[k], m = b[s][i][k]; const d = Math.abs(n - m);
        if (d < least || Math.abs(r[k + 4] - b[s][i][k + 4]) < 0.5) return; // (laid out in the same place, or a whole-pixel reading of it only)
        if (d > max) max = d; notes.push(s + '[' + i + '] ' + ['left', 'top', 'width', 'height'][k] + ' ' + n + ' -> ' + m); })); }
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
    worst, notes, after, looks = 0, [], before, 0
    # (While a sheet is still animating in, its place on the screen differs anyway, so a one-pixel reading can't be
    # told from rounding: the two early looks count two pixels and more, the last look every pixel.)
    for wait, least in ((0.05, 2), (0.15, 2), (settle, 1)):
        await asyncio.sleep(wait)
        out = json.loads(await page.js(f"const now = window.__st.snap({sels}); return JSON.stringify({{ d: window.__st.diff({before}, now, {least}), now }});"))
        if not any(out["now"].values()):
            break  # (the whole box has closed by itself, as a battle's does soon after an answer: nothing to compare)
        looks += 1
        after = json.dumps(out["now"])
        if out["d"]["max"] > worst:
            worst, notes = out["d"]["max"], out["d"]["notes"]
    if shots:
        await page.shot(f"{name}-2-after")
    counts = {s: len(v) for s, v in json.loads(before).items()}
    first = (json.loads(before).get(parts[0]) or [[0, 0, 0, 0]])[0]
    if not looks:  # (closed before the first look: neither a pass nor a jump)
        print(f"  {name:34s} NOT MEASURED: its box closed before it could be looked at again")
        return after
    RESULTS.append((name, worst, notes))
    print(f"  {name:34s} {'OK   nothing moved' if worst == 0 else 'MOVED ' + str(worst) + ' px'}   ({sum(counts.values())} parts measured, {looks} looks; the first answer's top: {first[1]})")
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
    same = [".ck .ck-opt", ".ck .ck-word", ".modal-box"]
    last = None
    for n in range(1, 9):
        if not await page.js("return !!document.querySelector('.ck .ck-opt');"):
            RESULTS.append(("known check", 999, ["it did not open"]))
            print("  no known check")
            return
        if last is not None:
            await compare(page, f"question {n} against question {n - 1}", same, last)
        await picked(page, f"known check question {n}", parts, "document.querySelectorAll('.ck .ck-opt')[" + str(n % 4) + "].click()", settle=0.35, shots=n <= 2)
        last = await page.js(f"return JSON.stringify(window.__st.snap({json.dumps(same)}));")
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
    same = [".farm-q .lbq-opt", ".farm-q .lbq-prompt", ".farm-q"]
    last = None
    for n, (job, fn) in enumerate([("watering", "askToWater"), ("watering again", "askToWater"), ("watering 3", "askToWater"), ("watering 4", "askToWater"),
                                   ("watering 5", "askToWater"), ("digging up", "askToDig")], 1):
        await page.js(f"const m = await import('/js/game/farm-ui.js'); window.__job = m.{fn}({json.dumps(key)}); await new Promise((r) => setTimeout(r, 900)); return 1;")
        if not await page.js("return !!document.querySelector('.farm-q .lbq-opt');"):
            RESULTS.append((f"farm {job}", 999, ["no question card"]))
            print(f"  no farm card for {job}")
            continue
        if last is not None and fn == "askToWater":
            await compare(page, f"question {n} against question {n - 1}", same, last)
        last = await page.js(f"return JSON.stringify(window.__st.snap({json.dumps(same)}));")
        await picked(page, f"farm {job}", parts, "document.querySelectorAll('.farm-q .lbq-opt')[" + str(n % 4) + "].click()", settle=0.5, shots=n <= 2 or fn == "askToDig")
        print("        it said:", await page.js("const v = document.querySelector('.farm-q .lbq-verdict:not(.steady-ghost)'); return v && !v.hidden ? v.textContent.trim() : '';"))
        await asyncio.sleep(3.8)


async def case_delete(page):
    """The reviewer's "Delete this word?" box, for a word that has a card in a synced Anki deck (faked here: the two
    look-ups answer after a quarter of a second): the box comes up whole, and Keep it and Delete stay where they are."""
    print("  pond:", await open_pond(page, 50))
    await page.js("""const real = window.fetch; const json = (o) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
        window.fetch = async (url, opts) => { const u = String((url && url.url) || url);
          if (u.includes('/anki/sync/status')) { await new Promise((r) => setTimeout(r, 150)); return json({ enabled: true, deck: 'Tamkeen', delete_ok: false }); }
          if (u.includes('/anki/linked/')) { await new Promise((r) => setTimeout(r, 100)); return json({ linked: true }); }
          return real(url, opts); }; return 1;""")
    await page.key(" ")  # (the card's back, where the bin is)
    await asyncio.sleep(1.3)
    if not await page.js("return !!document.querySelector('.rv-trash');"):
        RESULTS.append(("delete box", 999, ["no card to delete"]))
        return
    await page.shot("delete box-0-card")
    out = json.loads(await page.js("""document.querySelector('.rv-trash').click();
        const parts = ['.rv-ask .rv-keep', '.rv-ask .rv-delete', '.rv-ask h3', '.rv-ask-box'];
        let first = null; const t0 = performance.now();
        while (performance.now() - t0 < 2500) { await new Promise((r) => requestAnimationFrame(r)); if (document.querySelector('.rv-ask .rv-keep')) { first = window.__st.snap(parts); break; } }
        if (!first) return JSON.stringify({ none: true });
        const shown = Math.round(performance.now() - t0);
        let worst = { max: 0, notes: [] };
        for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 25)); const d = window.__st.diff(first, window.__st.snap(parts)); if (d.max > worst.max) worst = d; }
        return JSON.stringify({ worst, shown, warned: !document.querySelector('.rv-ask-anki').hidden, canDelete: !document.querySelector('.rv-ask .rv-delete').disabled });"""))
    if out.get("none"):
        RESULTS.append(("delete box", 999, ["it did not open"]))
        return
    await page.shot("delete box-1-open")
    RESULTS.append(("delete box", out["worst"]["max"], out["worst"]["notes"]))
    print(f"  {'delete box (for a second after it shows)':34s} {'OK   nothing moved' if not out['worst']['max'] else 'MOVED ' + str(out['worst']['max']) + ' px'}"
          f"   (shown {out['shown']} ms after the tap; Anki warning shown: {out['warned']}; Delete ready: {out['canDelete']})")
    for n in out["worst"]["notes"]:
        print("        " + n)
    await page.key("Escape")


async def grown(page, extra=""):
    """The game's own creature made a grown one (a fresh game's is an egg, which neither eats nor wears much)."""
    return await page.js("""const { getGame, saveGame } = await import('/js/game/game.js'); const g = getGame(); const c = g.creature;
        c.growth = Math.max(Number(c.growth) || 0, 5000); """ + extra + """ saveGame(); return 1;""")


async def case_feed(page):
    """The game's Feed sheet: three meals. The lines above the food (hungry, full for today) and the food's own
    tile (the last one of a kind) must not move the rest."""
    await page.js(MEASURE)
    await grown(page, "c.fedAt = Date.now() / 1000 - 3 * 86400; g.items = g.items || {}; Object.assign(g.items, { food_berry: 1, food_leaf: 3, food_cake: 2, food_fish: 2 });")
    print("  feed:", await page.js("""const { getGame } = await import('/js/game/game.js'); const m = await import('/js/game/dressfeed-ui.js');
        m.openFeed(getGame(), {}); await new Promise((r) => setTimeout(r, 900));
        return document.querySelectorAll('.df-sheet .df-grid .gs-tile').length + ' foods; hungry line: ' + !!document.querySelector('.df-sheet .df-hungry');"""))
    parts = [".df-sheet .df-grid .gs-tile", ".df-sheet .df-feedtop", ".df-sheet .df-head", ".df-sheet .df-more", ".df-sheet"]
    for n in range(1, 4):
        if not await page.js("return !!document.querySelector('.df-sheet .df-grid .gs-tile:not(:disabled)');"):
            RESULTS.append((f"meal {n}", 999, ["no food to tap"]))
            break
        await picked(page, f"meal {n}", parts, "document.querySelector('.df-sheet .df-grid .gs-tile:not(:disabled)').click()", settle=0.5)
        print("        the sheet says:", await page.js("""return [...document.querySelectorAll('.df-sheet .df-hungry, .df-sheet .df-note, .df-sheet .df-meals, .df-sheet .df-sub')]
            .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.textContent.trim()).map((e) => e.textContent.trim().slice(0, 40)).join(' | ');"""))
        await asyncio.sleep(1.2)
    await page.js("const x = document.querySelector('.game-sheet-wrap'); if (x) x.remove(); return 1;")


async def case_dress(page):
    """The game's Dress up sheet: putting things on and taking them off, and choosing another slot. The creature, its
    slots and the tiles must stay where they are."""
    await page.js(MEASURE)
    await grown(page, """const { ITEMS } = await import('/js/game/data.js'); const of = (slot, n) => ITEMS.filter((x) => x.slot === slot).slice(0, n).map((x) => x.id);
        g.owned = [...new Set([...(g.owned || []), ...of('hat', 7), ...of('neck', 2), ...of('face', 1)])]; c.equipped = {};""")
    print("  dress up:", await page.js("""const { getGame } = await import('/js/game/game.js'); const m = await import('/js/game/dressfeed-ui.js');
        m.openDressUp(getGame(), {}); await new Promise((r) => setTimeout(r, 900));
        return document.querySelectorAll('.df-sheet .df-grid .gs-tile').length + ' tiles; ' + document.querySelectorAll('.df-sheet .df-slot').length + ' slots';"""))
    frame = [".df-sheet .df-slot", ".df-sheet .df-pic", ".df-sheet .df-head", ".df-sheet .df-more", ".df-sheet"]
    tiles = [".df-sheet .df-grid .gs-tile"]
    tile = lambda i: f"document.querySelectorAll('.df-sheet .df-grid .gs-tile')[{i}].click()"
    await picked(page, "a hat put on", frame + tiles, tile(2), settle=0.5)
    await picked(page, "another hat instead", frame + tiles, tile(5), settle=0.5, shots=False)
    await picked(page, "taken off (None)", frame + tiles, tile(0), settle=0.5, shots=False)
    for i in range(1, 6):
        name = await page.js(f"const b = document.querySelectorAll('.df-sheet .df-slot')[{i}]; return b ? b.textContent.trim() : '';")
        if not name:
            break
        await picked(page, f"the slot {name} chosen", frame, f"document.querySelectorAll('.df-sheet .df-slot')[{i}].click()", settle=0.5, shots=i <= 2)
    await picked(page, "back to the first slot", frame, "document.querySelectorAll('.df-sheet .df-slot')[0].click()", settle=0.5, shots=False)
    await page.js("const x = document.querySelector('.game-sheet-wrap'); if (x) x.remove(); return 1;")


async def case_cottage(page):
    """Decorating the cottage (the game's home, the hammer): picking a piece from the tray, putting it down, picking
    another and putting it away. The tiles must stay under the finger."""
    print("  bought:", await page.js("""const { getGame, saveGame } = await import('/js/game/game.js'); const cottage = await import('/js/game/cottage.js');
        const room = await import('/js/game/room.js'); const g = getGame(); g.coins = 99999; const out = [];
        for (const id of ['bed_quilt', 'table_farm', 'chair_heart', 'chair_heart', 'fern_pot', 'candle_stand', 'rug_runner']) out.push(cottage.buy(g, id) || 'ok');
        saveGame(); room.saveView('room'); await new Promise((r) => setTimeout(r, 1500)); return out.join(' ') + '; owned ' + (g.owned || []).length;"""))
    await page.js("location.hash = '#/game'; return 1;")
    await asyncio.sleep(1.0)
    await page.send("Page.reload", {"ignoreCache": True})
    await asyncio.sleep(4.5)
    await page.js(MEASURE)
    print("  after the reload:", await page.js("""const { getGame } = await import('/js/game/game.js'); const cottage = await import('/js/game/cottage.js'); const g = getGame();
        return 'owned ' + (g.owned || []).length + ', in the tray ' + cottage.inTray(g).length + ', tabs ' + [...document.querySelectorAll('.cd-tabs button')].length;"""))
    opened = await page.js("""const b = document.querySelector('.cd-open'); if (!b) return 'no hammer'; if (b.hidden) return 'the hammer is hidden';
        b.click(); await new Promise((r) => setTimeout(r, 900)); return document.querySelector('.cd-tray') ? 'open, ' + document.querySelectorAll('.cd-tray .gs-grid .gs-tile').length + ' tiles; tabs: '
          + [...document.querySelectorAll('.cd-tabs button')].map((x) => x.textContent.trim() + (x.classList.contains('on') ? '*' : '')).join(' ') : 'no tray';""")
    if "open, 0 tiles" in opened:
        await page.shot("cottage-empty-tray")
    print("  decorating:", opened)
    if not opened.startswith("open"):
        RESULTS.append(("cottage decorating", 999, [opened]))
        await page.shot("cottage-not-open")
        return
    parts = [".cd-tray .gs-grid .gs-tile", ".cd-tray .cd-head", ".cd-tray .gs-grid", ".cd-tray", ".habitat-scene"]
    tile = lambda i: f"document.querySelectorAll('.cd-tray .gs-grid .gs-tile:not(:disabled)')[{i}].click()"
    # (the piece in hand's buttons by their place, not their words: the app may be in any language)
    real = "[...document.querySelectorAll('.cd-held .cd-held-btns')].find((b) => !b.closest('.steady-ghost'))"
    plain = f"[...{real}.querySelectorAll('button:not(.cd-nudge):not(.primary)')]"
    button = lambda word: {"Put here": f"{real}.querySelector('.primary').click()", "Turn": f"{plain}[0].click()", "Put away": f"{plain}.pop().click()"}[word]
    await picked(page, "a piece picked from the tray", parts, tile(0), settle=0.5)
    await picked(page, "put here", parts, button("Put here"), settle=0.5)
    await picked(page, "another piece picked", parts, tile(1), settle=0.5)
    await picked(page, "turned", parts, button("Turn"), settle=0.4, shots=False)
    await picked(page, "put away", parts, button("Put away"), settle=0.5)
    await picked(page, "a third piece picked", parts, tile(0), settle=0.5, shots=False)
    await picked(page, "put here again", parts, button("Put here"), settle=0.5, shots=False)
    print("        tiles now:", await page.js("return document.querySelectorAll('.cd-tray .gs-grid .gs-tile').length + ', the panel: ' + (document.querySelector('.cd-held') ? document.querySelector('.cd-held').offsetHeight : '-') + 'px';"))


SAID = ["ذهب الولد إلى المدرسة في الصباح", "أين الكتاب؟", "اشترت أمي خبزا وحليبا وقهوة من السوق القريب من بيتنا ثم عادت إلى البيت قبل المساء لأن الطريق طويل",
        "شكرا", "البحر جميل في الليل", "هذا صديقي من المدينة"]


async def dictation(page, host):
    """Type what you hear in one of its homes: `host` "course" (in the page, as tall as it needs) or "player" (a panel
    of one height under the picture, which scrolls). Each piece: typed, checked, hidden again, checked, and the next."""
    await page.js(MEASURE)
    await page.js("""const m = await import('/js/components/dictation.js'); const said = """ + json.dumps(SAID, ensure_ascii=False) + """;
        const sentences = said.map((text, i) => ({ text, start: i * 5, end: i * 5 + 4 }));
        const words = said.flatMap((text) => text.split(' ')).slice(0, 12).map((text, i) => ({ text, start: i, end: i + 0.8 }));
        const over = document.createElement('div');
        over.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--paper);overflow:auto;';
        const dict = m.dictationPanel({ words, sentences, gist: true, lang: 'ar', play() {}, stop() {}, slow() {}, autoplay: false });
        if (""" + json.dumps(host) + """ === 'player') {
          over.style.overflow = 'hidden';
          const player = document.createElement('div'); player.className = 'player dictating'; player.style.cssText = 'display:flex;flex-direction:column;height:100%;';
          const stage = document.createElement('div'); stage.className = 'stage'; player.append(stage, dict.el); over.append(player);
        } else {
          const wrap = document.createElement('div'); wrap.className = 'cu-dict'; wrap.style.cssText = 'max-width:760px;margin:0 auto;padding:16px;'; wrap.append(dict.el);
          const after = document.createElement('p'); after.className = 'after-dict'; after.textContent = 'The page goes on under the panel.'; wrap.append(after); over.append(wrap);
        }
        document.body.append(over); window.__dict = dict; await new Promise((r) => setTimeout(r, 600)); return 1;""")
    parts = [".dict .dict-again", ".dict .dict-slow", ".dict .dict-go", ".dict .dict-head", ".dict .dict-modes", ".dict", ".after-dict"]
    go = "document.querySelector('.dict .dict-go').click()"
    for n in range(1, 5):
        await page.js("const i = document.querySelector('.dict .dict-input'); i.value = " + json.dumps(SAID[(n + 2) % len(SAID)], ensure_ascii=False) + "; i.dispatchEvent(new Event('input', { bubbles: true })); return 1;")
        await picked(page, f"{host}: piece {n} checked", parts, go, settle=0.4, shots=n <= 3)
        if n == 1:
            await picked(page, f"{host}: hidden again", parts, "document.querySelector('.dict .dict-hide').click()", settle=0.4, shots=False)
            await picked(page, f"{host}: checked again", parts, go, settle=0.4, shots=False)
        await picked(page, f"{host}: on to piece {n + 1}", parts, go, settle=0.4, shots=False)
    await page.js("document.querySelector('.dict').closest('div[style]').remove(); return 1;")


async def case_dictation(page):
    """Type what you hear in a course unit (in the page)."""
    await dictation(page, "course")


async def case_dictationplayer(page):
    """Type what you hear in the player (a panel of one height under the picture)."""
    await dictation(page, "player")


async def case_onboarding(page):
    """The first-run questions (four boxes): Next, Back and the step dots are in one place on every box, and picking
    an answer moves nothing."""
    await page.js(MEASURE)
    await page.js("const m = await import('/js/components/onboarding.js'); window.__ob = m.runOnboarding(); await new Promise((r) => setTimeout(r, 900)); return 1;")
    if not await page.js("return !!document.querySelector('.ob-nav');"):
        RESULTS.append(("onboarding", 999, ["it did not open"]))
        return
    parts = [".ob-nav .primary", ".ob-steps", ".modal-box"]  # (not the title: each box asks its own question, in one or two lines)
    step = "return [...document.querySelectorAll('.ob-steps i')].findIndex((i) => i.classList.contains('on')) + 1;"
    click = lambda sel: f"document.querySelector({json.dumps(sel)}).click()"
    print("  it opens on box", await page.js(step))
    # back to the first box, then forward through all four, answering on the way
    while await page.js("return !!document.querySelector('#ob-back');"):
        await picked(page, f"Back from box {await page.js(step)}", parts, click("#ob-back"), settle=0.4, shots=False)
    await picked(page, "box 1: a language picked", parts, "(document.querySelector('#ob-speak [aria-checked=true]') || document.querySelector('#ob-speak button')).click()", settle=0.5)
    await picked(page, "box 1 to box 2", parts, click("#ob-next"), settle=0.5)
    await picked(page, "box 2: a language picked", parts, "(document.querySelector('#ob-lang [aria-checked=true]') || document.querySelector('#ob-lang button')).click()", settle=0.5, shots=False)
    await picked(page, "box 2 to box 3", parts, click("#ob-next"), settle=0.5)
    await picked(page, "box 3: beginner picked", parts, click(".ob-choice[data-level=beginner]"), settle=0.4)
    await picked(page, "box 3: started picked", parts, click(".ob-choice[data-level=started]"), settle=0.4, shots=False)
    await picked(page, "box 3 to box 4", parts, click("#ob-next"), settle=0.5)
    await picked(page, "Back to box 3", parts, click("#ob-back"), settle=0.4, shots=False)
    print("        the box:", await page.js("const b = document.querySelector('.modal-box'); return b.offsetWidth + ' x ' + b.offsetHeight + ' of ' + innerWidth + ' x ' + innerHeight;"))
    await page.js("const x = document.querySelector('.modal-back'); if (x) x.remove(); return 1;")


async def case_stamps(page):
    """The daily stamps card: "Stamp today" (the card is put away and opened again with what the stamp gave)."""
    await page.js(MEASURE)
    print("  stamps:", await page.js("""const { getGame } = await import('/js/game/game.js'); const m = await import('/js/game/stamps-ui.js');
        m.openStamps(getGame(), {}); await new Promise((r) => setTimeout(r, 900));
        return document.querySelector('.st-sheet .st-stamp') ? 'the button is there' : 'no button: ' + (document.querySelector('.st-sheet .st-today') || { textContent: 'no card' }).textContent.trim();"""))
    if not await page.js("return !!document.querySelector('.st-sheet .st-stamp');"):
        RESULTS.append(("stamps", 999, ["no Stamp today button"]))
        return
    parts = [".st-sheet .st-week", ".st-sheet .st-line", ".st-sheet .st-note", ".st-sheet .st-today", ".st-sheet .st-month", ".st-sheet"]
    await picked(page, "Stamp today", parts, "document.querySelector('.st-sheet .st-stamp').click()", settle=0.6)
    print("        it says:", await page.js("const t = document.querySelector('.st-sheet .st-today'); return t ? t.textContent.trim().slice(0, 80) + ' [' + t.offsetHeight + 'px]' : '';"))
    await page.js("const x = document.querySelector('.game-sheet-wrap'); if (x) x.remove(); return 1;")


async def case_market(page):
    """The Market: going from stall to stall by the strip of keepers (the keeper tapped stays under the finger: the
    strip is one that scrolls sideways, so this is measured on the screen), and a stall drawn again after something is
    bought (the page stays where it was scrolled to)."""
    await page.js(MEASURE)
    print("  market:", await page.js("""const { getGame, saveGame } = await import('/js/game/game.js'); const g = getGame(); g.coins = 99999; g.gems = 999; saveGame();
        const market = await import('/js/game/market.js'); const shop = await import('/js/game/shop.js'); market.marketStall('baker'); shop.openShop('market');
        await new Promise((r) => setTimeout(r, 1200)); return [...document.querySelectorAll('.mk-tabs .mk-tab')].map((b) => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')).join(' ');"""))
    if not await page.js("return !!document.querySelector('.mk-tabs .mk-tab');"):
        RESULTS.append(("market", 999, ["no strip of keepers"]))
        return
    frame = [".mk-tabs", ".mk-back", ".game-sheet"]
    count = await page.js("return document.querySelectorAll('.mk-tabs .mk-tab').length;")
    for i in [1, 2, 3, count - 1, count - 2, 1, 0]:
        if i < 0 or i >= count:
            continue
        # (a keeper out of view is first scrolled to, as a person would: that is their own move)
        out = json.loads(await page.js(f"""const tab = () => document.querySelectorAll('.mk-tabs .mk-tab')[{i}]; const strip = () => document.querySelector('.mk-tabs');
            const seen = () => {{ const b = tab().getBoundingClientRect(), s = strip().getBoundingClientRect(); return b.left >= s.left - 1 && b.right <= s.right + 1; }};
            if (!seen()) {{ tab().scrollIntoView({{ block: 'nearest', inline: 'nearest' }}); await new Promise((r) => setTimeout(r, 300)); }}
            const name = tab().textContent.trim(); const was = tab().getBoundingClientRect().left; const frame = window.__st.snap({json.dumps(frame)});
            tab().click(); let worst = 0; const lefts = [];
            for (const wait of [20, 60, 150, 400]) {{ await new Promise((r) => setTimeout(r, wait)); const now = tab().getBoundingClientRect().left; lefts.push(Math.round(now)); worst = Math.max(worst, Math.abs(now - was)); }}
            return JSON.stringify({{ name, was: Math.round(was), lefts, worst: Math.round(worst), d: window.__st.diff(frame, window.__st.snap({json.dumps(frame)})) }});"""))
        moved = max(out["worst"], out["d"]["max"])
        RESULTS.append((f"the stall {out['name']} chosen", moved, out["d"]["notes"]))
        print(f"  {'the stall ' + out['name'] + ' chosen':34s} {'OK   its keeper stayed at ' + str(out['was']) if not moved else 'MOVED ' + str(moved) + ' px: its keeper ' + str(out['was']) + ' -> ' + str(out['lefts'])}")
        for n in out["d"]["notes"]:
            print("        " + n)
    await page.shot("market-strip")
    # the carpenter's stall fills in a moment later: scrolled down, a piece bought, the page where it was
    await page.js("""const market = await import('/js/game/market.js'); const shop = await import('/js/game/shop.js'); const x = document.querySelector('.game-sheet-wrap'); if (x) x.remove();
        market.marketStall('carpenter'); shop.openShop('market'); await new Promise((r) => setTimeout(r, 1300)); return 1;""")
    info = json.loads(await page.js("""const body = document.querySelector('.game-sheet-body'); const tiles = [...body.querySelectorAll('.mk-stall .gs-tile:not(:disabled)')];
        if (tiles.length < 4) return JSON.stringify({ none: 'no pieces' }); const tile = tiles[Math.min(5, tiles.length - 1)]; tile.scrollIntoView({ block: 'center' });
        await new Promise((r) => setTimeout(r, 300)); const top = body.scrollTop; const word = tile.textContent.trim().slice(0, 24);
        tile.click(); // (a tap on a piece there buys it, and the stall is drawn again)
        const tops = []; for (const wait of [30, 120, 300, 500, 600]) { await new Promise((r) => setTimeout(r, wait)); tops.push(body.scrollTop); }
        return JSON.stringify({ top, tops, word, can: body.scrollHeight - body.clientHeight });"""))
    if info.get("none"):
        print("  the carpenter's stall:", info["none"])
    elif info["top"] <= 0:
        print("  the carpenter's stall fits without scrolling")
    else:
        worst = max(abs(t - info["top"]) for t in info["tops"])
        RESULTS.append(("bought at the carpenter's: the page's place", worst, [f"scrolled to {info['top']}, then {info['tops']}"]))
        print(f"  {'bought at the carpenter' + chr(39) + 's':34s} {'OK   the page stayed at ' + str(info['top']) if not worst else 'MOVED ' + str(worst) + ' px: ' + str(info['top']) + ' -> ' + str(info['tops'])}   ({info['word']})")
    await page.js("for (const x of document.querySelectorAll('.game-sheet-wrap')) x.remove(); return 1;")


async def game_words(page, rows):
    """The game words picker (the game's home, Words): a tap on a choice. `rows`: the prototype's look (word_play:
    each choice a row with its own Play), else the released switch."""
    await page.js(MEASURE)
    await page.js(f"localStorage.{'setItem' if rows else 'removeItem'}('tamkeenPrototype'{', ' + chr(39) + '1' + chr(39) if rows else ''}); return 1;")
    await page.js("const m = await import('/js/game/battle-ui.js'); m.openWordChoice({}); await new Promise((r) => setTimeout(r, 1600)); return 1;")
    choice = ".wp-row .wp-pick" if rows else ".bt-words .seg-btn"
    if not await page.js(f"return document.querySelectorAll({json.dumps(choice)}).length >= 3;"):
        RESULTS.append(("game words", 999, ["the picker did not open"]))
        await page.js("localStorage.removeItem('tamkeenPrototype'); return 1;")
        return
    parts = ([".wp-row", ".wp-row .wp-pick", ".wp-row .wp-play", ".wp-row .wp-text", ".wp-facts", ".modal-box"] if rows
             else [".bt-words .seg-btn", ".bt-words .gs-facts", ".bt-words", ".modal-box"])
    for n, i in enumerate([1, 2, 0, 2, 1]):  # (the third choice is "Due for review": with few words due it has a line to say)
        name = await page.js(f"return document.querySelectorAll({json.dumps(choice)})[{i}].textContent.trim().slice(0, 30);")
        await picked(page, f"words: {name}", parts, f"document.querySelectorAll({json.dumps(choice)})[{i}].click()", settle=0.5, shots=n < 2)
    print("        it says:", await page.js("return [...document.querySelectorAll('.wp-note, .bt-words-note')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.hidden).map((e) => e.textContent.trim().slice(0, 50)).join(' | ');"))
    await page.js("localStorage.removeItem('tamkeenPrototype'); const x = document.querySelector('.modal-back'); if (x) x.remove(); return 1;")


async def case_words(page):
    """The game words picker as released (a switch)."""
    await game_words(page, False)


async def case_wordsrows(page):
    """The game words picker's prototype look (rows, each with its own Play)."""
    await game_words(page, True)


async def case_courseword(page):
    """A word course's unit (Content, Words): a word's Add button says Add, Adding… and In my cards in turn; the
    buttons beside it and the rows under it stay where they are. (It needs the course's words: the app fetches them.)"""
    await page.js(MEASURE)
    opened = await page.js("""const m = await import('/js/components/coursepanel.js'); const over = document.createElement('div');
        over.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--paper);overflow:auto;padding:16px'; over.className = 'steady-over'; document.body.append(over);
        const box = document.createElement('div'); over.append(box);
        try { await m.coursePanel(box, 'ar', {}); } catch (e) { return 'error: ' + e.message; }
        await new Promise((r) => setTimeout(r, 2500));
        const unit = box.querySelector('.cu-tile, .cu-unit, [data-unit], .cu-open'); if (!unit) return 'no unit to open';
        unit.click(); await new Promise((r) => setTimeout(r, 2500)); return box.querySelectorAll('.cw-add').length + ' words';""")
    print("  course:", opened)
    if not await page.js("return document.querySelectorAll('.steady-over .cw-add:not(:disabled)').length > 2;"):
        RESULTS.append(("course word", 999, [opened]))
        return
    near = ".steady-over .cw:nth-child(-n+5)"
    parts = [near, near + " .cw-add", near + " .cw-play", near + " .cw-known", near + " .cw-actions"]
    for n in (1, 2):
        await picked(page, f"word {n} added", parts, f"document.querySelectorAll('.steady-over .cw-add')[{n - 1}].click()", settle=1.6)
        print("        it says:", await page.js(f"const b = document.querySelectorAll('.steady-over .cw-add')[{n - 1}]; return [...b.children].filter((x) => getComputedStyle(x).visibility !== 'hidden').map((x) => x.textContent.trim()).join('') + ' [' + b.offsetWidth + 'px]';"))
    await page.js("const x = document.querySelector('.steady-over'); if (x) x.remove(); return 1;")


async def case_reviewgolden(page):
    """The flashcards in a Golden hour: the chip then shows a run and the luck side by side."""
    await case_review(page, golden=True)


async def case_review(page, golden=False):
    """The flashcards themselves (Vocab, Review): the top bar, the card and the row of answer buttons stay where they
    are when a card is turned, when it is answered (remembered or not) and on the next card."""
    await page.js("localStorage.setItem('reviewNewPerDay', '50'); return 1;")
    if golden:
        await page.js("""const { getGame, saveGame } = await import('/js/game/game.js'); const { lootState } = await import('/js/game/loot.js');
            const L = lootState(getGame()); L.golden = Date.now() + 9 * 60000; L.goldenDay = L.day && L.day.key; saveGame(); return 1;""")
    await page.send("Page.reload", {"ignoreCache": True})
    await asyncio.sleep(3.5)
    await page.js(MEASURE)
    opened = await page.js("""const go = document.querySelector('.rb-go'); const b = go && go.closest('button, [role=button], .review-banner, a') || go;
        if (b) b.click(); await new Promise((r) => setTimeout(r, 1800)); return document.querySelector('.rv:not(.rv-docked)') ? 'open' : 'no reviewer';""")
    print("  reviewer:", opened)
    if opened != "open":
        RESULTS.append(("reviewer", 999, ["it did not open"]))
        return
    bar = [".rv-top .rv-x", ".rv-top .rv-progress", ".rv-top .rv-clock", ".rv-top .rv-left", ".rv-top .rv-streak", ".rv-top .rv-undo", ".rv-top .rv-gear"]
    frame = [".rv-actions", ".rv-wrap", ".rv-top", ".rv-speedline .rv-speed", ".rv-speedline .rv-mid", ".rv-speedline .rv-boost"]  # (not the card itself: a find's reveal plays in its place for a moment)
    key = lambda k: f"document.dispatchEvent(new KeyboardEvent('keydown', {{ key: {json.dumps(k)}, bubbles: true }}))"
    last = None
    for n in range(1, 11):
        if await page.js("return !document.querySelector('.rv') || document.querySelector('.rv-wrap').hidden;"):
            break
        if last is not None:
            await compare(page, f"card {n} against card {n - 1}", bar + frame, last)
        await picked(page, f"card {n} turned over", bar + frame, key(" "), settle=0.5, shots=n <= 2)
        await asyncio.sleep(0.5)
        last = await page.js(f"return JSON.stringify(window.__st.snap({json.dumps(bar + frame)}));")
        # (remembered mostly, so that a run builds up in the chip; the fourth and the eighth not, which ends it)
        await picked(page, f"card {n} answered ({'not ' if n % 4 == 0 else ''}remembered)", bar + frame, key("1" if n % 4 == 0 else "2"), settle=0.6, shots=n <= 2)
        print("        the chip says:", await page.js("const c = document.querySelector('.rv-streak'); return c ? (c.hidden ? '(hidden)' : c.textContent.trim() + ' [' + c.offsetWidth + 'px]') : 'none';"))
        await asyncio.sleep(1.4)
    await page.js("const x = document.querySelector('.rv-x'); if (x) x.click(); return 1;")


async def case_senses(page):
    """Add words, "Which meaning?": choosing "My own meaning" (and another meaning after it) moves nothing."""
    await page.js(MEASURE)
    items = [{"word": "بيت", "senses": [{"text": "house", "pos": "noun"}, {"text": "verse (of a poem), a line of poetry in two halves", "pos": "noun"}, {"text": "home"}]},
             {"word": "عين", "senses": [{"text": "eye"}, {"text": "spring (of water)"}]}]
    await page.js("const m = await import('/js/components/sensechoice.js'); window.__senses = m.chooseSenses(" + json.dumps(items, ensure_ascii=False)
                  + ", { lang: 'ar' }); await new Promise((r) => setTimeout(r, 700)); return 1;")
    if not await page.js("return !!document.querySelector('.sc .sc-opt');"):
        RESULTS.append(("which meaning", 999, ["it did not open"]))
        return
    parts = [".sc .sc-opt", ".sc .sc-head", ".sc .sc-lead", ".sc .sc-ok", ".sc-box"]
    first = "document.querySelector('.sc .sc-word')"
    await picked(page, "my own meaning chosen", parts, first + ".querySelector('[data-v=own]').click()")
    await picked(page, "another meaning chosen", parts, first + ".querySelectorAll('.sc-opt')[1].click()")
    await picked(page, "all of these chosen", parts, first + ".querySelector('[data-v=all]').click()", shots=False)
    await picked(page, "my own meaning, by its box", parts, "document.querySelectorAll('.sc .sc-own')[1].focus()", shots=False)
    print("        rows:", await page.js("return [...document.querySelectorAll('.sc .sc-opt')].map((o) => o.offsetHeight).join(' ');"))
    await page.js("const x = document.querySelector('.modal-back'); if (x) x.remove(); return 1;")


async def case_battle(page):
    """A battle's question (yours when you attack, the rival's when it does): the answer, then the next question."""
    await page.js(MEASURE)
    await page.js("""const { fighters, wildTeam } = await import('/js/game/battle.js'); const { wildSetup } = await import('/js/game/battlescreen.js');
        const { runLiveBattle } = await import('/js/game/livebattle-ui.js'); const { api } = await import('/js/app.js');
        const v = await api('/vocab'); const vocab = Array.isArray(v) ? v : v.vocab; const rand = Math.random;
        const mine = fighters(null, wildTeam(rand, 3)), theirs = fighters(null, wildTeam(rand, 3));
        runLiveBattle({ ...wildSetup(rand), mode: 'wild', mine, theirs, cards: { me: vocab.length } }, vocab);
        await new Promise((r) => setTimeout(r, 2500)); return 1;""")
    parts = [".lb-quiz .lbq-opt", ".lb-quiz .lbq-prompt", ".lb-quiz .lbq-sentence", ".lb-quiz .lbq-ask", ".lb-quiz .lbq-head", ".lb-quiz .lbq-turn", ".lb-quiz .lbq-bar",
             ".lb-quiz .lbq-foot", ".lb-quiz .lbq"]
    same = [".lb-quiz .lbq-opt", ".lb-quiz .lbq-q", ".lb-quiz .lbq-turn", ".lb-quiz .lbq-head", ".lb-quiz .lbq"]
    seen, last = 0, None
    for _ in range(90):
        state = await page.js("""const q = document.querySelector('.lb-quiz'); if (!q || q.hidden) return document.querySelector('.lb-end:not([hidden])') ? 'over' : '';
            return q.querySelector('.lbq-opt:not(:disabled)') && !q.querySelector('.lbq-opt.right') ? 'open' : 'answered';""")
        if state == "over":
            break
        if state == "open":
            seen += 1
            who = await page.js("const t = document.querySelector('.lb-quiz .lbq-turn'); return t ? t.className.replace('lbq-turn', '').trim() : '';")
            if last is not None:
                await compare(page, f"question {seen} against question {seen - 1}", same, last)
            last = await page.js(f"return JSON.stringify(window.__st.snap({json.dumps(same)}));")
            await picked(page, f"battle question {seen} ({who})", parts, "document.querySelectorAll('.lb-quiz .lbq-opt')[" + str(seen % 4) + "].click()", settle=0.2, shots=seen <= 3)
            print("        it said:", await page.js("const v = document.querySelector('.lb-quiz .lbq-verdict:not(.steady-ghost)'); return v && !v.hidden ? v.textContent.trim() : '';"))
            if seen >= 6:
                break
            await asyncio.sleep(1.2)
            continue
        if state == "":
            # no question up: use a move (a tap on its button; aimed moves fire on Enter), or wait for the rival's
            await page.js("""const b = [...document.querySelectorAll('.lb-move')].find((x) => !x.disabled); if (b) b.click(); return 1;""")
            await asyncio.sleep(0.5)
            await page.key("Enter")
        await asyncio.sleep(0.7)
    if not seen:
        RESULTS.append(("battle question", 999, ["none came up"]))
        print("  no battle question came up")
    await page.shot("battle-end")


async def case_bosses(page):
    """Every Adventure guardian on the real screen, each on a page of its own (see the top of this file)."""
    secs, today, shots = float(ARGS.get("--seconds", 5)), ARGS.get("--today") == "1", ARGS.get("--shots") == "1"
    areas = await page.js("""const { AREAS } = await import('/js/game/advareas.js'); const { GUARDIANS } = await import('/js/game/advfoes.js');
        return Object.keys(AREAS).filter((k) => GUARDIANS[AREAS[k].guardian]);""")
    if "--areas" in ARGS:
        areas = [a for a in ARGS["--areas"].split(",") if a in areas or print("  no such area with a guardian:", a)]
    for area in areas:
        await page.send("Page.reload", {"ignoreCache": True})
        await asyncio.sleep(3.5)
        name = await page.js("""window.__errs = []; const keep = console.error;
            console.error = (...q) => { window.__errs.push(q.map((x) => String((x && x.stack) || x)).join(' ').slice(0, 600)); keep(...q); };
            window.addEventListener('error', (e) => window.__errs.push(String(e.message)));
            window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + String(e.reason && e.reason.message || e.reason)));
            const { PROTOTYPES } = await import('/js/prototype.js'); PROTOTYPES.adv_boss_ideas.released = """ + ("false" if today else "true") + """;
            const AB = await import('/js/game/advbattle.js'), U = await import('/js/game/adventure-ui.js'), A = await import('/js/game/adventure.js');
            const { fighters, wildTeam } = await import('/js/game/battle.js'), { rng } = await import('/js/game/genome.js'), { moveById } = await import('/js/game/data.js');
            const { runLiveBattle } = await import('/js/game/livebattle-ui.js'); const { api } = await import('/js/app.js');
            const v = await api('/vocab'), vocab = Array.isArray(v) ? v : v.vocab, area = '""" + area + """', run = A.newRun({ first: area, level: 1 });
            for (const b of ['silat', 'tide_leviathan', 'ifrit']) run.beaten[b] = 1; // (the last guardian borrows from the ones this run has beaten)
            const net = U.adventureNet({ team: fighters(null, wildTeam(rng(6), 3)), cards: vocab.length, v2: true, level: 1, area, seed: 6, run });
            runLiveBattle({ mode: 'adventure', rival: { id: null, name: area }, net, again: () => {} }, vocab);
            for (let i = 0; i < 75 && !net.battle; i++) await new Promise((r) => setTimeout(r, 200));
            if (!net.battle) return ''; await new Promise((r) => setTimeout(r, 1500));
            const a = window.__a = net.battle, me = () => a.inst.mine[a.inst.me], way = a.things.find((t) => t.kind === 'waystone');
            a.points = -1e9; a.foes.length = 0; Object.assign(me(), { x: way.x, y: way.y + 16 }); AB.openSeal(a, way.id);
            for (let i = 0; i < 60 && a.phase === 'explore'; i++) AB.sealAnswer(a, { remembered: true, redo: false, correct: true, ms: 2000, uid: 'c' + i }, Date.now() + i * 7000);
            AB.closeSeal(a);
            const g = window.__g = a.foes.find((f) => f.guardian); if (!g) return '';
            let n = 0, hitAt = 0; // (a plain player: goes up to it, round it, and strikes; it never faints)
            window.__bot = setInterval(() => { if (a.over || g.leave) return; const m = me(), T = a.inst.time; for (const c of a.inst.mine) c.hp = c.max;
              if (a.inst.quiz && a.inst.quiz.card) { AB.cardAnswer(a, { remembered: true, ms: 1500, word: 'moon' }); return; }
              if (a.inst.aiming) { AB.fire(a); return; }
              AB.input(a, { goTo: { x: g.x + Math.cos(T * 0.9) * 48, y: g.y + Math.sin(T * 0.9) * 42 } });
              if (T - hitAt > 1.1) { hitAt = T; const l = m.moves.filter((id) => moveById(id).kind === 'attack'); AB.input(a, { attack: l[n++ % l.length] }); } }, 60);
            return g.boss || g.guardian;""")
        if not name:
            RESULTS.append((f"{area}: its guardian never came", 999, []))
            print(f"  {area}: NO GUARDIAN", await page.js("return JSON.stringify(window.__errs);"))
            continue
        still = []
        for part, share in (("whole", None), ("half", 0.49), ("late", 0.2), ("beaten", 0)):
            if share is not None:
                await page.js(f"const g = window.__g; g.hp = Math.min(g.hp, Math.max(1, g.max * {share})); return 1;")
            t0 = await page.js("return window.__a.inst.time;")
            await asyncio.sleep(secs)
            ran = await page.js("return window.__a.inst.time;") - t0
            over = await page.js("return !!(window.__a.over || window.__g.leave);")
            if ran < secs * 0.25 and not over:
                still.append(f"{part}: {ran:.1f} s of {secs:.0f}")
            if shots:
                await page.shot(f"boss-{area}-{part}")
            if over:
                break
        errs = json.loads(await page.js("clearInterval(window.__bot); return JSON.stringify(window.__errs);"))
        end = await page.js("return Math.round(100 * window.__g.hp / window.__g.max);")
        bad = errs + [f"stood still ({x})" for x in still]
        print(f"  {area}: {name}, {'today' if today else 'the new fight'}, left at {end}% health:", "ok" if not bad else "FAILED")
        for e in bad[:3]:
            print("      ", e)
        RESULTS.append((f"{area}: {name}", 999 if bad else 0, bad))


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
