"""The word popup (components/wordbubble.js) measured in the real app: always inside the window, Save always in reach.

    python -u tools/design/popup.py OUT_FOLDER [--repo FOLDER] [--only PLACE] [--window NAME] [--shots 1] [--tag NAME] [--theme dark] [--lang en]

Starts the app on a new, empty data folder (never yours) with a page, a podcast episode, a video and a reel made up here, and
drives a headless Edge that can reach nothing but this computer: the AI's answers are made up too. In each window size it looks
words up near the top, the bottom and the edges, with a long answer and everything in it opened, and checks where the popup
stands, that Save can be pressed, that each part scrolls by itself and that the page behind stays put. `--repo` tries another
copy of the app (the one before a change). Exit code 1 when a check fails.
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

import websockets

if len(sys.argv) < 2 or sys.argv[1].startswith("-"):
    raise SystemExit(__doc__)
OUT = Path(sys.argv[1]).resolve()
ARGS = dict(zip(sys.argv[2::2], sys.argv[3::2]))
REPO = Path(ARGS.get("--repo", Path(__file__).resolve().parents[2])).resolve()
TAG, LANG, THEME, SHOTS = ARGS.get("--tag", "popup"), ARGS.get("--lang", "en"), ARGS.get("--theme", "dark"), ARGS.get("--shots") == "1"
EDGE = next((b for b in (r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                         r"C:\Program Files\Google\Chrome\Application\chrome.exe") if Path(b).exists()), "")
sys.stdout.reconfigure(encoding="utf-8")
FAILED, PASSED = [], [0]

LINES = ["Bueno, el viernes salimos tarde del trabajo y nos fuimos todos juntos a cenar.", "Cuando me lo dijeron fue como una patada en las huevas, de verdad.",
         "Nadie sabía qué decir, y mi hermano se quedó callado mirando la mesa.", "El que vi era de la tienda de la esquina, no de la otra.",
         "Al final pagamos la cuenta y cada uno se fue por su lado.", "Yo volví andando a casa porque hacía una noche muy bonita."] * 4
ANSWER = {"word": "x", "vocalized": "/ˈuna paˈtaða en las ˈweβas/", "lemma": "dar una patada en los huevos", "root": "", "pos": "idiomatic noun phrase",
          "morphology": "Noun phrase: 'una patada' (feminine singular) + 'en' + 'las huevas' (feminine plural), used as a comparison after 'como'.",
          "meaning": "a kick in the balls; a very painful blow", "explanation": "The speaker compares hearing the news to a kick in the testicles: it hurt badly and came without warning. It is a fixed, vulgar way to say that something was a hard emotional blow.",
          "other_meanings": ["a literal kick to the testicles", "a cruel or painful blow, emotionally or otherwise", "a big disappointment"], "dialect": "Latin American, vulgar",
          "dialect_note": "'Huevas' for testicles is common in Mexico and much of Latin America (Mexico, Central America, Colombia, Venezuela, and elsewhere); in Spain 'huevos' or 'cojones' is used. Vulgar register, typical of casual speech between friends.",
          "msa_equivalent": "un golpe muy fuerte / un golpe emocional devastador", "sentence_translation": "When they told me, it was like ⟦a kick in the balls⟧, honestly.", "correction": ""}

STUB = """
window.__errs = []; window.addEventListener('error', (e) => window.__errs.push(String(e.message)));
window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + String(e.reason && e.reason.message || e.reason)));
window.YT = { PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }, Player: class { // (a stand-in for YouTube's player: a time that can be set)
  constructor(where, o) { this.t = 7; this.s = 2; this.on = o.events || {}; setTimeout(() => this.on.onReady && this.on.onReady({ target: this }), 50); return new Proxy(this, { get: (me, k) => (k in me ? me[k] : () => undefined) }); }
  getCurrentTime() { return this.t; } getDuration() { return 130; } getPlayerState() { return this.s; } seekTo(t) { this.t = t; } getAvailablePlaybackRates() { return [1]; } getPlaybackRate() { return 1; } getVolume() { return 50; } isMuted() { return false; } getVideoData() { return {}; }
  playVideo() { this.s = 1; this.on.onStateChange && this.on.onStateChange({ data: 1, target: this }); } pauseVideo() { this.s = 2; this.on.onStateChange && this.on.onStateChange({ data: 2, target: this }); } } };
window.__ai = { sent: [], wait: 60, answer: %s };
const realFetch = window.fetch;
window.fetch = async (url, opts) => { const u = String((url && url.url) || url);
  if (!u.includes('/llm/relay')) return realFetch(url, opts);
  __ai.sent.push(JSON.parse(opts.body)); await new Promise((r) => setTimeout(r, __ai.wait));
  return new Response(JSON.stringify({ status: 200, text: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(__ai.answer) }], usage: { input_tokens: 1, output_tokens: 1 } }) }), { headers: { 'Content-Type': 'application/json' } }); };
""" % json.dumps(ANSWER, ensure_ascii=False)

# (name, width, height, zoom, phone, app language)
WINDOWS = [("1366x768", 1366, 768, 1, False), ("1280x600", 1280, 600, 1, False), ("1000x450", 1000, 450, 1, False), ("1366x768 at 125%", 1366, 768, 1.25, False),
           ("1366x768 at 150%", 1366, 768, 1.5, False), ("1000x450 at 150%", 1000, 450, 1.5, False), ("phone 360x640", 360, 640, 1, True), ("phone 412x915", 412, 915, 1, True), ("phone on its side", 740, 360, 1, True)]

# Where the popup stands and whether each of its buttons can be reached (each brought into view as Tab would).
MEASURE = """
const el = [...document.querySelectorAll('.word-bubble')].find((x) => !x.hidden); if (!el) return null;
for (const d of el.querySelectorAll('details')) d.open = true;
await new Promise((r) => setTimeout(r, 250));
const W = innerWidth, H = innerHeight, r = el.getBoundingClientRect(), behind = [scrollX, scrollY, ...[...document.querySelectorAll('.transcript, .reader-text, .reel-words')].map((x) => x.scrollTop)];
const save = el.querySelector('[data-act="save"]'), acts = el.querySelector('.wb-actions'), top = el.querySelector('.wb-main') || el, body = el.querySelector('.wb-body');
const seen = (b) => { const q = b.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2, hit = document.elementFromPoint(x, y);
  return q.top >= -1 && q.bottom <= H + 1 && q.left >= -1 && q.right <= W + 1 && !!hit && (b === hit || b.contains(hit)); };
const atOnce = seen(save), reach = {};
for (const b of el.querySelectorAll('.wb-actions button')) { if (!b.getClientRects().length) continue; for (const p of [acts, el]) p.scrollTop = 0; b.focus(); await new Promise((r) => setTimeout(r, 20)); reach[b.dataset.act] = seen(b); b.blur(); }
const a = acts.getBoundingClientRect(), head = el.querySelector('.wb-head').getBoundingClientRect(), t = top.getBoundingClientRect();
const now = [scrollX, scrollY, ...[...document.querySelectorAll('.transcript, .reader-text, .reel-words')].map((x) => x.scrollTop)];
return { win: [W, H], box: [r.left, r.top, r.right, r.bottom].map(Math.round), inside: r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1, atOnce, reach,
  answer: Math.round(Math.min(a.top, t.bottom, r.bottom) - Math.max(t.top, r.top)), lower: [Math.round(a.height), acts.scrollHeight], split: top !== el, still: JSON.stringify(behind) === JSON.stringify(now) };
"""


def check(name, ok, why=""):
    PASSED[0] += bool(ok)
    if not ok:
        FAILED.append(name)
    if not ok or SHOTS:
        print(("ok    " if ok else "WRONG ") + name + (f"   {why}" if why else ""), flush=True)


class Page:
    def __init__(self, ws):
        self.ws, self.n, self.waiting = ws, 0, {}

    async def pump(self):
        async for raw in self.ws:
            msg = json.loads(raw)
            if msg.get("id") in self.waiting:
                self.waiting.pop(msg["id"]).set_result(msg)

    async def send(self, method, **params):
        self.n += 1
        fut = self.waiting[self.n] = asyncio.get_running_loop().create_future()
        await self.ws.send(json.dumps({"id": self.n, "method": method, "params": params}))
        return await asyncio.wait_for(fut, 40)

    async def js(self, code):
        res = (await self.send("Runtime.evaluate", expression=f"(async () => {{ {code} }})()", awaitPromise=True, returnByValue=True)).get("result", {})
        if "exceptionDetails" in res:
            raise RuntimeError(json.dumps(res["exceptionDetails"])[:900])
        return res.get("result", {}).get("value")

    async def shot(self, name):
        data = (await self.send("Page.captureScreenshot", format="png"))["result"]["data"]
        (OUT / f"{name}.png").write_bytes(base64.b64decode(data))

    async def window(self, w, h, zoom=1, phone=False, sharp=None):
        await self.send("Emulation.setDeviceMetricsOverride", width=round(w / zoom), height=round(h / zoom), deviceScaleFactor=sharp or (2 if phone else zoom), mobile=phone)
        await self.send("Emulation.setTouchEmulationEnabled", enabled=phone)
        await asyncio.sleep(0.4)

    async def press(self, x, y):
        for kind in ("mousePressed", "mouseReleased"):
            await self.send("Input.dispatchMouseEvent", type=kind, x=x, y=y, button="left", clickCount=1)

    async def wheel(self, x, y, by):
        await self.send("Input.dispatchMouseEvent", type="mouseWheel", x=x, y=y, deltaX=0, deltaY=by)
        await asyncio.sleep(0.25)

    async def look_up(self, where):
        """Tap the word nearest a corner or side of the text on screen, and wait for the whole answer."""
        for _ in range(60):  # (the first page after a start can take a while)
            if await self.js("return [...document.querySelectorAll('.reel-words, .reader-text, .transcript, .captions')].some((x) => x.getClientRects().length && x.querySelector('.w'));"):
                break
            await asyncio.sleep(0.1)
        at = await self.js("""const b = [...document.querySelectorAll('.word-bubble')].find((x) => !x.hidden); if (b) b.querySelector('.wb-close').click();
            const box = [...document.querySelectorAll('.reel-words, .reader-text, .transcript, .captions')].find((x) => x.getClientRects().length && x.querySelector('.w')); if (!box) return null; const r = box.getBoundingClientRect();
            const top = Math.max(r.top, 0), end = Math.min(r.bottom, innerHeight);
            const all = [...box.querySelectorAll('.w')].map((w) => w.getBoundingClientRect()).filter((q) => q.width && q.top >= top && q.bottom <= end && q.left >= 0 && q.right <= innerWidth)
              .filter((q) => { const hit = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return hit && hit.closest('.w'); });
            const score = { top: (q) => q.top, bottom: (q) => -q.bottom, right: (q) => -q.right, middle: (q) => Math.abs((q.top + q.bottom) / 2 - (top + end) / 2) }['%s'];
            const q = all.sort((a, b) => score(a) - score(b))[0]; return q ? [q.x + q.width / 2, q.y + q.height / 2] : null;""" % where)
        if not at:
            return False
        await self.press(*at)
        for _ in range(60):
            await asyncio.sleep(0.1)
            if await self.js("const b = [...document.querySelectorAll('.word-bubble')].find((x) => !x.hidden); return !!b && !!b.querySelector('.wb-meaning');"):
                break
        await asyncio.sleep(0.5)
        return True


def seed():
    """A page, a podcast episode, a video and a reel with the same made-up lines; returns {name: address}."""
    from app import db, pages, youtube
    db.set_settings({"study_language": "es", "ui_language": LANG, "theme": THEME, "welcome_seen": True, "definer_mode": "ai", "definer_provider": "claude",
                     "llm_key_claude": "sk-ant-" + "made-up", "definer_language": "English"})
    page = pages.save_page("example.com/cena", "La cena del viernes", [{"kind": "p", "text": t} for t in LINES], None, None, "es")["id"]
    timed = [{"start": i * 5.0, "end": i * 5.0 + 4.5, "text": t, "words": [[i * 5 + k * .3, i * 5 + k * .3 + .28, w] for k, w in enumerate(t.split())]} for i, t in enumerate(LINES)]
    video = youtube.save_video("abcdefghijk", "Una cena entre amigos", timed, channel="Prueba", duration=130, language="es")["id"]
    ids = {}
    with db.session() as conn:
        for name, kind, feed in (("podcast", "audio/mpeg", "https://example.com/rss"), ("reel", "video/instagram", "local:reels")):
            conn.execute("INSERT INTO feeds(url, uid, title, created_at, language) VALUES(?,?,?,1,'es')", (feed, name, "Voces del barrio"))
            f = conn.execute("SELECT id FROM feeds WHERE uid = ?", (name,)).fetchone()[0]
            e = ids[name] = conn.execute("INSERT INTO episodes(feed_id, uid, guid, title, audio_url, audio_type, status, duration, language, created_at, transcribed_at) VALUES(?,?,?,?,?,?,'done',130,'es',1,1)",
                                         (f, f"e-{name}", "g", "La cena del viernes", f"https://www.instagram.com/reel/{name}/" if name == "reel" else "https://example.com/a.mp3", kind)).lastrowid
            n = 0
            for i, line in enumerate(LINES):
                conn.execute("INSERT INTO segments(episode_id, idx, start, end, text, norm) VALUES(?,?,?,?,?,?)", (e, i, i * 5.0, i * 5.0 + 4.5, line, line.lower()))
                for k, w in enumerate(line.split()):
                    conn.execute("INSERT INTO words(episode_id, idx, seg_idx, start, end, text) VALUES(?,?,?,?,?,?)", (e, n, i, i * 5 + k * .3, i * 5 + k * .3 + .28, w))
                    n += 1
    return {"reader": f"#/episode/{page}", "podcast": f"#/episode/{ids['podcast']}", "video": f"#/episode/{video}", "reel": f"#/episode/{ids['reel']}"}


async def measure_all(page, places):
    only = ARGS.get("--only", "")
    for place, address in places.items():
        if only and only not in place:
            continue
        for name, w, h, zoom, phone in WINDOWS:
            if ARGS.get("--window", "") not in name or "--quick" in ARGS:
                continue
            if place == "reel" and not phone:
                continue
            await page.window(w, h, zoom, phone)
            await page.js(f"location.hash = '#/settings'; await new Promise((r) => setTimeout(r, 250)); location.hash = '{address}'; await new Promise((r) => setTimeout(r, 1300)); return 1;")
            for where in ("top", "bottom", "right", "middle"):
                label = f"{place}, {name}, a word at the {where}"
                if not await page.look_up(where):
                    print(f"      {label}: no word there")
                    continue
                m = await page.js(MEASURE)
                if SHOTS:
                    await page.shot(f"{TAG}-{place}-{name}-{where}".replace(" ", "_").replace("%", ""))
                if not m:
                    check(f"{label}: the popup opened", False)
                    continue
                facts = json.dumps(m)
                check(f"{label}: whole popup in the window", m["inside"], facts)
                check(f"{label}: every button can be reached", all(m["reach"].values()), facts)
                check(f"{label}: Save needs no scrolling", m["atOnce"] or m["win"][1] < 330, facts)
                check(f"{label}: a few lines of the answer show", m["answer"] >= 72 or m["win"][1] < 330, facts)
                check(f"{label}: the text behind stays put", m["still"], facts)
    await parts(page, places["podcast"])
    await captions(page, places["video"])
    errs = await page.js("return JSON.stringify(window.__errs);")
    check("no script errors", errs == "[]", errs)


OPEN = "const el = [...document.querySelectorAll('.word-bubble')].find((x) => !x.hidden), main = el.querySelector('.wb-main') || el, acts = el.querySelector('.wb-actions');"
IN = "const r = el.getBoundingClientRect(); return getComputedStyle(el).visibility === 'visible' && r.top >= -1 && r.bottom <= innerHeight + 1;"


async def parts(page, address):
    """Each part scrolls by itself, and the popup is placed again when it grows and when the window changes."""
    if ARGS.get("--only", "podcast") not in "podcast" or ARGS.get("--window"):
        return
    await page.window(1280, 600)
    await page.js(f"location.hash = '#/settings'; await new Promise((r) => setTimeout(r, 250)); location.hash = '{address}'; await new Promise((r) => setTimeout(r, 1300)); return 1;")
    await page.look_up("bottom")
    spot = await page.js(OPEN + "const m = main.getBoundingClientRect(), a = acts.getBoundingClientRect(); return [m.x + 60, m.bottom - 30, a.x + 60, a.y + 20];")
    state = OPEN + "return [Math.round(main.scrollTop), Math.round(acts.scrollTop), ...[...document.querySelectorAll('.transcript')].map((x) => Math.round(x.scrollTop)), scrollY];"
    was = await page.js(state)
    await page.wheel(spot[0], spot[1], 120)
    now = await page.js(state)
    check("the wheel over the answer scrolls the answer alone", now[0] > was[0] and now[1:] == was[1:], f"{was} {now}")
    await page.wheel(spot[0], spot[1], 5000)
    end = await page.js(state)
    await page.wheel(spot[0], spot[1], 900)
    await page.wheel(spot[2], spot[3], 900)
    check("at its end, and over buttons that all show, nothing else scrolls", await page.js(state) == end, str(end))
    await page.js(OPEN + "main.scrollTop = 0; main.querySelector('.wb-src').focus(); return 1;")
    for kind in ("rawKeyDown", "keyUp"):
        await page.send("Input.dispatchKeyEvent", type=kind, key="PageDown", code="PageDown", windowsVirtualKeyCode=34)
    await asyncio.sleep(0.6)
    key = await page.js(state)
    check("Page Down scrolls the answer, not the page", key[0] > 0 and key[1:] == was[1:], str(key))
    for w, h in ((1000, 420), (700, 900), (1366, 330)):
        await page.window(w, h)
        check(f"still in the window when it becomes {w}x{h}", await page.js(OPEN + "await new Promise((r) => setTimeout(r, 200));" + IN))
    await page.window(1366, 330)
    low = await page.js(OPEN + "acts.style.maxHeight = '50px'; await new Promise((r) => setTimeout(r, 150)); const a = acts.getBoundingClientRect(); return [a.x + 60, a.y + 25, acts.scrollHeight > acts.clientHeight];")
    was = await page.js(state)
    await page.wheel(low[0], low[1], 60)
    now = await page.js(state)
    check("buttons with no room for all scroll by themselves", low[2] and now[1] > was[1] and now[0] == was[0], f"{low} {was} {now}")
    # A short answer that grows after it was placed.
    await page.window(1280, 600)
    await page.js("window.__ai.full = window.__ai.answer; window.__ai.answer = { ...window.__ai.answer, explanation: '', other_meanings: [], dialect_note: '', msa_equivalent: '', lemma: '', morphology: '', sentence_translation: 'A long translation. '.repeat(40) }; return 1;")
    await page.look_up("top")
    small = await page.js(OPEN + "return main.scrollHeight;")
    grown = await page.js(OPEN + "for (const d of el.querySelectorAll('details')) d.open = true; await new Promise((r) => setTimeout(r, 300)); return main.scrollHeight;")
    check("it grows when Sentence translation is opened, and stays in the window", grown > small and await page.js(OPEN + IN), f"{small} {grown}")
    await page.js("window.__ai.answer = window.__ai.full; return 1;")


async def captions(page, address):
    """A word of the captions under a video: the popup is part of the bar under them (never over the video)."""
    if ARGS.get("--only", "video") not in "video" or ARGS.get("--window"):
        return
    for w, h in ((1366, 768), (1280, 600), (1000, 450)):
        await page.window(w, h)
        await page.js(f"location.hash = '#/settings'; await new Promise((r) => setTimeout(r, 250)); location.hash = '{address}'; await new Promise((r) => setTimeout(r, 1500)); return 1;")
        await page.js("const p = document.querySelector('.player'); if (!p.classList.contains('panel-open')) document.querySelector('#toggle-panel').click(); await new Promise((r) => setTimeout(r, 600)); return 1;")
        await page.look_up("middle")
        await page.js("document.querySelector('#toggle-panel').click(); await new Promise((r) => setTimeout(r, 900)); return 1;")
        if not await page.look_up("middle"):
            print(f"      captions, {w}x{h}: no word there")
            continue
        m = await page.js(MEASURE)
        clear = await page.js(OPEN + "const v = document.querySelector('#screen, .screen').getBoundingClientRect(), r = el.getBoundingClientRect(); return el.classList.contains('docked') && r.top >= v.bottom - 1;")
        await page.shot(f"{TAG}-captions-{w}x{h}")
        check(f"captions, {w}x{h}: in the window, under the video, every button reached", m["inside"] and clear and all(m["reach"].values()) and m["atOnce"], json.dumps(m))


async def phrase(page, address, first, last, down=0):
    """Several words looked up together, dragged across with the mouse: from `first` to `last` in the podcast's lines."""
    await page.js(f"location.hash = '#/settings'; await new Promise((r) => setTimeout(r, 250)); location.hash = '{address}'; await new Promise((r) => setTimeout(r, 1500)); return 1;")
    a = await page.js("const all = [...document.querySelectorAll('.transcript .w')], i = all.findIndex((w, k) => w.textContent.trim() === %s && all.slice(k, k + 8).some((x) => x.textContent.replace(/[^\\p{L}]/gu, '') === %s)), j = all.findIndex((w, k) => k > i && w.textContent.replace(/[^\\p{L}]/gu, '') === %s);"
                      "const box = document.querySelector('.transcript'); box.scrollTop += all[i].getBoundingClientRect().top - box.getBoundingClientRect().top - %d; await new Promise((r) => setTimeout(r, 400));"
                      "return [all[i], all[j]].map((w) => { const q = w.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; });" % (json.dumps(first), json.dumps(last), json.dumps(last), down))
    await page.send("Input.dispatchMouseEvent", type="mousePressed", x=a[0][0], y=a[0][1], button="left", clickCount=1)
    for k in range(1, 7):
        await page.send("Input.dispatchMouseEvent", type="mouseMoved", x=a[0][0] + (a[1][0] - a[0][0]) * k / 6, y=a[0][1] + (a[1][1] - a[0][1]) * k / 6, button="left", buttons=1)
        await asyncio.sleep(0.04)
    await page.send("Input.dispatchMouseEvent", type="mouseReleased", x=a[1][0], y=a[1][1], button="left", clickCount=1)
    await asyncio.sleep(1.5)


async def picture(page, places):
    """The owner's own selection with its long answer, in a small window and on a phone."""
    for name, w, h, phone, down in (("window", 1000, 640, False, 170), ("phone", 390, 700, True, 10)):
        await page.window(w, h, 1, phone, 2)
        await phrase(page, places["podcast"], "una", "huevas", down)
        await page.js(OPEN + "const m = main.scrollHeight > main.clientHeight ? main : el; m.scrollTop += main.querySelector('.wb-row, .wb-ipa')?.getBoundingClientRect().top - m.getBoundingClientRect().top - el.querySelector('.wb-head').offsetHeight - 4; await new Promise((r) => setTimeout(r, 200)); return 1;")
        await page.shot(f"{TAG}-picture-{name}")


async def drive(page, places):
    if "--picture" in ARGS:
        await picture(page, places)
        return
    await measure_all(page, places)


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    own = Path(tempfile.mkdtemp(prefix="tamkeen-popup-"))
    os.environ["APS_DATA_DIR"], os.environ["APS_DESKTOP"] = str(own / "data"), "0"
    sys.dont_write_bytecode = True
    (own / "data").mkdir()
    os.chdir(REPO)
    real = socket.create_connection
    def here_only(address, *a, **k):  # (nothing leaves this computer: no captions, no check for updates)
        if address[0] not in ("127.0.0.1", "localhost", "::1"):
            raise OSError("no network in this check")
        return real(address, *a, **k)
    socket.create_connection = here_only
    sys.path.insert(0, str(REPO))
    port, debug = free_port(), free_port()
    from app.desktop import Server
    server = Server(port)
    server.start()
    places = seed()
    proc = subprocess.Popen([EDGE, "--headless=new", f"--remote-debugging-port={debug}", f"--user-data-dir={own / 'browser'}", "--window-size=1400,900", "--mute-audio", "--no-first-run", "--disable-extensions",
                             "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost, EXCLUDE 127.0.0.1", "about:blank"])
    try:
        for _ in range(80):
            try:
                tabs = json.load(urllib.request.urlopen(f"http://127.0.0.1:{debug}/json"))
                target = next(t for t in tabs if t["type"] == "page")
                break
            except Exception:
                time.sleep(0.25)
        async with websockets.connect(target["webSocketDebuggerUrl"], max_size=None) as ws:
            page = Page(ws)
            pump = asyncio.ensure_future(page.pump())
            for m in ("Page.enable", "Runtime.enable", "Network.enable"):
                await page.send(m)
            await page.send("Network.setCacheDisabled", cacheDisabled=True)
            await page.send("Page.addScriptToEvaluateOnNewDocument", source=STUB)
            await page.send("Emulation.setFocusEmulationEnabled", enabled=True)
            await page.send("Page.navigate", url=f"http://localhost:{port}/#/settings")
            await asyncio.sleep(3)
            if await page.js("const { api } = await import('/js/app.js'); const s = await api('/settings'); return String(s.google_email || '');"):
                raise SystemExit("STOPPED: this data folder is signed in to Google Drive")
            await page.js("localStorage.setItem('videoPanel', 'true'); localStorage.setItem('tamkeenSetupLater', '1'); localStorage.setItem('tamkeenToursSeen', JSON.stringify({ vocab: 1, review: 1, home: 1, library: 1, game: 1, player: 1, reader: 1, reels: 1 }));"
                          "for (let i = 0; i < 20; i++) { document.querySelectorAll('.lex-offer button:last-of-type').forEach((b) => b.click()); await new Promise((r) => setTimeout(r, 60)); } return 1;")
            await drive(page, places)
            try:
                await asyncio.wait_for(page.send("Browser.close"), 5)
            except Exception:
                pass
            pump.cancel()
    except Exception as e:
        check("ran to its end", False, f"{type(e).__name__}: {e}")
    finally:
        proc.terminate()
        server.stop()
        time.sleep(1)
        shutil.rmtree(own, ignore_errors=True)
    print(f"{PASSED[0]} fine, {len(FAILED)} wrong")
    sys.stdout.flush()
    os._exit(1 if FAILED else 0)


if __name__ == "__main__":
    asyncio.run(main())
