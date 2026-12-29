// Builds the Content tab mock-ups (A.html, B.html, C.html) and the board of today's tab (today.html), each a page that
// stands on its own. node tools/design/content-tab/build.mjs [FOLDER with today's pictures, from today.mjs]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { icon } from "../../../web/js/icons.js";
import { art } from "./art.mjs";

const here = import.meta.dirname, web = join(here, "../../../web");
const b64 = (f) => readFileSync(f).toString("base64");
const font = (name, file) => `@font-face{font-family:"${name}";font-weight:100 900;src:url(data:font/woff2;base64,${b64(join(web, "fonts", file))}) format("woff2")}`;
const css = font("Commissioner", "Commissioner-latin.woff2") + font("Literata", "Literata-latin.woff2") + readFileSync(join(here, "style.css"), "utf8");
const logo = `data:image/png;base64,${b64(join(web, "icons", "icon-64.png"))}`;
const i = (n, s = 24) => icon(n, s);
const pic = (k, cls, st = "") => `<img class="${cls}" src="${art(k)}" alt="" style="${st}">`;
const bar = (p) => `<div class="bar"><i style="width:${p}%"></i></div>`;

const topBar = (heart) => `<div class="top"><img src="${logo}" alt=""><span class="lang">Español ▾</span><span class="sp"></span>${heart ? `<span class="ib">${i("heart")}</span>` : ""}<span class="ib">${i("search")}</span><span class="ib">${i("more")}</span></div>`;
const tabs = `<div class="tabs">${[["game", "Games"], ["library", "Content"], ["vocab", "Vocab"], ["friends", "Friends"], ["settings", "Settings"]]
  .map(([k, l]) => `<span class="${l === "Content" ? "on" : ""}">${i(k)}${l}</span>`).join("")}</div>`;
const screen = (cls, body, { band = "", foot = "", heart = false } = {}) => `<div class="${cls}">${topBar(heart)}${band}<div class="main">${body}</div>${foot}${tabs}</div>`;
const phone = (body, o) => screen("phone", body, o);
const back = (title, right = "") => `<div class="head"><span class="ib" style="margin-inline-start:-12px">${i("chevronLeft")}</span><h1 class="h26">${title}</h1><span class="sp"></span>${right}</div>`;
const foot = (btn) => `<div style="flex:none;padding:12px 16px;border-top:1px solid var(--line)">${btn}</div>`;
const item = (img, title, sub, { end = "", first = false, p = 0 } = {}) => `<div class="row${first ? " first" : ""}">${img}<div class="x"><div class="t">${title}</div><div class="sub">${sub}</div>${p ? `<div style="margin-top:4px">${bar(p)}</div>` : ""}</div>${end}</div>`;
const place = (ic, name, note = "", first = false) => `<div class="row${first ? " first" : ""}" style="padding:8px 0;min-height:44px">${i(ic)}<b class="x">${name}</b><span class="sub">${note}</span>${i("chevron", 20)}</div>`;
const board = (letter, name, lead, shots, desk, pick) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Content tab ${letter}</title><style>${css}</style></head><body><div class="board">
  <div class="ask"><div class="letter">${letter}</div><div><div class="q">Which layout for the new Content tab?</div><h1>${name}</h1>${pick ? `<span class="pick">My pick</span>` : ""}</div></div>
  <p class="lead">${lead}</p>
  <div class="pair">${shots.map(([c, s]) => `<div><div class="cap">${c}</div>${s}</div>`).join("")}</div>
  <div class="wide"><div class="cap">${desk[0]}</div><div class="fit">${desk[1]}</div></div></div></body></html>`;
const save = (name, html) => writeFileSync(join(here, `${name}.html`), html.replace(/[ \t]+$/gm, "") + "\n");

// ---------- A: today's steps ----------
const step = (cls, n, body) => `<div class="st ${cls}"><div class="nd">${cls === "done" ? i("check", 20) : n}</div><div>${body}</div></div>`;
const small = (title, sub, img) => `<div class="in"><div class="x"><div class="t">${title}</div><div class="sub">${sub}</div></div>${img}</div>`;
const nowVideo = `${pic("vid-arepas", "", "width:100%;aspect-ratio:16/9;border-radius:10px")}<h2 class="h20" style="margin:12px 0 4px">Cómo hacer arepas en casa</h2>
  <div class="sub" style="margin-bottom:8px">Video · 5 min left · you know 86% of the words</div>${bar(42)}<div class="btn go" style="margin-top:12px">${i("play", 20)}Continue</div>`;
const steps = step("done", 1, small("50 new words", "Done", "")) + step("now", 2, nowVideo)
  + step("", 3, small("Lección 4: En el médico", "From your class · 10 min", pic("file-medico", "th", "width:80px;height:45px"))) + step("last", 4, small("Order at a café", "Talk with an AI · 5 min", `<span class="ib">${i("speak")}</span>`));
const all = `<div class="lab" style="margin-top:0">Practise</div>${place("words", "Words", "150 of 3,000", true)}${place("grammar", "Grammar", "Lesson 6")}${place("speak", "Conversation")}
  <div class="lab">Watch and listen</div>${place("video", "Videos", "4", true)}${place("reel", "Reels", "1")}${place("podcast", "Podcasts", "3 shows")}${place("audiobook", "Audiobooks")}
  <div class="lab">Read</div>${place("book", "Books", "1", true)}${place("page", "Web pages", "1")}
  <div class="lab">Yours</div>${place("folder", "My files and class lessons", "2", true)}${place("heart", "Favourites", "3")}`;
save("A", board("A", "Today's steps", "Tamkeen lines up four short things a day. You only ever press the big button. Everything else is one tap away.", [
  ["1. Opening the tab", phone(`<div class="head" style="margin-bottom:16px"><h1 class="h34">Today</h1><span class="sp"></span><span class="sub">1 of 4 done</span></div>${steps}<div class="btn out">See everything</div>`)],
  ["2. After “See everything”", phone(`${back("Everything", `<span class="btn txt" style="padding:0">${i("plus", 20)}Add</span>`)}<div style="margin-top:4px">${all}</div>`)],
  ["3. One section open: Podcasts", phone(`${back("Podcasts", `<span class="ib">${i("filter")}</span>`)}
    <div style="display:flex;gap:16px;align-items:center;margin:12px 0 16px">${pic("pod-cafe", "", "width:120px;height:120px;border-radius:10px;flex:none")}<div><h2 class="h20">El café que cambió una ciudad</h2><div class="sub" style="margin-top:4px">11 min left · you know 78%</div></div></div>
    <div class="btn go">${i("play", 20)}Continue</div><h2 class="h20" style="margin:24px 0 4px">Your shows</h2>
    ${item(pic("pod-cafe", "sq"), "Café con historia", "3 episodes", { first: true, end: i("chevron", 20) })}${item(pic("pod-barrio", "sq"), "Voces del barrio", "2 episodes", { end: i("chevron", 20) })}${item(pic("pod-calma", "sq"), "Noticias en calma", "1 new episode", { end: i("chevron", 20) })}`,
    { foot: foot(`<div class="btn out">${i("plus", 20)}Find a podcast</div>`) })],
  ["4. A brand-new user", phone(`<h1 class="h34" style="margin-bottom:4px">Your first day</h1><p class="sub" style="font-size:16px;margin-bottom:24px">Three small steps. Start with the first.</p>
    ${step("now", 1, `<div style="background:var(--surface);border-radius:10px;padding:24px 16px;text-align:center"><div class="word">hola</div><div class="sub" style="font-size:16px">hello</div></div><h2 class="h20" style="margin:12px 0 4px">Your first 50 words</h2><div class="sub">About 10 minutes</div><div class="btn go" style="margin-top:12px">Start</div>`)}
    ${step("", 2, small("Watch a short video", "3 min, made for beginners", `<span class="ib">${i("video")}</span>`))}${step("last", 3, small("Say hello out loud", "2 min with an AI", `<span class="ib">${i("speak")}</span>`))}
    <div class="btn txt">I already have something to study</div>`)],
], ["5. On a computer", screen("desk", `<div style="display:grid;grid-template-columns:600px 360px;gap:96px;justify-content:center;padding-top:8px"><div><div class="head" style="margin-bottom:16px"><h1 class="h34">Today</h1><span class="sp"></span><span class="sub">1 of 4 done</span></div>
  ${steps.replace(nowVideo, `<div style="display:flex;gap:24px">${pic("vid-arepas", "", "width:288px;height:162px;border-radius:10px;flex:none")}<div style="flex:1"><h2 class="h20" style="margin-bottom:8px">Cómo hacer arepas en casa</h2><div class="sub" style="margin-bottom:12px">Video · 5 min left · you know 86%</div>${bar(42)}<div class="btn go" style="margin-top:16px">${i("play", 20)}Continue</div></div></div>`)}</div>
  <div><div class="head"><h2 class="h20">Everything</h2><span class="sp"></span><span class="btn txt" style="padding:0">${i("plus", 20)}Add</span></div>${all.replace(/padding:8px 0;min-height:44px/g, "padding:4px 0;min-height:40px")}</div></div>`)], false));

// ---------- B: five doors ----------
const door = (k, ic, name, note, extra = "", full = false) => `<div class="door${full ? " full" : ""}" style="background:var(--d-${k})">${i(ic)}<div><b>${name}</b><small>${note}</small>${extra}</div></div>`;
const learnDoor = (p, note) => `<div class="door full" style="background:var(--d-learn);height:104px"><div style="display:flex;gap:12px;align-items:center">${i("learn")}<div style="flex:1"><b>Learn</b><small>${note}</small></div>${i("chevron", 20)}</div>${bar(p)}</div>`;
const doors = (p, note) => `<div class="doors">${learnDoor(p, note)}${door("watch", "video", "Watch", "Videos and reels")}${door("listen", "podcast", "Listen", "Podcasts, audiobooks")}${door("read", "book", "Read", "Books, pages, files")}${door("speak", "speak", "Speak", "Talk with an AI")}</div>`;
const hero = `<div style="position:relative">${pic("vid-arepas", "", "width:100%;aspect-ratio:16/9;border-radius:10px")}</div>
  <div style="display:flex;gap:12px;align-items:center;margin-top:12px"><div style="flex:1;min-width:0"><h2 class="h20">Cómo hacer arepas en casa</h2><div class="sub" style="margin:4px 0 8px">5 min left</div>${bar(42)}</div><div class="btn go">${i("play", 20)}Continue</div></div>`;
const vids = item(pic("vid-valpo", "th"), "Un día en Valparaíso", "14 min · you know 91%", { first: true }) + item(pic("vid-mar", "th"), "¿Por qué el mar es salado?", "7 min · you know 84%") + item(pic("vid-mercado", "th"), "De compras en el mercado", "11 min · you know 79%");
const colour = (k, title, right = "") => `<div class="band" style="background:var(--d-${k})"><div class="head"><span class="ib">${i("chevronLeft")}</span><h1 class="h26">${title}</h1><span class="sp"></span>${right}</div></div>`;
save("B", board("B", "Five doors", "One big Continue on top. Under it, five doors: what do you want to do? Today's 11 sections live behind them.", [
  ["1. Opening the tab", phone(`${hero}<div style="height:24px"></div>${doors(5, "Words, grammar, class")}`, { heart: true })],
  ["2. One door open: Watch", phone(`<div class="chips"><span class="chip on">All</span><span class="chip">YouTube</span><span class="chip">Reels</span><span class="chip">My videos</span></div>
    <h2 class="h20" style="margin:24px 0 12px">Carry on</h2>${item(pic("vid-arepas", "th"), "Cómo hacer arepas en casa", "5 min left", { first: true, p: 42 })}
    <h2 class="h20" style="margin:24px 0 4px">Easiest for you first</h2>${vids}`, { heart: true, band: colour("watch", "Watch", `<span class="ib">${i("filter")}</span>`), foot: foot(`<div class="btn go">${i("plus", 20)}Find a video or paste a link</div>`) })],
  ["3. Another door: Learn (the class part shows for students only)", phone(`<div class="row first" style="align-items:flex-start;padding-top:0">${i("words")}<div class="x"><h2 class="h20">Words</h2><div class="sub" style="margin:4px 0 8px">150 of the 3,000 most common</div>${bar(5)}</div></div><div class="btn go" style="margin-bottom:16px">Next 50 words</div>
    <div class="row" style="align-items:flex-start;padding:16px 0">${i("grammar")}<div class="x"><h2 class="h20">Grammar</h2><div class="sub" style="margin-top:4px">Next: lesson 6, talking about yesterday</div></div>${i("chevron", 20)}</div>
    <div class="row" style="align-items:flex-start;padding:16px 0 8px">${i("folder")}<div class="x"><h2 class="h20">From your class</h2></div></div>
    ${item(pic("file-medico", "th"), "Lección 4: En el médico", "New from your teacher", { first: true, end: i("chevron", 20) })}${item(pic("vid-mercado", "th"), "Lección 3: En el mercado", "Done", { end: i("check", 20) })}`, { heart: true, band: colour("learn", "Learn") })],
  ["4. A brand-new user", phone(`<div style="background:var(--surface);border-radius:10px;padding:32px 16px 24px;text-align:center"><div class="word">hola</div><div class="sub" style="font-size:16px;margin-bottom:24px">hello</div><h2 class="h20" style="margin-bottom:12px">Start with your first 50 words</h2><div class="btn go">Start</div></div><div style="height:24px"></div>${doors(0, "Words and grammar")}`, { heart: true })],
], ["5. On a computer", screen("desk", `<div style="display:grid;grid-template-columns:600px 480px;gap:64px;justify-content:center;padding-top:16px"><div>${hero}<h2 class="h20" style="margin:32px 0 4px">Also started</h2>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">${item(pic("pod-cafe", "sq"), "El café que cambió una ciudad", "11 min left", { first: true })}${item(pic("book-quijote", "bk"), "Don Quijote de la Mancha", "Page 34", { first: true })}</div></div>
  <div>${doors(5, "Words, grammar, class").replace(/height:104px/, "height:120px").replace(/class="door"/g, 'class="door tall"')}</div></div>`, { heart: true })], true));

// ---------- C: one thing at a time ----------
const three = (on) => `<div style="flex:none;display:flex;border-bottom:1px solid var(--line)">${["Next", "Mine", "Find"].map((n) => `<span style="flex:1;text-align:center;font-weight:600;padding:12px 0;${n === on ? "color:var(--teal);box-shadow:inset 0 -3px var(--teal)" : "color:var(--ink-2)"}">${n}</span>`).join("")}</div>`;
const find = [["video", "A video", "YouTube, by topic or level"], ["podcast", "A podcast", "Popular shows in Spanish"], ["book", "A book or audiobook", "Free classics"], ["news", "Something to read", "News and web pages"], ["reel", "Reels", "From Instagram"], ["upload", "A file of your own", "Video, audio, PDF or Word"]];
const findRow = ([ic, a, b2], k) => `<div class="row${k ? "" : " first"}">${i(ic)}<div class="x"><div class="t">${a}</div><div class="sub">${b2}</div></div>${i("chevron", 20)}</div>`;
save("C", board("C", "One thing at a time", "The tab shows a single pick at your level. Press Watch, or ask for another. Your own things and finding new ones get a tab each.", [
  ["1. Opening the tab", phone(`${pic("vid-valpo", "", "width:calc(100% + 32px);height:336px;margin:-16px -16px 0;max-width:none")}<h1 class="h26" style="margin:20px 0 8px">Un día en Valparaíso</h1>
    <div>You know <b>91%</b> of its words</div><div class="sub" style="margin:4px 0 24px">Video · 14 min · good for your level</div><div class="btn go">${i("play", 20)}Watch</div><div class="btn out" style="margin-top:12px">${i("refresh", 20)}Show me something else</div>`, { band: three("Next") })],
  ["2. The “Mine” tab", phone(`<div class="chips" style="gap:4px"><span class="chip on">All</span><span class="chip">Watch</span><span class="chip">Listen</span><span class="chip">Read</span><span class="chip">Class</span><span class="chip" style="padding:4px 8px">${i("heart", 20)}</span></div>
    <h2 class="h20" style="margin:24px 0 4px">Started</h2>${item(pic("vid-arepas", "th"), "Cómo hacer arepas en casa", "5 min left", { first: true, p: 42 })}${item(pic("page-tren", "th"), "El tren que cruza los Andes", "Web page · 60% left", { p: 40 })}
    <h2 class="h20" style="margin:24px 0 4px">Not started</h2>${item(pic("file-medico", "th"), "Lección 4: En el médico", "From your class", { first: true })}${item(pic("vid-mar", "th"), "¿Por qué el mar es salado?", "Video · 7 min")}`, { band: three("Mine") })],
  ["3. The “Find” tab", phone(`<div class="field">${i("search")}Search, or paste a link</div>
    <h2 class="h20" style="margin:24px 0 0">Practise</h2><div class="row first">${i("words")}<b class="x">Words and grammar</b>${i("chevron", 20)}</div><div class="row">${i("speak")}<b class="x">Talk with an AI</b>${i("chevron", 20)}</div>
    <h2 class="h20" style="margin:16px 0 0">Add something new</h2>${find.map(findRow).join("")}`.replace(/class="row/g, 'style="padding:8px 0" class="row'), { band: three("Find") })],
  ["4. A brand-new user", phone(`<div style="height:336px;margin:-16px -16px 0;background:var(--surface);display:grid;place-content:center;text-align:center"><div class="word">hola</div><div class="sub" style="font-size:20px">hello</div></div><h1 class="h26" style="margin:20px 0 8px">Your first 50 words</h1>
    <div>Start here if Spanish is new to you</div><div class="sub" style="margin:4px 0 24px">Words · about 10 min</div><div class="btn go">Start</div><div class="btn out" style="margin-top:12px">I know some Spanish already</div>`, { band: three("Next") })],
], ["5. On a computer", screen("desk", `<div style="width:1040px;margin:16px auto 0"><div style="display:grid;grid-template-columns:640px 1fr;gap:48px;align-items:center">${pic("vid-valpo", "", "width:640px;height:360px;border-radius:10px")}<div><h1 class="h34" style="margin-bottom:12px">Un día en Valparaíso</h1><div>You know <b>91%</b> of its words</div><div class="sub" style="margin:4px 0 24px">Video · 14 min · good for your level</div><div class="btn go">${i("play", 20)}Watch</div><div class="btn out" style="margin-top:12px">${i("refresh", 20)}Show me something else</div></div></div>
  <h2 class="h20" style="margin:32px 0 8px">Started</h2><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:32px">${item(pic("vid-arepas", "th"), "Cómo hacer arepas en casa", "5 min left", { first: true })}${item(pic("pod-cafe", "sq"), "El café que cambió una ciudad", "11 min left", { first: true })}${item(pic("page-tren", "th"), "El tren que cruza los Andes", "60% left", { first: true })}</div></div>`, { band: three("Next") })], false));

// ---------- today's tab ----------
const shots = process.argv[2];
if (shots && existsSync(join(shots, "home.png"))) {
  const im = (f, w) => `<img src="data:image/png;base64,${b64(join(shots, `${f}.png`))}" alt="" style="width:${w}px;border-radius:16px">`;
  writeFileSync(join(shots, "today.html"), board("", "Today's Content tab", "Eleven bubbles, the same eleven again in the strip on top, and no clear place to start.",
    [["1. Opening the tab", im("home", 390)], ["2. One section open: Podcasts", im("podcasts", 390)], ["3. The + button", im("add", 390)], ["4. A brand-new user", im("new-home", 390)]], ["5. On a computer", im("desk-home", 816)], false)
    .replace(`<div class="letter"></div>`, "").replace("Which layout for the new Content tab?", "For comparison: how it looks now"));
}
