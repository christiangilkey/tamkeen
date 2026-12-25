"""The microphone in the notes boxes (prototype notes_mic) tried in the real app, with a stand-in for the browser's speech
recognition, and photographed.

    python -u tools/design/notes_mic.py OUT_FOLDER [--part check|desktop|pictures|all] [--width 390] [--height 844] [--lang en] [--theme light] [--others 1] [--www FOLDER] [--tag NAME]

Starts the app on a new, empty data folder (never yours), adds a few cards and drives a headless Edge (nothing is heard or
sent anywhere). `check` presses the real buttons on a review card, a word opened on the Vocab list and in Add words, as the
web app does it (words as they are spoken); `desktop` the computer's own way (a recording, then the text); `pictures`
photographs a card. `--www mobile/www` tries the phone and web app's own build (node mobile/scripts/build-www.mjs) in place of
the computer's app. Exit code 1 when a check fails.
"""
import asyncio
import base64
import http.server
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

import websockets

REPO = Path(__file__).resolve().parents[2]
if len(sys.argv) < 2 or sys.argv[1].startswith("-"):
    raise SystemExit(__doc__)
OUT = Path(sys.argv[1])
ARGS = dict(zip(sys.argv[2::2], sys.argv[3::2]))
sys.stdout.reconfigure(encoding="utf-8")
W, H, LANG = int(ARGS.get("--width", 390)), int(ARGS.get("--height", 844)), ARGS.get("--lang", "en")
PART, TAG = ARGS.get("--part", "all"), ARGS.get("--tag", "notes-mic")
EDGE = next((b for b in (r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                         r"C:\Program Files\Google\Chrome\Application\chrome.exe") if Path(b).exists()), "")
WWW = ARGS.get("--www", "")
FAILED = []

# (`WAY`: "live" = the web app's way, "record" = the computer's, "none" = a browser that can't hear and has no key)
FAKE = """
const WAY = '%s';
if (WAY !== 'record') window.TAMKEEN_WEB = true;
window.__errs = []; window.addEventListener('error', (e) => window.__errs.push(String(e.message)));
window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + String(e.reason && e.reason.message || e.reason)));
window.__sr = { all: [], now: null, fail: '', deny: false, on: () => !!window.__sr.now };
class Fake {
  constructor() { this.said = []; }
  start() { __sr.all.push(this); __sr.now = this; if (__sr.fail) { const f = __sr.fail; setTimeout(() => { this.onerror && this.onerror({ error: f }); this.end(); }, 20); } }
  end() { if (this.over) return; this.over = true; if (__sr.now === this) __sr.now = null; this.onend && this.onend(); }
  stop() { setTimeout(() => { if (this.tail) { this.say(this.tail, true); } this.end(); }, this.slow || 40); }
  abort() { setTimeout(() => this.end(), 5); }
  say(text, final) { this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: !!final })] }); }
}
for (const k of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, k, { value: WAY === 'live' ? Fake : undefined, configurable: true, writable: true });
if (navigator.permissions) navigator.permissions.query = async () => ({ state: __sr.deny ? 'denied' : 'prompt' });
if (navigator.mediaDevices) { const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); let asked = 0;
  navigator.mediaDevices.getUserMedia = async (c) => { __sr.asked = ++asked; if (__sr.deny) throw new DOMException('no', 'NotAllowedError'); return real(c); }; }
const realFetch = window.fetch;
window.fetch = async (url, opts) => { const u = String((url && url.url) || url);
  if (u.includes('/stt/say')) { __sr.sent = u; await new Promise((r) => setTimeout(r, __sr.slowWriting || 500));
    if (__sr.noModel) return new Response(JSON.stringify({ detail: 'No transcription model selected yet.' }), { status: 409, headers: { 'Content-Type': 'application/json' } });
    return new Response(JSON.stringify({ text: __sr.written || 'sitting on a pot', local: true }), { headers: { 'Content-Type': 'application/json' } }); }
  return realFetch(url, opts); };
"""

CARDS = [("كتاب", "book", "قرأت الكتاب في المكتبة", "I read the book in the library.", "", ""),
         ("بطة", "duck", "رأيت بطة في النهر", "I saw a duck in the river.", "noun, feminine", "a duck a pot"),
         ("شمس", "sun", "", "", "", ""), ("قمر", "moon", "", "", "", ""), ("ماء", "water", "", "", "", ""), ("خبز", "bread", "", "", "", "")]
# (the app in Arabic: someone learning Spanish, so that the language's label shows)
STUDY = "ar"
SAID = ("a book", "a book sits in a kitchen tub", "and the kitten tabs its pages", "in the river", "a word I heard in a song about the sea")
if LANG == "ar":
    STUDY = "es"
    CARDS = [("libro", "كتاب", "Leo un libro en la biblioteca.", "أقرأ كتابًا في المكتبة.", "", ""), ("pato", "بطة", "Vi un pato en el río.", "رأيت بطة في النهر.", "اسم مذكر", "بطة على الباب"),
             ("sol", "شمس", "", "", "", ""), ("luna", "قمر", "", "", "", "")]
    SAID = ("كتاب", "كتاب ليبرا على الميزان", "وصديقي يقرأ كل يوم في الحديقة", "في النهر", "كلمة سمعتها في أغنية عن البحر")


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def check(name, ok, seen=""):
    print(f"  {'OK    ' if ok else 'FAILED'} {name}{'' if ok else '   saw: ' + repr(seen)}")
    if not ok:
        FAILED.append(name)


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

    async def tap(self, sel):
        """A real press in the middle of `sel` (the focus moves, or doesn't, as it would under a finger)."""
        at = await self.js(f"""const e = [...document.querySelectorAll({json.dumps(sel)})].find((x) => x.getClientRects().length); if (!e) return null;
            e.scrollIntoView({{ block: 'center' }}); await new Promise((r) => setTimeout(r, 80)); const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2;
            const hit = document.elementFromPoint(x, y); return {{ x, y, hit: !!hit && (e.contains(hit) || hit.contains(e)), on: hit ? hit.className : '' }};""")
        if not at or not at["hit"]:
            raise RuntimeError(f"can't tap {sel}: {at}")
        for kind in ("mousePressed", "mouseReleased"):
            await self.send("Input.dispatchMouseEvent", type=kind, x=at["x"], y=at["y"], button="left", clickCount=1)
        await asyncio.sleep(0.25)

    async def key(self, key, code=0, **mods):
        for kind in ("rawKeyDown", "keyUp"):
            await self.send("Input.dispatchKeyEvent", type=kind, key=key, windowsVirtualKeyCode=code, **mods)
        await asyncio.sleep(0.1)

    async def say(self, text, final=False):
        await self.js(f"for (let i = 0; i < 50 && !__sr.now; i++) await new Promise((r) => setTimeout(r, 100)); __sr.now.say({json.dumps(text)}, {json.dumps(final)}); return 1;")
        await asyncio.sleep(0.08)

    async def val(self, sel):
        return await self.js(f"const e = document.querySelector({json.dumps(sel)}); return e ? e.value : null;")

    async def saved(self, text, field):
        return await self.js(f"const {{ api }} = await import('/js/app.js'); const v = await api('/vocab'); const w = (Array.isArray(v) ? v : v.vocab).find((x) => x.text === {json.dumps(text)}); return w ? w[{json.dumps(field)}] : null;")

    async def way(self, way):
        if getattr(self, "script", None):
            await self.send("Page.removeScriptToEvaluateOnNewDocument", identifier=self.script)
        self.script = (await self.send("Page.addScriptToEvaluateOnNewDocument", source=FAKE % way))["result"]["identifier"]

    async def vocab(self, proto=True, more=""):
        if WWW:  # (the phone and web app save a moment after each change: before the page is opened again)
            await self.js("const m = await import('/js/store.js'); await m.flushLibrary(); return 1;")
        await self.js(f"localStorage.setItem('tamkeenPrototype', '{'1' if proto else '0'}'); {more} location.hash = '#/vocab'; return 1;")
        await self.send("Page.reload", ignoreCache=True)
        await asyncio.sleep(3.2)
        await self.js("document.querySelectorAll('.lex-offer button:last-of-type').forEach((b) => b.click()); return 1;")

    async def cards(self):
        """The same cards again, none of them answered."""
        await self.js("const { api } = await import('/js/app.js'); const v = await api('/vocab'); for (const w of Array.isArray(v) ? v : v.vocab) await api(`/vocab/${w.id}`, { method: 'DELETE' });"
                      "for (const [text, meaning, sentence, translation, notes, memo] of " + json.dumps(CARDS, ensure_ascii=False)
                      + ") { const got = await api('/vocab', { method: 'POST', body: { text, meaning, sentence, translation, language: '" + STUDY + "', source: 'test' } });"
                      " const w = got.vocab || got; await api(`/vocab/${w.id}`, { method: 'PATCH', body: { notes, memo } }); } return 1;")

    async def review(self, word):
        """A review, with the card of `word` on the table, its back up."""
        await self.js("document.querySelector('.vs-go').click(); await new Promise((r) => setTimeout(r, 1500)); return 1;")
        for _ in range(12):
            await self.js("const b = document.querySelector('.rv-show'); if (b) b.click(); await new Promise((r) => setTimeout(r, 900)); return 1;")
            await self.js("document.querySelectorAll('.tour').forEach((x) => x.remove()); return 1;")
            if await self.js("const w = document.querySelector('.rv-back .rv-word'); return w ? w.textContent : '';") == word:
                await self.js("document.querySelectorAll('.tour').forEach((x) => x.remove()); return 1;")
                return
            await self.js("const b = document.querySelector('.rv .rv-yes'); if (b) b.click(); await new Promise((r) => setTimeout(r, 1500)); return 1;")
        raise RuntimeError(f"the card {word} never came")


G, M = ".rv-field:nth-of-type(1) .nm-mic", ".rv-details .rv-field:has(.memo) .nm-mic"
STATE = "return [...document.querySelectorAll('.nm-mic')].map((b) => b.dataset.state).join(' ');"
LINE = "const l = [...document.querySelectorAll('.nm-line')].find((x) => !x.hidden); return l ? l.querySelector('.nm-say').textContent : '';"
NEXT = "document.querySelector('.rv .rv-yes').click(); await new Promise((r) => setTimeout(r, 1400)); return 1;"


async def recorded_instead(page):
    """A language this browser can't hear live, with something here that writes a recording down."""
    await page.tap(M)
    await asyncio.sleep(1.2)
    check("where a recording can be written down: that instead, straight away", await page.js(STATE) == "idle rec" and not await page.js("return __sr.on();"), await page.js(STATE))
    await page.tap(M)
    await asyncio.sleep(1.5)
    check("and its text comes", (await page.val(".memo")).endswith("big tree now sitting on a pot"), await page.val(".memo"))


async def part_check(page):
    print("Off: everything as before")
    await page.way("live")
    await page.vocab(proto=False)
    await page.cards()
    await page.vocab(proto=False)
    await page.review("بطة")
    check("review card: no microphone, the boxes not wrapped", await page.js("return !document.querySelector('.nm-mic, .nm-box, .nm-line') && document.querySelector('.memo').parentElement.className === 'rv-field';"))
    off = await page.js("const s = getComputedStyle(document.querySelector('.memo')); return [s.padding, s.minHeight].join();")
    check("the box's own spacing", off == "10px 13px,42px", off)

    print("Review card")
    await page.cards()
    await page.vocab()
    await page.review("بطة")
    check("two microphones", await page.js(STATE) == "idle idle", await page.js(STATE))
    sizes = await page.js("""return [...document.querySelectorAll('.nm-mic')].map((b) => { const r = b.getBoundingClientRect(), t = b.parentElement.querySelector('textarea'), q = t.getBoundingClientRect(), c = getComputedStyle(t);
        return r.width >= 44 && r.height >= 44 && r.right <= q.right + 0.5 && r.top >= q.top - 0.5 && q.right - parseFloat(c.paddingRight) <= r.left + 0.5; });""")
    check("44 px, inside the right end, the text clear of it", sizes == [True, True], sizes)
    # the cursor in the middle of the text
    await page.js("const m = document.querySelector('.memo'); m.focus(); m.setSelectionRange(6, 6); return 1;")
    await page.tap(M)
    check("it listens; the cursor stays in the box", await page.js("return document.activeElement.className === 'memo' && __sr.on();"))
    check("the first time: where the voice goes, in the line", "Google" in await page.js(LINE) or "Microsoft" in await page.js(LINE), await page.js(LINE))
    check("asked for the microphone first", await page.js("return __sr.asked;") == 1)
    check("in the app's language", await page.js("return __sr.now.lang;") == "en-US", await page.js("return __sr.now.lang;"))
    grew = []
    for words in ("sitting", "sitting on", "sitting on a green"):
        await page.say(words)
        grew.append(await page.val(".memo"))
    check("words growing at the cursor, the rest untouched", grew == ["a duck sitting a pot", "a duck sitting on a pot", "a duck sitting on a green a pot"], grew)
    check("the cursor after the words", await page.js("return document.querySelector('.memo').selectionStart;") == len("a duck sitting on a green"))
    check("the time bar waits", await page.js("await new Promise((r) => setTimeout(r, 300)); return document.querySelector('.rv-timer').classList.contains('held');"))
    await page.tap(M)
    await asyncio.sleep(0.8)
    check("a tap stops it", await page.js(STATE) == "idle idle" and not await page.js("return __sr.on();"))
    check("saved as typing is", await page.saved("بطة", "memo") == "a duck sitting on a green a pot", await page.saved("بطة", "memo"))
    await page.key("z", 90, modifiers=2)
    await asyncio.sleep(0.8)
    check("Ctrl+Z: as it was, and saved", await page.val(".memo") == "a duck a pot" and await page.saved("بطة", "memo") == "a duck a pot", await page.val(".memo"))
    # not being edited: at the end; a pause ends it
    await page.js("document.activeElement.blur(); return 1;")
    await page.tap(M)
    check("not edited: the box doesn't take the cursor (no keyboard on a phone)", await page.js("return document.activeElement !== document.querySelector('.memo');"))
    check("the line the second time", await page.js(LINE) == "Listening…", await page.js(LINE))
    await page.say("in the river")
    check("at the end, with a space", await page.val(".memo") == "a duck a pot in the river", await page.val(".memo"))
    await asyncio.sleep(2.6)
    check("a pause stops it", not await page.js("return __sr.on();") and await page.js(STATE) == "idle idle")
    check("the line goes", await page.js(LINE) == "", await page.js(LINE))
    # nothing said
    await page.tap(M)
    await page.js("__sr.now.end(); await new Promise((r) => setTimeout(r, 100)); return 1;")
    check("nothing heard: said calmly, the text as it was", "didn't hear" in await page.js(LINE) and await page.val(".memo") == "a duck a pot in the river", await page.js(LINE))
    # the other language
    await page.tap(G)
    await page.say("feminine word")
    await page.tap(".nm-lang")
    await asyncio.sleep(0.3)
    check("the label switches to the language studied and goes on listening", await page.js("return __sr.on() && __sr.now.lang;") == "ar-SA", await page.js("return __sr.now && __sr.now.lang;"))
    await page.say("بطة")
    check("both kept", await page.val(".notes") == "noun, feminine feminine word بطة", await page.val(".notes"))
    check("remembered on the device", await page.js("return localStorage.getItem('notesMicLang');") == "study")
    # typing takes over
    await page.js("document.querySelector('.notes').focus(); return 1;")
    await page.send("Input.insertText", text="!")
    await asyncio.sleep(0.3)
    check("typing stops it, nothing lost", await page.val(".notes") == "noun, feminine feminine word بطة!" and not await page.js("return __sr.on();"), await page.val(".notes"))
    await page.js("localStorage.setItem('notesMicLang', 'own'); return 1;")
    # one microphone, and Esc
    await page.tap(G)
    await page.tap(M)
    check("the other box's microphone takes over", await page.js(STATE) == "idle rec", await page.js(STATE))
    await page.key("Escape", 27)
    await asyncio.sleep(0.3)
    check("Esc stops the listening, the review stays", await page.js("return !!document.querySelector('.rv') && !__sr.on();"))
    # answered while listening: the last word comes when the next card is up
    await page.js("document.activeElement.blur(); return 1;")
    await page.tap(M)
    await page.js("__sr.now.tail = 'under a big'; __sr.now.slow = 1800; __sr.now.say('under a'); return 1;")
    await page.js(NEXT)
    word = await page.js("const b = document.querySelector('.rv-show'); if (b) b.click(); await new Promise((r) => setTimeout(r, 1500)); return document.querySelector('.rv-word') ? document.querySelector('.rv-word').textContent : '';")
    check("the next card is up, its notes empty", word != "بطة" and await page.val(".memo") == "", [word, await page.val(".memo")])
    check("answered while listening: every word on the card it was spoken on", await page.saved("بطة", "memo") == "a duck a pot in the river under a big", await page.saved("بطة", "memo"))
    check("and none on the next", await page.saved(word, "memo") in ("", None), await page.saved(word, "memo"))
    # Undo while listening
    await page.tap(M)
    await page.js("__sr.now.tail = 'light and heat'; __sr.now.slow = 1500; __sr.now.say('light and'); document.querySelector('.rv-undo').click(); await new Promise((r) => setTimeout(r, 2200)); return 1;")
    check("Undo: the first card is back with its words", await page.val(".memo") == "a duck a pot in the river under a big", await page.val(".memo"))
    check("the other kept its own", await page.saved(word, "memo") == "light and heat", await page.saved(word, "memo"))
    # answered, then taken back before the last word came
    await page.tap(M)
    await page.js("__sr.now.tail = 'tree now'; __sr.now.slow = 3600; __sr.now.say('tree'); " + NEXT)
    await page.js("document.querySelector('.rv-undo').click(); await new Promise((r) => setTimeout(r, 3400)); return 1;")
    check("answered, taken back, then the last word: it shows in the box", await page.val(".memo") == "a duck a pot in the river under a big tree now", await page.val(".memo"))
    # problems, as in the web app with no key: nothing else here can write a recording down (this page's own server could)
    await page.js("window.__rec = window.MediaRecorder; window.MediaRecorder = undefined; __sr.fail = 'network'; return 1;")
    await page.tap(M)
    await asyncio.sleep(0.3)
    check("no network: said, the text as it was", "No connection" in await page.js(LINE) and (await page.val(".memo")).endswith("big tree now"), await page.js(LINE))
    await page.js("__sr.fail = 'not-allowed'; return 1;")
    await page.tap(M)
    await asyncio.sleep(0.4)
    check("permission refused: the app's own popup says how to allow it", await page.js("return !!document.querySelector('.fix-box');") and await page.js(STATE) == "idle idle")
    await page.js("const b = document.querySelector('.fix-no'); if (b) b.click(); await new Promise((r) => setTimeout(r, 400)); return 1;")
    await page.tap(M)
    await asyncio.sleep(0.4)
    check("refused again at once: the line says it (no second popup)", "permission" in await page.js(LINE) and not await page.js("return !!document.querySelector('.fix-box');"), await page.js(LINE))
    await page.js("__sr.fail = 'language-not-supported'; return 1;")
    await page.tap(M)
    await asyncio.sleep(0.4)
    check("language not supported: said, and remembered", "can't write down this language" in await page.js(LINE) and "en-US" in (await page.js("return localStorage.getItem('liveWordsMissing') || '';")), await page.js(LINE))
    await page.js("window.MediaRecorder = window.__rec; return 1;")
    if not WWW:
        await recorded_instead(page)
    await page.js("__sr.fail = ''; localStorage.removeItem('liveWordsMissing'); return 1;")
    # closed while listening
    await page.tap(M)
    await page.js("__sr.now.tail = 'the end'; __sr.now.slow = 700; __sr.now.say('the'); return 1;")
    await page.js("document.querySelector('.rv-x').click(); await new Promise((r) => setTimeout(r, 1600)); return 1;")
    got = await page.saved("بطة", "memo")
    check("closed while listening: kept", got.endswith("tree now the end" if WWW else "tree now sitting on a pot the end"), got)

    print("A word opened on the Vocab list")
    await page.vocab()
    await page.js("const it = [...document.querySelectorAll('.vocab-item')].find((x) => x.textContent.includes('duck')); it.querySelector('.vi-chev').click(); await new Promise((r) => setTimeout(r, 500)); return 1;")
    await page.js("const { api } = await import('/js/app.js'); return 1;")
    check("two microphones", await page.js(STATE) == "idle idle", await page.js(STATE))
    await page.tap('[data-note="notes"] .nm-mic')
    check("a tap opens the box without the cursor", await page.js("return !!document.querySelector('[data-note=\"notes\"] .rv-editbox') && document.activeElement !== document.querySelector('.rv-editbox') && __sr.on();"))
    await page.say("say it softly")
    await page.shot(f"{TAG}-check-wordeditor") if ARGS.get("--shots") else None
    await page.tap('[data-note="notes"] .nm-mic')
    await asyncio.sleep(0.6)
    shown = await page.js("return document.querySelector('[data-f=\"notes\"]').textContent;")
    check("stopped: put away and saved", shown.endswith("بطة! say it softly") and (await page.saved("بطة", "notes")) == shown and not await page.js("return !!document.querySelector('.rv-editbox');"), shown)
    await page.tap('[data-f="memo"]')
    await page.js("const b = document.querySelector('.rv-editbox'); b.setSelectionRange(6, 6); return 1;")
    await page.tap('[data-note="memo"] .nm-mic')
    await page.say("quietly")
    check("while typing: at the cursor, the box still open", (await page.val(".rv-editbox")).startswith("a duck quietly a pot") and await page.js("return document.activeElement === document.querySelector('.rv-editbox');"), await page.val(".rv-editbox"))
    await page.js("__sr.now.tail = 'quietly sitting'; __sr.now.slow = 500; return 1;")
    await page.js("const it = [...document.querySelectorAll('.vocab-item.open .vi-chev')][0]; it.click(); await new Promise((r) => setTimeout(r, 1200)); return 1;")
    got = await page.saved("بطة", "memo")
    check("the word closed while listening: every word kept", got.startswith("a duck quietly sitting a pot"), got)
    await page.js("const it = [...document.querySelectorAll('.vocab-item')].find((x) => x.textContent.includes('duck')); it.querySelector('.vi-chev').click(); await new Promise((r) => setTimeout(r, 500)); return 1;")
    before = await page.saved("بطة", "memo")
    await page.tap('[data-f="memo"]')
    await page.tap('[data-note="memo"] .nm-mic')
    await page.say("not this")
    await page.key("Escape", 27)
    await asyncio.sleep(0.6)
    check("Esc in the box: as it was, as for typing", await page.saved("بطة", "memo") == before, await page.saved("بطة", "memo"))

    print("Add words")
    await page.js("const m = await import('/js/components/wordbuilder.js'); m.openWordBuilder({}); await new Promise((r) => setTimeout(r, 700)); return 1;")
    await page.js("const w = document.querySelector('.cb-word'); w.value = 'جبل'; w.dispatchEvent(new Event('input')); const q = document.querySelector('.cb-meaning'); q.value = 'mountain'; q.dispatchEvent(new Event('input')); return 1;")
    check("two microphones", await page.js("return document.querySelectorAll('.cb-body .nm-mic').length;") == 2)
    await page.tap('.cb-field[data-f="notes"] .nm-mic')
    long = "a mountain is what this is and this is a long note about it that goes on for more than one line"
    await page.say(long)
    check("Notes grow with the words", await page.val(".cb-notes") == long and await page.js("return document.querySelector('.cb-notes').offsetHeight;") > 60, await page.js("return document.querySelector('.cb-notes').offsetHeight;"))
    await page.tap('.cb-field[data-f="memo"] .nm-mic')
    await page.js("__sr.now.tail = 'a camel on a jet'; __sr.now.slow = 900; __sr.now.say('a camel'); for (const b of document.querySelectorAll('.cb-opt [data-v=\"none\"]')) b.click(); return 1;")
    await page.js("document.querySelector('.cb-add').click(); await new Promise((r) => setTimeout(r, 6000)); return 1;")
    check("Add while listening: the last words are on the card", await page.saved("جبل", "memo") == "a camel on a jet" and await page.saved("جبل", "notes") == long, [await page.saved("جبل", "memo"), await page.saved("جبل", "notes")])

    print("A browser that can't hear, and no key")
    await page.way("none")
    await page.vocab(more="")
    # (the desktop page's own transcription is behind this test page: taken away, as in Firefox's web app)
    n = await page.js("""Object.defineProperty(window, 'MediaRecorder', { value: undefined, configurable: true }); const m = await import('/js/components/notesmic.js');
        const d = document.createElement('div'), b = document.createElement('textarea'); d.append(b); document.body.append(d); const got = m.notesMic(b, { study: () => 'ar' }); const out = got === null && b.parentElement === d; d.remove(); return out;""")
    check("no button at all", n is True, n)
    errs = await page.js("return JSON.stringify(window.__errs);")
    check("no errors on the page", errs == "[]", errs)


async def part_desktop(page):
    print("The computer's app: a recording, then the text")
    await page.way("record")
    await page.cards() if PART == "desktop" else None
    await page.vocab()
    await page.js("localStorage.removeItem('liveWordsMissing'); localStorage.setItem('notesMicLang', 'own'); return 1;")
    await page.cards()
    await page.vocab()
    await page.review("بطة")
    await page.tap(M)
    await asyncio.sleep(1.4)
    check("listening", await page.js(STATE) == "idle rec", await page.js(STATE))
    await page.tap(M)
    await asyncio.sleep(0.15)
    check("then it says it is writing", await page.js(LINE) == "Writing it down…" and await page.js(STATE) == "idle wait", [await page.js(LINE), await page.js(STATE)])
    await asyncio.sleep(1.4)
    check("the text comes, and is saved", await page.val(".memo") == "a duck a pot sitting on a pot" and await page.saved("بطة", "memo") == "a duck a pot sitting on a pot", await page.val(".memo"))
    check("in the app's language", (await page.js("return __sr.sent;")).endswith("lang=en"), await page.js("return __sr.sent;"))
    # answered while it is being written down
    await page.js("__sr.slowWriting = 2500; __sr.written = 'by the lake'; return 1;")
    await page.tap(M)
    await asyncio.sleep(1.2)
    await page.js(NEXT)
    await asyncio.sleep(2.5)
    check("answered while listening: the text reaches its own card", await page.saved("بطة", "memo") == "a duck a pot sitting on a pot by the lake", await page.saved("بطة", "memo"))
    await page.js("const b = document.querySelector('.rv-show'); if (b) b.click(); await new Promise((r) => setTimeout(r, 900)); return 1;")
    check("not the next one", await page.val(".memo") == "", await page.val(".memo"))
    await page.js("__sr.slowWriting = 300; __sr.noModel = true; return 1;")
    await page.tap(M)
    await asyncio.sleep(1.2)
    await page.tap(M)
    await asyncio.sleep(1)
    check("no model on the computer: said, the text as it was", "model" in (await page.js(LINE)).lower() and await page.val(".memo") == "", await page.js(LINE))
    errs = await page.js("return JSON.stringify(window.__errs);")
    check("no errors on the page", errs == "[]", errs)


async def part_pictures(page):
    print("Pictures")
    await page.way("live")
    await page.js("localStorage.removeItem('liveWordsMissing'); localStorage.removeItem('liveWordsTold'); localStorage.setItem('notesMicLang', 'own'); return 1;")
    await page.cards()
    await page.vocab()
    await page.review(CARDS[0][0])
    down = "const f = document.querySelector('.rv-scroll'); f.scrollTop = f.scrollHeight; f.scrollTop -= 90; await new Promise((r) => setTimeout(r, 400)); return 1;"
    await page.js(down)
    await page.shot(f"{TAG}-1-idle")
    await page.tap(M)
    await page.say(SAID[0])
    await asyncio.sleep(0.3)
    await page.js(down)
    await page.shot(f"{TAG}-2-first-time")
    await page.say(SAID[1])
    await page.tap(M)
    await asyncio.sleep(0.4)
    await page.tap(M)
    await page.say(SAID[2])
    await asyncio.sleep(0.3)
    await page.js(down)
    await page.shot(f"{TAG}-3-listening")
    await page.tap(M)
    await asyncio.sleep(1.6)
    await page.js(down)
    await page.shot(f"{TAG}-4-after")
    fits = await page.js("""const c = document.querySelector('.rv-card').getBoundingClientRect(); const out = []; for (const e of document.querySelectorAll('.nm-box, .nm-mic')) { const r = e.getBoundingClientRect(); if (r.left < c.left || r.right > c.right) out.push(e.className); } return out.join(' ');""")
    check("nothing past the card's sides", fits == "", fits)
    if ARGS.get("--others"):
        await page.js("document.querySelector('.rv-x').click(); await new Promise((r) => setTimeout(r, 900)); return 1;")
        await page.js("const it = [...document.querySelectorAll('.vocab-item')].find((x) => x.textContent.includes('duck') || x.textContent.includes('pato')); it.querySelector('.vi-chev').click();"
                      "for (let i = 0; i < 40; i++) { document.querySelectorAll('.lex-offer button:last-of-type').forEach((b) => b.click()); await new Promise((r) => setTimeout(r, 100)); } return 1;")
        await page.js("document.querySelector('.vocab-item.open').scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 300)); return 1;")
        await page.shot(f"{TAG}-5-word-opened")
        await page.tap('[data-note="memo"] .nm-mic')
        await page.say(SAID[3])
        await page.shot(f"{TAG}-6-word-listening")
        await page.tap('[data-note="memo"] .nm-mic')
        await page.js("const m = await import('/js/components/wordbuilder.js'); m.openWordBuilder({}); await new Promise((r) => setTimeout(r, 900)); return 1;")
        await page.tap('.cb-field[data-f="notes"] .nm-mic')
        await page.say(SAID[4])
        await page.shot(f"{TAG}-7-add-words")


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    own = Path(tempfile.mkdtemp(prefix="tamkeen-notesmic-"))
    os.environ["APS_DATA_DIR"], os.environ["APS_DESKTOP"] = str(own / "data"), "0"
    (own / "data").mkdir()
    os.chdir(REPO)
    sys.path.insert(0, str(REPO))
    port, debug = free_port(), free_port()
    if WWW:
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def __init__(self, *a):
                super().__init__(*a, directory=str(REPO / WWW))

            def log_message(self, *a):
                pass
        server = http.server.ThreadingHTTPServer(("127.0.0.1", port), Quiet)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        server.stop = server.shutdown
    else:
        from app.desktop import Server
        server = Server(port)
        server.start()
    proc = subprocess.Popen([EDGE, "--headless=new", f"--remote-debugging-port={debug}", f"--user-data-dir={own / 'browser'}", f"--window-size={W},{H}", "--hide-scrollbars", "--mute-audio",
                             "--no-first-run", "--disable-extensions", "--autoplay-policy=no-user-gesture-required", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "about:blank"])
    page = None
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
            await page.send("Emulation.setDeviceMetricsOverride", width=W, height=H, deviceScaleFactor=2, mobile=W < 700)
            await page.send("Emulation.setFocusEmulationEnabled", enabled=True)
            await page.send("Page.navigate", url=f"http://localhost:{port}/#/vocab")
            await asyncio.sleep(3)
            drive = await page.js("const { api } = await import('/js/app.js'); const s = await api('/settings'); return String(s.google_email || '');")
            if drive:
                raise SystemExit("STOPPED: this data folder is signed in to Google Drive")
            await page.js("""localStorage.setItem('tamkeenSetupLater', '1'); localStorage.setItem('reviewAutoplay', 'false'); localStorage.setItem('reviewReadingChecks', JSON.stringify('off'));
                localStorage.setItem('tamkeenToursSeen', JSON.stringify({ vocab: 1, review: 1, home: 1, library: 1, game: 1 })); return 1;""")
            await page.js(f"const {{ saveSettings }} = await import('/js/app.js'); await saveSettings({{ welcome_seen: true, study_language: '{STUDY}', ui_language: '{LANG}', theme: '{ARGS.get("--theme", "dark")}' }}); return 1;")
            await asyncio.sleep(1.5)
            for part in ("check", "desktop", "pictures") if PART == "all" else (PART,):
                try:
                    await globals()[f"part_{part}"](page)
                except Exception as e:
                    check(f"{part} ran to its end", False, f"{type(e).__name__}: {e}")
                    await page.shot(f"{TAG}-stuck-{part}")
            try:
                await asyncio.wait_for(page.send("Browser.close"), 5)
            except Exception:
                pass
            pump.cancel()
    finally:
        proc.terminate()
        server.stop()
        time.sleep(1)
        shutil.rmtree(own, ignore_errors=True)
    print(f"{len(FAILED)} failed" if FAILED else "All fine")
    sys.stdout.flush()
    os._exit(1 if FAILED else 0)


asyncio.run(main())
