// Walks every door in the real app as an ordinary user, made-up data: node tools/design/content-tab/flow.mjs   (after build-www.mjs)
// Each line is "ok" or "BAD"; any BAD ends with exit code 1.
import { sleep } from "./browser.mjs";
import { MORE, openApp } from "./ready.mjs";
import { SEED } from "./seed.mjs";
const b = await openApp();
const NOW = `document.querySelectorAll(".tour, .whatsnew").forEach((x) => x.remove()); const vis = (e) => !!e && e.offsetParent !== null; const txt = (s) => [...document.querySelectorAll(s)].filter(vis).map((x) => x.textContent.trim());
  return { at: location.hash, h1: txt("#door-band h1")[0] || "", chip: txt(".door-chips .on")[0] || "", doors: txt("#lib-home .door-name"), rows: txt(".yt-card .title"), states: txt(".dr-state").length, heads: txt("#lib-head h1"),
    acts: txt(".is-act"), title: txt(".modal-title, .modal-box h2")[0] || "", ways: txt(".add-way strong"), add: vis(document.querySelector("#add-fab")), tools: vis(document.querySelector("#door-tools")), text: document.body.innerText };`;
const now = () => b.js(NOW);
let bad = 0;
const check = (what, ok, x) => { console.log(ok ? "ok  " : "BAD ", what, ok ? "" : JSON.stringify(x, (k, v) => (k === "text" ? undefined : v)).slice(0, 600)); if (!ok) { bad++; process.exitCode = 1; } };
const run = async (code, ms = 700) => { const v = await b.js(code); await sleep(ms); return v; };
const go = async (hash, ms = 1200) => { await b.js(`document.querySelectorAll(".modal-back").forEach((x) => x.remove()); location.hash = "#/about"; return 1;`); await sleep(250); await b.js(`location.hash = ${JSON.stringify(hash)}; return 1;`); await sleep(ms); return now(); };
const click = (sel, ms) => run(`const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetParent !== null); if (!e) throw new Error("not there: ${sel.replace(/["`$\\]/g, "")}"); e.click(); return 1;`, ms);
const named = (sel, text, ms) => run(`const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetParent !== null && x.textContent.trim().startsWith(${JSON.stringify(text)})); if (!e) throw new Error("no ${text}"); e.click(); return 1;`, ms);
const row = (title, sel, ms) => run(`const r = [...document.querySelectorAll(".yt-card")].find((x) => x.querySelector(".title").textContent.includes(${JSON.stringify(title)})); if (!r) throw new Error("no row ${title}"); r.querySelector(${JSON.stringify(sel)}).click(); return 1;`, ms);
const openTools = () => run(`const b = document.querySelector("#door-tools"); if (b.getAttribute("aria-expanded") !== "true") b.click(); return 1;`, 300);
const state = (title) => b.js(`const r = [...document.querySelectorAll(".yt-card")].find((x) => x.querySelector(".title").textContent.includes(${JSON.stringify(title)})); return r ? r.querySelector(".dr-state").dataset.state + ": " + r.querySelector(".dr-state").innerText.replace(/\\s+/g, " ") : "no row";`);
const key = async (k, code) => { for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, ...(k === "Enter" && type === "keyDown" ? { text: "\r" } : {}) }); await sleep(900); };
const settings = (o) => b.js(`const s = await import("/js/store.js"); await s.saveSettingsPatch(${JSON.stringify(o)}); await new Promise((r) => setTimeout(r, 1000)); return 1;`);
const reload = async () => { await b.send("Page.reload", { ignoreCache: true }); await sleep(3500); };
const part = async (name, fn) => { try { await fn(); } catch (e) { check(`${name}: ${e.message.split("\n")[0]}`, false, {}); } };
try {
  await b.size(390, 844); await b.go("#/welcome"); await sleep(3000);
  await settings({ native_language: "en", ui_language: "en", study_language: "es", welcome_seen: 1 });
  await b.js(SEED); await b.go("#/library"); await sleep(600); await reload(); await b.js(MORE);
  let x;
  await part("doors", async () => {
    x = await go("#/library"); check("Content opens on the doors", x.doors.join() === "Learn,Watch,Listen,Read,Speak,My files,Favourites" && !x.h1, x);
    await b.js(`document.querySelector('[data-door="watch"]').focus(); return 1;`); await key("Enter", 13); await sleep(500);
    x = await now(); check("Enter on a door opens it, on All, every row with its state", x.h1 === "Watch" && x.chip === "All" && x.rows.length === 7 && x.states === 7, x);
    await named(".door-chips a", "YouTube", 1200); x = await now(); check("a chip narrows it", x.chip === "YouTube" && x.rows.length === 4, x);
    await run(`history.back(); return 1;`, 1200); x = await now(); check("back: All again", x.chip === "All", x);
    await run(`history.back(); return 1;`, 1200); x = await now(); check("back: the doors", x.doors.length === 7, x);
  });
  await part("old links", async () => {
    for (const [k, h, c] of [["podcasts", "Listen", "Podcasts"], ["audiobooks", "Listen", "Audiobooks"], ["audio", "Listen", "My audio"], ["videos", "Watch", "My videos"], ["youtube", "Watch", "YouTube"], ["reels", "Watch", "Reels"], ["books", "Read", "Books"], ["pages", "Read", "My webpages"], ["courses", "Learn", "Words"], ["grammar", "Learn", "Grammar"], ["conversation", "Speak", ""], ["lessons", "My files", ""], ["favourites", "Favourites", ""]]) {
      x = await go(`#/library?show=${k}`); check(`?show=${k}`, x.h1 === h && x.chip === c, x);
    }
    for (const f of ["f1", "fk", "fy", "fr", "fp", "fb", "fv", "fa"]) { x = await go(`#/feed/${f}`); check(`#/feed/${f}: rows, each with its state`, x.h1 && x.rows.length > 0 && x.rows.length === x.states, x); }
    x = await go("#/feed/f1"); check("a podcast's page has its name, auto-transcribe and Remove", x.heads.join() === "Café con historia" && x.text.includes("Auto-transcribe") && x.text.includes("Remove podcast"), x);
    x = await go("#/feed/fk"); check("a book's chapters keep the book's order, and the tools", x.rows[0] === "Capítulo 1" && x.rows[3] === "Capítulo 4" && x.tools, x);
    x = await go("#/library?tab=grammar"); check("?tab=grammar", x.chip === "Grammar", x);
    x = await go("#/library?show=courses&tab=grammar"); check("?show=courses&tab=grammar", x.chip === "Grammar", x);
    x = await go("#/library?show=courses&unit=next", 2500); check("?show=courses&unit=next opens the next words", x.chip === "Words" && !!(await b.js(`return !!document.querySelector(".course .cu-head");`)), x);
    for (const k of ["movies", "netflix", "nonsense", "dli", "classroom"]) { x = await go(`#/library?show=${k}`); check(`?show=${k} (not for this user): the doors, no Movies/TV`, x.doors.length === 7 && !/Movies|Netflix/.test(x.text), x); }
  });
  await part("filter, sort, search, several", async () => {
    await go("#/library?show=listen"); await click("#door-tools");
    await run(`const i = document.querySelector("#title-filter"); i.value = "tranv"; i.dispatchEvent(new Event("input")); return 1;`, 1000);
    x = await now(); check("find by title, in All", x.rows.join() === "Mi abuela y el tranvía", x);
    await run(`const i = document.querySelector("#title-filter"); i.value = ""; i.dispatchEvent(new Event("input")); return 1;`, 1000);
    await click("#lib-filter"); await run(`document.querySelector('input[name="sort"][value="longest"]').click(); return 1;`); await click(".lf-ok");
    x = await now(); check("sort by longest", x.rows[0] !== "El café que cambió una ciudad" && x.rows.length === 11, x);
    await click("#lib-filter"); await click(".lf-reset"); await click(".lf-ok");
    await named(".lib-chips button", "Transcribed", 1300); x = await now(); check("only transcribed (in the address)", x.at.includes("show=listen&status=done") && x.rows.length === 6, x);
    await run(`history.back(); return 1;`, 1300);
    await go("#/feed/fk"); await openTools(); await click("#select-all"); x = await now(); check("select all in a book", x.text.includes("Transcribe selected (4)") && x.text.includes("Delete selected (4)"), x);
    await go("#/library?show=reels"); await openTools(); await click("#select-all"); x = await now(); check("tick reels to watch just those", /Watch this reel/.test(x.text), x);
  });
  await part("states", async () => {
    await b.js(MORE); await go("#/library?show=podcasts");
    check("ready", (await state("El café que")) === "ready: Ready", await state("El café que"));
    check("at work, with its share", /^active: Transcribing 42%/.test(await state("Un puente")), await state("Un puente"));
    check("failed, with why", /^failed: Failed Groq/.test(await state("Las noticias")), await state("Las noticias"));
    check("waiting for the computer: Write it here", /^queued: Waiting for your computer Write it here/.test(await state("La panadería")), await state("La panadería"));
    await row("Las noticias", ".ds-why"); x = await now(); check("the whole reason in a box", x.text.includes("Check it in Settings, then try again."), x);
    await go("#/library?show=podcasts"); await row("La panadería", ".yt-more"); x = await now(); check("no Test before there are words; Cancel in the menu", !x.acts.includes("Test yourself on this") && x.acts.includes("Cancel"), x);
    await named(".is-act", "Cancel", 1200); check("cancelled: Transcribe again", /^new: Transcribe/.test(await state("La panadería")), await state("La panadería"));
    await go("#/library?show=podcasts"); await row("La panadería", ".ds-act", 1200); x = await now(); check("Transcribe does something (asks how, or queues)", !/^new/.test(await state("La panadería")) || !!x.title || (await b.js(`return document.querySelectorAll(".modal-back").length;`)) > 0, x);
  });
  await part("an item's menu", async () => {
    await go("#/library?show=watch"); await row("Un día en Valparaíso", ".yt-more"); x = await now();
    check("menu: finished, favourite, share, test, delete", ["Mark as watched", "Add to favourites", "Share", "Test yourself on this", "Delete"].every((k) => x.acts.includes(k)), x);
    await named(".is-act", "Add to favourites", 900); x = await go("#/library?show=favourites"); check("it is in Favourites", x.rows.join() === "Un día en Valparaíso", x);
    await row("Un día en Valparaíso", ".yt-more"); await named(".is-act", "Remove from favourites", 1200).catch(() => named(".is-act", "Take out of favourites", 1200)); x = await now(); check("and out again", x.rows.length === 0, x);
    await go("#/library?show=watch"); await row("De compras", ".yt-more"); await named(".is-act", "Mark as watched", 1200); check("marked: under Watched", (await b.js(`return [...document.querySelectorAll(".lib-done-head")].at(-1).textContent;`)) === "Watched", {});
    await row("De compras", ".yt-more"); await key("Escape", 27); x = await now(); check("Escape closes the menu and stays", !x.acts.length && x.h1 === "Watch", x);
    await row("De compras", ".yt-more"); await named(".is-act", "Test yourself on this", 900); check("Test opens", (await b.js(`return !!document.querySelector(".ct-back");`)), {});
    await go("#/library?show=read"); await row("El tren", ".yt-more"); await named(".is-act", "Delete", 700); await named(".modal-back button", "Delete", 1500); x = await now(); check("delete, after asking", !x.rows.some((r) => r.includes("El tren")), x);
  });
  await part("my files and folders", async () => {
    x = await go("#/library?show=lessons"); check("files, Paste text, New folder", x.rows.length === 3 && x.text.includes("New folder") && x.text.includes("Paste text"), x);
    await b.js(`const m = await import("/js/components/myfiles.js"); const f = await import("/js/filefolders.js"); const s = await import("/js/store.js"); const t = Date.now(); await s.saveSettingsPatch({ file_folders: { folders: { fo1abcde: { id: "fo1abcde", name: "Martes", lang: "es", made: t, updated: t } }, places: {}, order: {} } }); return 1;`);
    x = await go("#/library?show=lessons"); check("a folder shows", x.text.includes("Martes"), x);
    await row("Mi clase", ".yt-more"); await named(".is-act", "Move to a folder", 900); await named(".modal-back button, .modal-back label, .modal-back a", "Martes", 900); await run(`const ok = [...document.querySelectorAll(".modal-back button.primary")].at(-1); if (ok) ok.click(); return 1;`, 1200);
    x = await go("#/library?show=lessons&folder=fo1abcde"); check("moved: in the folder, whose name shows", x.rows.join() === "Mi clase del martes" && x.heads.join() === "Martes", x);
  });
  await part("adding", async () => {
    for (const [k, ways] of [["watch", "YouTube,Reels,Video file"], ["listen", "Podcast,Audiobook,Audio file"], ["read", "Web page,Book"]]) { await go(`#/library?show=${k}`); await click("#add-fab", 800); x = await now(); check(`${k}: ${ways}`, x.ways.join() === ways, x); }
    await go("#/library?show=watch"); await click("#add-fab", 800); check("the link box in Watch", await b.js(`return !!document.querySelector(".modal-back .yt-link input");`), {});
    x = await go("#/library?show=youtube"); check("and on YouTube, with Recently watched", (await b.js(`return document.querySelector("#yt-link").offsetParent !== null;`)) && x.text.includes("Recently watched"), x);
    for (const [k, at] of [["podcasts", "#/discover"], ["books", "#/books"], ["pages", "#/sites"], ["reels", "#/reels"]]) { await go(`#/library?show=${k}`); await click("#add-fab", 1000); x = await now(); check(`${k}: + goes to ${at}`, x.at === at, x); }
    x = await go("#/library?show=audio"); check("My audio: record with Listen", await b.js(`return !!document.querySelector(".lr-listen");`), x);
  });
  await part("the top bar", async () => {
    await go("#/library"); await click(".top-more"); x = await now(); check("⋯ has help and sync", x.acts.length >= 2, x);
    await click(".is-act", 900); check("help starts the guide, about this screen", (await b.js(`return document.querySelector(".tour")?.innerText || "";`)).includes("Carry on"), await b.js(`return document.querySelector(".tour")?.innerText || "";`));
    await go("#/settings"); check("elsewhere the top bar is as before", await b.js(`return document.querySelector(".top-more").offsetParent === null && document.querySelector(".top-help").offsetParent !== null;`), 0);
  });
  await part("a DLI student with a class", async () => {
    await b.js(`localStorage.setItem("tamkeenDliShare", JSON.stringify({ user: "u1", language: "es" })); localStorage.setItem("tamkeenDliService", "on"); return 1;`);
    await settings({ dli_student: "on", dli_language: "es", dli_key: `${"A".repeat(43)}=` }); await reload();
    x = await go("#/library"); check("the class door comes first, in sight", x.doors[0] === "From your class" && (await b.js(`return document.querySelector('[data-door="class"].door').getBoundingClientRect().bottom < innerHeight - 60;`)), x);
    await click('[data-door="class"].door', 1300); x = await now(); check("one tap: the classroom, with DLI beside it", x.h1 === "From your class" && x.chip === "Classroom", x);
    await named(".door-chips a", "DLI", 1500); x = await now(); check("DLI", x.chip === "DLI", x);
    x = await go("#/library?show=dli"); check("?show=dli", x.chip === "DLI", x); x = await go("#/library?show=courses&tab=dli"); check("the older DLI link", x.chip === "DLI", x);
    x = await go("#/library?show=conversation", 1500); check("Speak", x.h1 === "Speak", x);
  });
} catch (e) { console.error(e); process.exitCode = 1; } finally { console.log(bad ? `${bad} BAD` : "all ok", "page errors:", b.logs.slice(0, 5)); await b.close(); }
