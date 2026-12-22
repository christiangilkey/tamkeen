"""Pictures of the reverse look (prototype reverse_look) in the real app, in each colour choice.

    python tools/design/reverse_look.py OUT_FOLDER [--only a,b,c] [--theme light|dark] [--lang ar] [--study es] [--width 390] [--height 844] [--calm 1]

Starts the app on a new, empty data folder (never yours), adds a few cards, opens a review with prototype mode on, and
photographs it in a headless Edge: a normal card, the new colours washing in, the reverse card's front and back, the
colours washing out, and the normal card after it. The app has choice A in review.css (.rv-reverse); B and C are kept
here and laid over it, so all three can be photographed again.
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

REPO = Path(__file__).resolve().parents[2]
ARGS = dict(zip(sys.argv[2::2], sys.argv[3::2]))
OUT = Path(sys.argv[1])
sys.stdout.reconfigure(encoding="utf-8")
THEME, LANG, STUDY = ARGS.get("--theme", "light"), ARGS.get("--lang", "en"), ARGS.get("--study", "ar")
W, H = int(ARGS.get("--width", 390)), int(ARGS.get("--height", 844))
EDGE = next(b for b in (r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe") if Path(b).exists())

# (deep, mid, bright, light 1, light 2, edge, on the edge, card, ink, dark card, dark ink)
CHOICES = {
    "a": None,  # copper: what review.css has
    "b": ("#0b2a12", "#1f5a24", "#4b8a2a", "190, 220, 70", "40, 150, 80", "#8cc63f", "#10260a", "#e9f7d9", "#14280f", "#17290f", "#e9f7d9"),
    "c": ("#3a0a24", "#86184c", "#c8336b", "255, 130, 160", "200, 50, 120", "#ff8fab", "#3a0a24", "#ffe3ea", "#3a0a24", "#3a1022", "#ffe3ea"),
}
NAMES = ("deep", "mid", "bright", "light-1", "light-2", "edge", "on-edge", "card", "ink")

WORDS = {
    "ar": [("كتاب", "book", "قرأت الكتاب في المكتبة", "I read the book in the library."), ("بيت", "house", "", ""), ("شمس", "sun", "", ""),
           ("قمر", "moon", "", ""), ("ماء", "water", "", ""), ("خبز", "bread", "", ""), ("باب", "door", "", ""), ("ولد", "boy", "", ""),
           ("بنت", "girl", "", ""), ("مدرسة", "school", "", "")],
    "es": [("biblioteca", "library", "Estudio en la biblioteca todas las tardes.", "I study in the library every afternoon."), ("casa", "house", "", ""),
           ("sol", "sun", "", ""), ("luna", "moon", "", ""), ("agua", "water", "", ""), ("pan", "bread", "", ""), ("puerta", "door", "", ""),
           ("libro", "book", "", ""), ("escuela", "school", "", ""), ("mesa", "table", "", "")],
}[STUDY]
MARKED = {"ar": "قرأت ⟦الكتاب⟧ في المكتبة", "es": "Estudio en la ⟦biblioteca⟧ todas las tardes."}[STUDY]


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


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
            raise RuntimeError(json.dumps(res["exceptionDetails"])[:700])
        return res.get("result", {}).get("value")

    async def shot(self, name):
        data = (await self.send("Page.captureScreenshot", format="png"))["result"]["data"]
        (OUT / f"{name}.png").write_bytes(base64.b64decode(data))


async def one(page, choice, tag):
    """A review from its first card, up to and past the reverse card."""
    # (every choice starts from the same ten new words: a review uses them up)
    await page.js("const { api } = await import('/js/app.js'); const v = await api('/vocab'); for (const w of Array.isArray(v) ? v : v.vocab) await api(`/vocab/${w.id}`, { method: 'DELETE' });"
                  "for (const [text, meaning, sentence, translation] of " + json.dumps(WORDS, ensure_ascii=False)
                  + f") await api('/vocab', {{ method: 'POST', body: {{ text, meaning, sentence, translation, language: '{STUDY}', source: 'test' }} }}); return 1;")
    await page.js("location.hash = '#/vocab'; return 1;")
    await page.send("Page.reload", ignoreCache=True)
    await asyncio.sleep(3.5)
    if CHOICES[choice]:
        v = dict(zip(NAMES, CHOICES[choice]))
        dark = {**v, "card": CHOICES[choice][9], "ink": CHOICES[choice][10]}
        css = ".rv-wash, .rv-reverse {%s}" % "".join(f"--rev-{k}: {x} !important;" for k, x in (dark if THEME == "dark" else v).items())
        await page.js(f"const s = document.createElement('style'); s.textContent = {json.dumps(css)}; document.head.append(s); return 1;")
    # (the store: the first word was missed twice when read, so it is the one checked)
    got = await page.js("""const { api } = await import('/js/app.js'); const v = await api('/vocab'); const list = Array.isArray(v) ? v : v.vocab;
        const w = list.find((x) => x.text === %s); const uid = String(w.uid || w.id);
        localStorage.setItem('tamkeenReadingChecks', JSON.stringify({ words: { [uid]: { taps: 1, n: 2, ok: 0, run: -2, need: true, at: 1, touched: Date.now(), tap: Date.now(), s: %s, src: 'tap', tr: %s } } }));
        localStorage.setItem('reviewReadingChecks', JSON.stringify('more'));
        document.querySelector('.vs-go').click(); await new Promise((r) => setTimeout(r, 2200)); return !!document.querySelector('.rv');"""
        % tuple(json.dumps(x, ensure_ascii=False) for x in (WORDS[0][0], MARKED, WORDS[0][3])))
    print("  ", tag, "review open:", got)
    await page.js("document.querySelectorAll('.lex-offer button:last-of-type').forEach((b) => b.click()); return 1;")
    await page.shot(f"{tag}-1-normal")
    for _ in range(14):
        if await page.js("return !!document.querySelector('.rc-card');"):
            break
        await page.js("const b = document.querySelector('.rv-show'); if (b) b.click(); return 1;")
        await asyncio.sleep(0.8)
        if await page.js("const b = document.querySelector('.rv .rv-yes'); if (b) b.click(); return 1;"):
            for _ in range(8):
                await asyncio.sleep(0.12)
                if await page.js("return !!document.querySelector('.rc-card');"):
                    break
    if not await page.js("return !!document.querySelector('.rc-card');"):
        await page.shot(f"{tag}-stuck")
        raise SystemExit("no reverse card came: see the -stuck picture")
    await page.shot(f"{tag}-2-washing-in")
    await asyncio.sleep(1.6)
    await page.shot(f"{tag}-3-front")
    print("   sizes:", await page.js("""const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e);
        return [s, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color].join(' '); };
        return [q('.rc-card'), q('.rc-kind'), q('.rv-wash'), document.querySelector('.rv').className].join(' ; ');"""))
    await page.js("document.querySelector('.rv-show').click(); return 1;")
    await asyncio.sleep(0.9)
    await page.shot(f"{tag}-4-back")
    await page.js("document.querySelector('.rv .rv-yes').click(); return 1;")
    await asyncio.sleep(0.35)
    await page.shot(f"{tag}-5-washing-out")
    await asyncio.sleep(1.6)
    await page.shot(f"{tag}-6-normal-again")
    print("   after:", await page.js("return [document.querySelector('.rv').className, 'wash left: ' + !!document.querySelector('.rv-wash'), 'errors: ' + JSON.stringify(window.__errs || [])].join(' ; ');"))


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    own = Path(tempfile.mkdtemp(prefix="tamkeen-reverse-"))
    server_port, port = free_port(), free_port()
    os.environ["APS_DATA_DIR"], os.environ["APS_DESKTOP"] = str(own / "data"), "0"
    (own / "data").mkdir()
    os.chdir(REPO)
    sys.path.insert(0, str(REPO))
    from app.desktop import Server
    server = Server(server_port)
    server.start()
    proc = subprocess.Popen([EDGE, "--headless=new", f"--remote-debugging-port={port}", f"--user-data-dir={own / 'browser'}", f"--window-size={W},{H}",
                             "--hide-scrollbars", "--mute-audio", "--no-first-run", "--disable-extensions", "about:blank"])
    try:
        for _ in range(80):
            try:
                target = next(t for t in json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/json")) if t["type"] == "page")
                break
            except Exception:
                time.sleep(0.25)
        async with websockets.connect(target["webSocketDebuggerUrl"], max_size=None) as ws:
            page = Page(ws)
            pump = asyncio.ensure_future(page.pump())
            pump.add_done_callback(lambda f: f.cancelled() or f.exception())
            for m in ("Page.enable", "Runtime.enable", "Network.enable"):
                await page.send(m)
            await page.send("Page.addScriptToEvaluateOnNewDocument", source="window.__errs = []; addEventListener('error', (e) => __errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason && e.reason.message || e.reason)));")
            await page.send("Network.setCacheDisabled", cacheDisabled=True)
            await page.send("Emulation.setDeviceMetricsOverride", width=W, height=H, deviceScaleFactor=2, mobile=W < 700)
            features = [{"name": "prefers-color-scheme", "value": THEME}]
            if "--calm" in ARGS:
                features.append({"name": "prefers-reduced-motion", "value": "reduce"})
            await page.send("Emulation.setEmulatedMedia", features=features)
            await page.send("Page.navigate", url=f"http://localhost:{server_port}/#/vocab")
            await asyncio.sleep(3)
            await page.js("""for (const [k, v] of Object.entries({ tamkeenPrototype: '1', tamkeenSetupLater: '1', reviewAutoplay: 'false', reviewNewPerDay: '50',
                tamkeenToursSeen: JSON.stringify({ vocab: 1, review: 1, home: 1, library: 1, game: 1 }) })) localStorage.setItem(k, v); return 1;""")
            if await page.js("const { api } = await import('/js/app.js'); return String((await api('/settings')).google_email || '');"):
                raise SystemExit("STOPPED: this data folder is signed in to Google Drive")
            await page.js(f"const {{ saveSettings }} = await import('/js/app.js'); await saveSettings({{ welcome_seen: true, study_language: '{STUDY}', ui_language: '{LANG}', theme: '{THEME}' }}); return 1;")
            for choice in ARGS.get("--only", "a,b,c").split(","):
                await one(page, choice, f"{choice}-{THEME}-{STUDY}" + ("-calm" if "--calm" in ARGS else ""))
            try:
                await asyncio.wait_for(page.send("Browser.close"), 5)
            except Exception:
                pass
            pump.cancel()
    finally:
        proc.terminate()
        server.stop()
        shutil.rmtree(own, ignore_errors=True)


asyncio.run(main())
