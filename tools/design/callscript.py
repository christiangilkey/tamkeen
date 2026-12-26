"""The voice call's whole-screen script (prototype call_script), played with a pretend Google in a hidden browser: checks
and pictures. Nothing is sent anywhere: the page's WebSocket, the key check and every AI request are replaced before the
call starts, the key is made up, and the microphone is the browser's own test sound.

    python -u tools/design/callscript.py OUTDIR [--browser PATH] [--part highlight]

--part plays one part only (the parts are the functions play_...); without it, the whole of play().

It starts the app's own server on a new data folder in the temp folder (removed at the end), as steady.py does, prints one
line for each check and ends with exit code 1 if any failed.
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
REPO = Path(__file__).resolve().parents[2]
BROWSERS = [r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            shutil.which("msedge") or "", shutil.which("google-chrome") or "", shutil.which("chromium") or ""]
EDGE = ARGS.get("--browser") or next((b for b in BROWSERS if b and Path(b).exists()), "")
if not EDGE:
    raise SystemExit("No Edge or Chrome found: give one with --browser PATH")

import websockets  # noqa: E402


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


SERVER_PORT, PORT = free_port(), free_port()
URL = f"http://localhost:{SERVER_PORT}"
OWN = Path(tempfile.mkdtemp(prefix="tamkeen-steady-"))
FAILED = []


def free_mb():
    """Memory still free on the computer, in MB (Windows; a big number elsewhere)."""
    if os.name != "nt":
        return 1 << 20
    import ctypes

    class Status(ctypes.Structure):
        _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong)] + [(n, ctypes.c_ulonglong) for n in "abcdefg"]
    st = Status()
    st.dwLength = ctypes.sizeof(st)
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(st))
    return st.b // (1 << 20)


def check(name, ok, note=""):
    print(f"  {'OK    ' if ok else 'FAILED'} {name}{'  ' + str(note) if note != '' else ''}")
    if not ok:
        FAILED.append(name)


# The pretend Google: window.__g says things as the Live API does; window.__fix answers the correction requests.
FAKE = r"""
(() => {
  const real = window.fetch.bind(window);
  const g = window.__g = { sent: [], asked: [], ideas: [], fixes: {}, fail: 0, wait: 0, sock: null };
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  const answer = (o) => json({ status: 200, text: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }] }) });
  window.fetch = async (url, opts) => {
    const u = String((url && url.url) || url);
    if (u.includes('generativelanguage.googleapis.com')) return json({});
    if (u.includes('/llm/relay')) {
      const req = JSON.parse(opts.body), user = req.body.contents[0].parts[0].text;
      if (user.includes('THE LEARNER SAID: ')) {
        const said = user.split('THE LEARNER SAID: ')[1];
        g.asked.push(said);
        await new Promise((r) => setTimeout(r, g.wait));
        if (g.fail) return json({ status: g.fail, text: '{"error":{"message":"You exceeded your current quota"}}' });
        return answer({ heard: 'clear', mistakes: g.fixes[said] || [] });
      }
      if (user.includes('THE PARTNER SO FAR')) { g.ideaAsks = (g.ideaAsks || 0) + 1; return answer({ partner: '', ideas: g.ideas }); }
      return answer({ meaning: g.meaning || 'pleases; (I) like', correction: '' });
    }
    return real(url, opts);
  };
  const Real = window.WebSocket;
  window.WebSocket = function (url, p) {
    if (!String(url).includes('generativelanguage')) return new Real(url, p);
    g.sock = this; this.readyState = 0;
    this.send = (x) => { const m = JSON.parse(x); if (!(m.realtimeInput && m.realtimeInput.audio)) g.sent.push(m); if (m.setup) setTimeout(() => this.onmessage && this.onmessage({ data: '{"setupComplete":{}}' }), 30); };
    this.close = () => { this.readyState = 3; };
    setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); }, 30);
  };
  Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
  const say = (c) => g.sock.onmessage && g.sock.onmessage({ data: JSON.stringify({ serverContent: c }) });
  g.ai = async (text, ms = 0) => { for (const w of text.match(/.{1,7}/gsu) || []) { say({ outputTranscription: { text: w } }); if (ms) await new Promise((r) => setTimeout(r, ms)); } };
  g.me = async (text, ms = 0) => { for (const w of text.match(/\S+\s*|\s+/gu) || []) { say({ inputTranscription: { text: w } }); if (ms) await new Promise((r) => setTimeout(r, ms)); } };
  g.voice = (s) => say({ modelTurn: { parts: [{ inlineData: { mimeType: 'audio/pcm;rate=24000', data: btoa('\0'.repeat(48000 * s)) } }] } });
  g.stop = () => say({ interrupted: true });
  g.turn = () => say({ turnComplete: true });
})(); return 1;
"""
OPEN = """const { openVoiceCall } = await import('/js/components/voicecall.js'); const { buildPrompt, settle } = await import('/js/convprompt.js'); const { feature } = await import('/js/prototype.js');
  const { callStatus } = await import('/js/callage.js'); await callStatus();
  const lang = %s; window.__g.sent.length = 0; window.__g.asked.length = 0;
  openVoiceCall({ lang, level: '2', explain: 'English', prompt: buildPrompt(settle({}, lang), { lang, call: true, quiet: feature('call_script') }) });
  await new Promise((r) => setTimeout(r, 900)); return document.querySelector('.vc') ? document.querySelector('.vc').dataset.view : 'none';"""

ES = {
    "ideas": [{"text": "¿Es difícil cocinar comida mexicana?", "meaning": "Is it difficult to cook Mexican food?", "kind": "question"},
              {"text": "Me gustaría aprender a hacer tacos.", "meaning": "I'd like to learn to make tacos.", "kind": "answer"}],
    "fixes": {"Ayer yo fui al tienda y compré muchos verduras.": [
        {"wrong": "al tienda", "better": "a la tienda", "why": "\"Tienda\" is feminine, so it takes \"a la\", not \"al\".", "kind": "grammar"},
        {"wrong": "muchos", "better": "muchas", "why": "\"Verduras\" is feminine, so it needs \"muchas\".", "kind": "grammar"}],
        "Mi hermana es muy alto.": [{"wrong": "alto", "better": "alta", "why": "It describes your sister, so it ends in -a.", "kind": "grammar"}]},
}
AR = {
    "ideas": [{"text": "نعم، أحب الطبخ كثيرًا.", "meaning": "Yes, I like cooking a lot.", "kind": "answer"}],
    "fixes": {"أمس أنا ذهب إلى السوق مع أختي.": [{"wrong": "أنا ذهب", "better": "أنا ذهبت", "why": "With \"I\", the past tense ends in -tu: dhahabtu.", "kind": "grammar"}]},
}


class Page:
    def __init__(self, ws):
        self.ws, self.n, self.waiting = ws, 0, {}

    async def pump(self):
        async for raw in self.ws:
            msg = json.loads(raw)
            if msg.get("id") in self.waiting:
                self.waiting.pop(msg["id"]).set_result(msg)

    async def send(self, method, params=None):
        self.n += 1
        fut = asyncio.get_event_loop().create_future()
        self.waiting[self.n] = fut
        await self.ws.send(json.dumps({"id": self.n, "method": method, "params": params or {}}))
        return await asyncio.wait_for(fut, 40)

    async def js(self, code):
        r = await self.send("Runtime.evaluate", {"expression": f"(async () => {{ {code} }})()", "awaitPromise": True, "returnByValue": True})
        res = r.get("result", {})
        if "exceptionDetails" in res:
            raise RuntimeError(json.dumps(res["exceptionDetails"])[:900])
        return res.get("result", {}).get("value")

    async def shot(self, name, still=True):
        if free_mb() < 2500:  # (the owner is using the computer: closed cleanly, tried again later)
            raise SystemExit(f"STOPPED: only {free_mb()} MB of memory free")
        if still:
            await self.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": 2, "y": 2})  # (no word looks pointed at)
        await asyncio.sleep(0.25)
        r = await self.send("Page.captureScreenshot", {"format": "png"})
        (OUT / f"call-script-{name}.png").write_bytes(base64.b64decode(r["result"]["data"]))
        print(f"  picture call-script-{name}.png")

    async def size(self, w, h, scale=2):
        await self.send("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": scale, "mobile": w < 700})
        await asyncio.sleep(0.25)

    async def tap(self, find):
        """A real click in the middle of the element `find` (a JS expression) gives."""
        at = await self.js(f"const e = {find}; if (!e) return null; const r = e.getClientRects()[0]; return [r.left + r.width / 2, r.top + r.height / 2];")
        if not at:
            raise RuntimeError(f"nothing to tap: {find}")
        for kind in ("mousePressed", "mouseReleased"):
            await self.send("Input.dispatchMouseEvent", {"type": kind, "x": at[0], "y": at[1], "button": "left", "clickCount": 1})
        await asyncio.sleep(0.35)

    async def escape(self):
        for kind in ("keyDown", "keyUp"):
            await self.send("Input.dispatchKeyEvent", {"type": kind, "key": "Escape", "code": "Escape", "windowsVirtualKeyCode": 27})
        await asyncio.sleep(0.2)


WORD = "[...document.querySelectorAll('.vcs .tw')].find((w) => w.textContent === %s)"
SCRIPT = "return JSON.stringify([...document.querySelectorAll('.vcs-line')].map((l) => [l.dataset.who, l.querySelector('.vcs-text').textContent]));"
WIDE = "return [...document.querySelectorAll('.vc *')].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).length;"


# How a crossed-out stretch looks now: [text of the lit pieces, their colours, lit words inside, all crossed-out pieces]
LIT = """const seen = (e) => { const c = getComputedStyle(e).backgroundColor; return c === 'rgba(0, 0, 0, 0)' || c === 'transparent' ? '' : c; };
  const all = [...document.querySelectorAll('.vcs-wrong')], lit = all.filter(seen);
  return JSON.stringify({ text: lit.map((m) => m.textContent).join(''), colours: [...new Set(lit.map(seen))].length, words: [...document.querySelectorAll('.vcs-wrong .tw')].filter(seen).map((w) => w.textContent),
    rows: new Set(lit.flatMap((m) => [...m.getClientRects()].map((r) => Math.round(r.top)))).size, pieces: all.length });"""


async def play_highlight(page):
    """A crossed-out stretch of several words lights up whole: pointed at, focused, tapped; over a line break; right to left."""
    said = "Ayer yo fui con mi hermana al tienda grande de el centro."
    data = {**ES, "fixes": {said: [{"wrong": "al tienda grande de el centro", "better": "a la tienda grande del centro", "why": "\"Tienda\" is feminine: \"a la\". \"De\" and \"el\" join to \"del\".", "kind": "grammar"},
                                  {"wrong": "yo fui", "better": "fui", "why": "Spanish leaves \"yo\" out here.", "kind": "grammar"}]}}
    wrong = "al tienda grande de el centro"
    strict = ARGS.get("--before") is None  # (--before 1: pictures of a copy that still has the bug)

    async def lit(name, text, rows=1):
        got = json.loads(await page.js(LIT))
        if strict:
            check(name, got["text"] == text and not got["words"] and (not text or got["colours"] == 1 and got["rows"] >= rows), got)
        else:
            print("  before:", name, got)

    async def point(word):
        at = await page.js(f"const r = ({WORD % json.dumps(word)}).getClientRects()[0]; return [r.left + r.width / 2, r.top + r.height / 2];")
        await page.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": at[0], "y": at[1]})
        await asyncio.sleep(0.3)

    for w, h, name in ((1280, 800, "desktop"), (390, 844, "390")):
        await page.size(w, h, 2)
        await talk(page, "es", data, "¡Hola! ¿Qué hiciste ayer?", said, "¡Qué bien!")
        rows = 2 if w < 700 else 1
        await lit(f"{name}: nothing is lit by itself", "")
        for word in ("tienda", "centro"):
            await point(word)
            await lit(f"{name}: pointing at \"{word}\" lights the whole stretch", wrong, rows)
        await page.shot(f"hl-{name}-hover", still=False)
        await point("fui")
        await lit(f"{name}: the other mistake lights alone", "yo fui")
        await point("hermana")
        await lit(f"{name}: pointing away puts it out", "")
        await page.tap(WORD % '"grande"')
        await page.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": 2, "y": 2})
        await asyncio.sleep(0.2)
        await lit(f"{name}: tapped, it stays lit while its card is open", wrong, rows)
        await page.shot(f"hl-{name}-card")
        if strict:
            check(f"{name}: one button for the stretch", await page.js("return [...document.querySelectorAll('.vcs-wrong[role=button]')].map((m) => m.textContent).join('|');") == f"yo fui|{wrong}")
            await page.tap("[...document.querySelectorAll('.vcs-old .tw')].find((w) => w.textContent === 'tienda')")
            check(f"{name}: one crossed-out word can be looked up, from the card", await page.js("const b = document.querySelector('.word-bubble:not([hidden])'); return !!b && b.querySelector('.wb-word').textContent.trim() === 'tienda' && !document.querySelector('.vcs-card').hidden;"))
            await page.escape()
            await page.escape()
            await lit(f"{name}: closed, it goes out (the focus is still on it)", wrong if await page.js("return document.activeElement.matches('.vcs-wrong:focus-visible');") else "")
            await page.js("document.activeElement.blur(); document.querySelector('.vcs-wrong').focus(); return 1;")
            for kind in ("rawKeyDown", "keyUp"):
                await page.send("Input.dispatchKeyEvent", {"type": kind, "key": "Tab", "code": "Tab", "windowsVirtualKeyCode": 9})
            await asyncio.sleep(0.2)
            await lit(f"{name}: the keyboard's focus lights all of it", wrong, rows)
            await page.tap("document.querySelector('.vc-fixes input')")
            await page.tap(WORD % '"tienda"')
            check(f"{name}: corrections off, its words are ordinary words", await page.js("return !!document.querySelector('.word-bubble:not([hidden])') && document.querySelector('.vcs-card').hidden;"))
            await page.escape()
            await page.tap("document.querySelector('.vc-fixes input')")
        await shut(page)
    ar = "أمس في المساء أنا ذهب إلى السوق الكبيرة مع أختي الصغيرة."
    await talk(page, "ar", {**AR, "fixes": {ar: [{"wrong": "ذهب إلى السوق الكبيرة مع أختي", "better": "ذهبت إلى السوق الكبير مع أختي", "why": "With \"I\", the past tense ends in -tu.", "kind": "grammar"}]}}, "أهلاً! ماذا فعلت أمس؟", ar, "جميل!")
    await point("السوق")
    await lit("Arabic: the whole stretch, over a line break", "ذهب إلى السوق الكبيرة مع أختي", 2)
    await page.shot("hl-arabic-hover", still=False)
    await shut(page)
    ja = "昨日は学校を行きました。"
    await talk(page, "ja", {**ES, "fixes": {ja: [{"wrong": "を行き", "better": "に行き", "why": "You go \"ni\" a place.", "kind": "grammar"}]}}, "こんにちは。", ja, "そうですか。")
    await page.js("const m = [...document.querySelectorAll('.vcs-wrong')].at(-1), r = m.getClientRects()[0]; window.__at = [r.left + r.width / 2, r.top + r.height / 2]; return 1;")
    at = await page.js("return window.__at;")
    await page.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": at[0], "y": at[1]})
    await asyncio.sleep(0.3)
    await lit("Japanese: the whole stretch, though it may cut a word", "を行き")
    await shut(page)


async def shut(page):
    await page.js("const x = document.querySelector('.vc-whole [data-close], .vc-modal [data-close]'); if (x) x.click(); return 1;")
    await asyncio.sleep(0.3)


async def talk(page, lang, data, first, mine, answer):
    """A call up to the learner's first corrected line and the answer to it."""
    await page.js(f"Object.assign(window.__g, {json.dumps(data, ensure_ascii=False)}); return 1;")
    view = await page.js(OPEN % json.dumps(lang))
    check(f"the call opens ({lang})", view == "call", view)
    await page.js(f"await __g.ai({json.dumps(first)}); __g.turn(); await new Promise((r) => setTimeout(r, 200)); await __g.me({json.dumps(mine)}); await __g.ai({json.dumps(answer)}); return 1;")
    await asyncio.sleep(1.1)


async def play(page):
    first = "¡Hola! Me llamo Ana y me gusta mucho cocinar. ¿Qué hiciste ayer?"
    mine = "Ayer yo fui al tienda y compré muchos verduras."
    # ---- a phone: the AI talking
    await page.size(390, 844)
    await page.js(f"Object.assign(window.__g, {json.dumps(ES, ensure_ascii=False)}); return 1;")
    check("the call opens", await page.js(OPEN % '"es"') == "call")
    setup = await page.js("return JSON.stringify(__g.sent[0].setup);")
    check("Google is asked for my words", '"inputAudioTranscription":{}' in setup)
    check("the AI is told not to correct me", "Never correct me" in setup and "CORRECTIONS, SPOKEN" not in setup)
    await page.js("__g.voice(2); await __g.ai('¡Hola! Me llamo Ana y me gusta mucho coci'); await new Promise((r) => setTimeout(r, 400)); return 1;")
    check("words can be tapped while it speaks", await page.js("return document.querySelectorAll('.vcs .tw').length;") >= 8)
    await page.shot("01-ai-speaking")
    box = json.loads(await page.js("const r = document.querySelector('.vc-whole .modal-box').getBoundingClientRect(), x = document.querySelector('.vc-x').getBoundingClientRect(); return JSON.stringify([r.left, r.top, r.width, r.height, innerWidth - x.right, x.top, x.width, x.height, document.elementFromPoint(20, 5).closest('.vc-whole') ? 1 : 0]);"))
    check("it covers the whole screen, X at the top right, 44 px", box[:4] == [0, 0, 390, 844] and box[4] <= 16 and box[5] <= 24 and box[6] >= 44 and box[7] >= 44 and box[8] == 1, box)
    # a word's card open while more text comes
    await page.tap(WORD % '"gusta"')
    await asyncio.sleep(0.6)  # (its little pop is over)
    before = await page.js(f"const r = ({WORD % json.dumps('gusta')}).getBoundingClientRect(); return JSON.stringify([r.left, r.top]);")
    await page.shot("02-word-open-while-speaking")
    await page.js("await __g.ai('nar. ¿Qué hiciste ayer? Cuéntame un poco de tu día y de lo que comiste, si te acuerdas.'); return 1;")
    after = await page.js(f"const r = ({WORD % json.dumps('gusta')}).getBoundingClientRect(); return JSON.stringify([r.left, r.top]);")
    check("the word's card stays open and the word doesn't move when text is added", before == after and await page.js("return !!document.querySelector('.word-bubble:not([hidden])') && !!document.querySelector('.tw-on');"), f"{before} {after}")
    await page.escape()
    check("Escape closes the word's card, not the call", await page.js("return !document.querySelector('.word-bubble:not([hidden])') && document.querySelector('.vc').dataset.view === 'call';"))
    await page.js("__g.turn(); return 1;")
    await asyncio.sleep(0.5)
    # ---- me talking
    await page.js("await __g.me('Ayer yo fui al tienda y '); return 1;")
    await page.shot("03-me-speaking")
    check("nothing is asked while I talk", await page.js("return __g.asked.length;") == 0)
    await page.js("await __g.me('compré muchos verduras.'); await __g.ai('¡Qué bien! ¿Y qué'); return 1;")
    await asyncio.sleep(1.2)
    check("one request for my turn", await page.js("return JSON.stringify(__g.asked);") == json.dumps([mine], ensure_ascii=False, separators=(",", ":")))
    check("two mistakes struck through", await page.js("return document.querySelectorAll('.vcs-wrong[data-first]').length;") == 2)
    check("the text itself is unchanged", json.loads(await page.js(SCRIPT))[1] == ["me", mine])
    await page.shot("04-corrected-line")
    # ---- the card
    await page.tap("document.querySelector('.vcs-wrong')")
    card = await page.js("const c = document.querySelector('.vcs-card'); return c.hidden ? '' : c.innerText;")
    check("a tap opens the mistake's card", all(x in card for x in ("al tienda", "a la tienda", "feminine", "Ayer yo fui a la tienda y compré muchas verduras.", "may have misheard")), card.replace("\n", " | "))
    await page.shot("05-card-open")
    await page.js("await __g.ai(' cocinaste con las verduras?'); return 1;")
    check("the card stays open while the AI talks", await page.js("return !document.querySelector('.vcs-card').hidden;"))
    await page.tap("[...document.querySelectorAll('.vcs-better .tw')].at(-1)")
    check("words in the card can be tapped too", await page.js("return !!document.querySelector('.word-bubble:not([hidden])') && !document.querySelector('.vcs-card').hidden;"))
    # Android's back button, the way the phone app sends it: the word, then the card, then the call
    back = "const { closeTopBox } = await import('/js/gamepad.js'); closeTopBox(); await new Promise((r) => setTimeout(r, 150)); return JSON.stringify([!!document.querySelector('.word-bubble:not([hidden])'), !!document.querySelector('.vcs-card:not([hidden])'), !!document.querySelector('.vc')]);"
    steps = [json.loads(await page.js(back)) for _ in range(2)]
    check("back closes the word, then the card, and the call goes on", steps == [[False, True, True], [False, False, True]], steps)
    # ---- interrupting
    await page.js("__g.stop(); await __g.me('Mi hermana es muy alto.'); __g.turn(); await __g.ai('¿Cuánto mide?'); return 1;")
    await asyncio.sleep(1.1)
    lines = json.loads(await page.js(SCRIPT))
    check("interrupting: its line, mine, its next one", [w for w, _ in lines] == ["ai", "me", "ai", "me", "ai"] and lines[3][1] == "Mi hermana es muy alto.", lines[2:])
    # ---- scrolled up
    await page.js("await __g.ai(' Yo soy bastante baja, la verdad. En mi familia todos son bajos menos mi abuelo, que era altísimo. ¿Y tú?'); __g.turn(); return 1;")
    await asyncio.sleep(0.6)
    check("the newest line is in view", await page.js("const s = document.querySelector('.vcs-scroll'); return s.scrollHeight - s.scrollTop - s.clientHeight < 3;"))
    await page.js("document.querySelector('.vcs-scroll').scrollTop = 0; await new Promise((r) => setTimeout(r, 150)); await __g.me('Yo soy alto.'); return 1;")
    check("scrolled up: it stays there, with a Newest button", await page.js("return document.querySelector('.vcs-scroll').scrollTop === 0 && !document.querySelector('.vcs-newest').hidden;"))
    await page.shot("06-scrolled-up")
    await page.tap("document.querySelector('.vcs-newest')")
    check("Newest goes back down", await page.js("const s = document.querySelector('.vcs-scroll'); return s.scrollHeight - s.scrollTop - s.clientHeight < 3 && document.querySelector('.vcs-newest').hidden;"))
    # ---- corrections off
    n = await page.js("return __g.asked.length;")
    await page.tap("document.querySelector('.vc-fixes input')")
    await page.js("await __g.ai('¡Qué suerte!'); __g.turn(); await __g.me('Sí, mi hermana es muy alto.'); await __g.ai('Claro.'); __g.turn(); return 1;")
    await asyncio.sleep(1.1)
    check("off: nothing is asked and no mark shows", await page.js("return __g.asked.length;") == n and await page.js("const m = document.querySelector('.vcs-wrong'); return getComputedStyle(m).textDecorationLine === 'none' && !m.hasAttribute('role');"))
    await page.shot("07-corrections-off")
    await page.tap("document.querySelector('.vc-fixes input')")
    # ---- "You could say" folded
    asks = await page.js("return __g.ideaAsks;")
    await page.tap("document.querySelector('.vc-fold')")
    await page.js("await __g.me('Me gusta el pan.'); await __g.ai('A mí también.'); __g.turn(); return 1;")
    await asyncio.sleep(1)
    check("folded: no ideas are asked for", await page.js("return __g.ideaAsks;") == asks)
    await page.shot("08-ideas-folded")
    # ---- at the key's limit
    await page.js("__g.fail = 429; await __g.me('Mi hermana es muy alto.'); await __g.ai('Ya veo.'); __g.turn(); return 1;")
    await asyncio.sleep(1.1)
    check("at the limit: one quiet line, the call goes on", await page.js("return !document.querySelector('.vc-paused').hidden && document.querySelector('.vc').dataset.view === 'call';"))
    await page.shot("09-paused")
    await page.js("__g.fail = 0; return 1;")
    await page.tap("document.querySelector('.vc-fold')")
    # ---- hung up
    await page.tap("document.querySelector('.vc-hang')")
    check("after hanging up the script and its marks stay", await page.js("return document.querySelector('.vc').dataset.view === 'ended' && document.querySelectorAll('.vcs-line').length > 8 && document.querySelectorAll('.vcs-wrong').length > 0;"))
    await page.js("document.querySelector('.vcs-scroll').scrollTop = 0; await new Promise((r) => setTimeout(r, 200)); return 1;")
    await page.shot("10-ended")
    await page.tap("document.querySelector('.vcs-wrong')")
    check("and a mistake still opens", await page.js("return !document.querySelector('.vcs-card').hidden;"))
    await page.escape()
    await page.tap("document.querySelector('.vc-x')")
    check("the X closes it, and nothing of the script is kept", await page.js("return !document.querySelector('.vc') && !JSON.stringify({ ...localStorage, ...sessionStorage }).includes('hermana');"))
    # ---- the X and the back button during a call hang up
    for name, how in (("the X", "document.querySelector('.vc-x').click(); await new Promise((r) => setTimeout(r, 150));"), ("back", "const { closeTopBox } = await import('/js/gamepad.js'); closeTopBox(); await new Promise((r) => setTimeout(r, 150));")):
        await page.js(OPEN % '"es"')
        check(f"{name} during a call hangs up", await page.js(f"const s = __g.sock; {how} return !document.querySelector('.vc') && s.readyState === 3;"))

    # ---- other sizes
    more = "¡Qué bien! ¿Y qué cocinaste con las verduras?"
    for w, h, name in ((360, 640, "360"), (1280, 800, "desktop")):
        await page.size(w, h, 2 if w < 700 else 1)
        await talk(page, "es", ES, first, mine, more)
        await page.shot(f"11-{name}-corrected")
        await page.tap("document.querySelector('.vcs-wrong')")
        await page.shot(f"12-{name}-card")
        check(f"{name}: nothing sticks out sideways", await page.js(WIDE) == 0)
        check(f"{name}: the state fits its line", await page.js("const s = document.querySelector('.lvh-state'); return s.scrollWidth <= s.clientWidth;"))
        room = await page.js("return document.querySelector('.vcs-scroll').clientHeight;")
        check(f"{name}: the script has room", room >= 200, room)
        await page.escape()
        if w > 700:
            await page.tap(WORD % '"cocinaste"')
            await page.shot(f"13-{name}-word")
            await page.escape()
        await shut(page)

    # ---- Arabic, with the app in Arabic too
    await page.size(390, 844)
    await page.js("const { saveSettings } = await import('/js/app.js'); await saveSettings({ study_language: 'ar', ui_language: 'ar' }); return 1;")
    await start(page)
    await talk(page, "ar", AR, "أهلاً! أنا أحبّ الطبخ كثيرًا، وأنت؟ ماذا فعلت أمس؟", "أمس أنا ذهب إلى السوق مع أختي.", "جميل! وماذا اشتريتما من السوق؟")
    check("Arabic: the page and the script run right to left", await page.js("return document.documentElement.dir === 'rtl' && getComputedStyle(document.querySelector('.vcs-text')).direction === 'rtl';"))
    check("Arabic: the mistake is marked", await page.js("return [...document.querySelectorAll('.vcs-wrong')].map((m) => m.textContent).join('');") == "أنا ذهب")
    await page.shot("14-arabic-corrected")
    await page.tap("document.querySelector('.vcs-wrong')")
    await page.shot("15-arabic-card")
    check("Arabic: nothing sticks out sideways", await page.js(WIDE) == 0)
    await page.escape()
    await shut(page)
    await page.js("const { saveSettings } = await import('/js/app.js'); await saveSettings({ study_language: 'es', ui_language: 'en' }); return 1;")

    # ---- the first time: the privacy line; and light colours
    await page.send("Emulation.setEmulatedMedia", {"features": [{"name": "prefers-color-scheme", "value": "light"}]})
    await page.js("localStorage.removeItem('callPrivacyToldScript'); return 1;")
    await start(page)
    check("the first time, the privacy line comes first", await page.js(OPEN % '"es"') == "ready" and "written on this screen" in await page.js("const p = document.querySelector('.vc-privacy'); return p.hidden ? '' : p.textContent;"))
    await page.shot("16-before-first-call-light")
    await shut(page)
    await page.js("localStorage.setItem('callPrivacyToldScript', '1'); return 1;")
    await talk(page, "es", ES, first, mine, more)
    await page.shot("17-corrected-light")
    await shut(page)
    await page.send("Emulation.setEmulatedMedia", {"features": [{"name": "prefers-color-scheme", "value": "dark"}]})

    # ---- everyone else: the call as it was
    await page.js("localStorage.removeItem('tamkeenPrototype'); localStorage.setItem('callPrivacyTold', '1'); return 1;")
    await start(page)
    await page.js(f"Object.assign(window.__g, {json.dumps(ES, ensure_ascii=False)}); return 1;")
    check("switch off: the old screen", await page.js(OPEN % '"es"') == "call" and await page.js("return !document.querySelector('.vcs, .vc-whole, .vc-fixes');"))
    setup = await page.js("return JSON.stringify(__g.sent[0].setup);")
    check("switch off: Google gets what it got before", "inputAudioTranscription" not in setup and "CORRECTIONS, SPOKEN" in setup)
    await page.js("await __g.ai('¡Hola! ¿Qué tal? Me gusta'); await __g.me('Mi hermana es alto.'); __g.turn(); return 1;")
    await asyncio.sleep(1)
    check("switch off: no corrections are asked for, my words don't show", await page.js("return __g.asked.length === 0 && !document.querySelector('.vc').textContent.includes('hermana');"))
    await page.shot("18-old-screen-unchanged")
    await shut(page)


async def start(page):
    await page.send("Page.reload", {"ignoreCache": True})
    await asyncio.sleep(3.5)
    await page.js("""window.__errs = window.__errs || []; window.addEventListener('error', (e) => window.__errs.push(String(e.message)));
        window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + String(e.reason && e.reason.message || e.reason)));
        document.querySelectorAll('.lex-offer-back, .modal-back').forEach((x) => x.remove()); return 1;""")
    await page.js(FAKE)


async def main():
    os.environ["APS_DATA_DIR"] = str(OWN / "data")
    os.environ["APS_DESKTOP"] = "0"
    (OWN / "data").mkdir()
    os.chdir(REPO)
    sys.path.insert(0, str(REPO))
    from app.desktop import Server
    server = Server(SERVER_PORT)
    server.start()
    proc = subprocess.Popen([EDGE, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={OWN / 'browser'}", "--window-size=1280,900", "--hide-scrollbars", "--mute-audio",
                             "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--disable-extensions", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "about:blank"])
    try:
        target = None
        for _ in range(80):
            try:
                target = next(t for t in json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json")) if t["type"] == "page")
                break
            except Exception:
                time.sleep(0.25)
        async with websockets.connect(target["webSocketDebuggerUrl"], max_size=None) as ws:
            page = Page(ws)
            pump = asyncio.ensure_future(page.pump())
            try:
                for m in ("Page.enable", "Runtime.enable", "Network.enable"):
                    await page.send(m)
                await page.send("Emulation.setEmulatedMedia", {"features": [{"name": "prefers-color-scheme", "value": "dark"}]})
                await page.send("Page.navigate", {"url": f"{URL}/#/vocab"})
                await asyncio.sleep(4)
                if await page.js("const { api } = await import('/js/app.js'); return String((await api('/settings')).google_email || '');"):
                    raise SystemExit("STOPPED: this data folder is signed in to Google Drive.")
                await page.js("""const { saveSettings } = await import('/js/app.js');
                    await saveSettings({ welcome_seen: true, study_language: 'es', ui_language: 'en', dli_student: 'on', call_key_gemini: 'AIza-made-up-for-a-test', definer_provider: 'gemini', definer_mode: 'ai', llm_key_gemini: 'AIza-made-up-for-a-test' });
                    for (const [k, v] of Object.entries({ tamkeenSetupLater: '1', tamkeenPrototype: '1', callPrivacyToldScript: '1', tamkeenToursSeen: JSON.stringify({ vocab: 1, review: 1, home: 1, library: 1, game: 1 }) })) localStorage.setItem(k, v);
                    return 1;""")
                await asyncio.sleep(2.5)
                await start(page)
                await globals()[f"play_{ARGS['--part']}" if "--part" in ARGS else "play"](page)
                errs = await page.js("return JSON.stringify(window.__errs || []);")
                check("no errors on the page", errs == "[]", errs)
            finally:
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
        time.sleep(1)
        shutil.rmtree(OWN, ignore_errors=True)
    print(f"RESULT: {'all checks passed' if not FAILED else str(len(FAILED)) + ' failed: ' + '; '.join(FAILED)}")
    return 1 if FAILED else 0


sys.exit(asyncio.run(main()))
