// Today's Content tab photographed with made-up test data: node tools/design/content-tab/today.mjs OUT_FOLDER
// It runs the built web app (docs/app) in a hidden browser with a fresh profile: no account, no real data.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { ART } from "./art.mjs";
import { openBrowser, sleep } from "./browser.mjs";

const out = resolve(process.argv[2] || ".");
mkdirSync(out, { recursive: true });
const extra = mkdtempSync(join(tmpdir(), "tk-content-art-"));
mkdirSync(join(extra, "test-art"));
for (const [k, v] of Object.entries(ART)) writeFileSync(join(extra, "test-art", `${k}.svg`), v);
const app = resolve(import.meta.dirname, "../../../docs/app");
const b = await openBrowser([app, extra]);
const tidy = () => b.js(`document.querySelectorAll(".lex-offer, .tour, .whatsnew").forEach((x) => x.remove());
  for (const x of document.querySelectorAll("button")) if (/^(Not now|Skip|Skip tour|Got it|Close)$/.test(x.textContent.trim())) x.click(); return document.body.innerText.slice(0, 200);`);
const open = async (hash, wait = 1800) => { await b.js(`location.hash = "#/about"; return 1;`); await sleep(300); await b.js(`location.hash = ${JSON.stringify(hash)}; return 1;`); await sleep(wait); await tidy(); await sleep(300); };
try {
  await b.size(390, 844);
  await b.go("#/welcome"); await sleep(3000);
  await b.js(`const s = await import("/js/store.js");
    await s.saveSettingsPatch({ native_language: "en", study_language: "es", welcome_seen: 1, theme: "light" });
    await new Promise((r) => setTimeout(r, 3000)); return 1;`);
  await b.go("#/library"); await sleep(300);
  await b.send("Page.reload", { ignoreCache: true }); await sleep(4000);
  console.log(JSON.stringify(await tidy())); await sleep(400);
  await open("#/library?show=home", 3500);
  await b.shot(join(out, "new-home.png"));
  await open("#/library?show=youtube"); await b.shot(join(out, "new-youtube.png"));
  const made = await b.js(`const s = await import("/js/store.js"); const t = Date.now() / 1000, A = (k) => location.origin + "/test-art/" + k + ".svg";
    const feed = (uid, url, title, image, description = "") => s.lib.feeds.push({ uid, url, title, description, image, link: null, auto_transcribe: 0, deleted: 0, created_at: t, updated_at: t, language: "es" });
    let n = 0;
    const ep = (uid, feed_uid, title, o = {}) => { n++; s.lib.episodes.push({ uid, feed_uid, guid: uid, title, description: "", audio_url: "https://example.test/" + uid, audio_type: "audio/mpeg",
      published: t - n * 86400, duration: 1500, image: null, transcribe_requested_at: null, remote_audio: 0, deleted: 0, created_at: t - n * 3600, updated_at: t, language: "es", transcript_rev: 1, ...o }); };
    feed("f1", "https://example.test/cafe.xml", "Café con historia", A("pod-cafe"), "Una historia corta con cada café.");
    feed("f2", "https://example.test/barrio.xml", "Voces del barrio", A("pod-barrio")); feed("f3", "https://example.test/calma.xml", "Noticias en calma", A("pod-calma"));
    feed("fy", "local:youtube", "YouTube", null); feed("fp", "local:pages", "My webpages", null); feed("fb", "local:books", "Books", null); feed("fr", "local:reels", "Reels", null);
    ep("e1", "f1", "El café que cambió una ciudad", { duration: 1320 }); ep("e2", "f1", "La carta que nunca llegó", { duration: 1180 }); ep("e3", "f1", "Un puente entre dos pueblos", { transcript_rev: 0 });
    ep("e4", "f2", "La panadería de la esquina", { transcript_rev: 0 }); ep("e5", "f2", "Mi abuela y el tranvía", {}); ep("e6", "f3", "Las noticias del lunes, despacio", { transcript_rev: 0 });
    const yt = (uid, title, img, d) => ep(uid, "fy", title, { audio_type: "video/youtube", duration: d, image: A(img) });
    yt("y1", "Cómo hacer arepas en casa", "vid-arepas", 512); yt("y2", "Un día en Valparaíso", "vid-valpo", 845); yt("y3", "¿Por qué el mar es salado?", "vid-mar", 390); yt("y4", "De compras en el mercado", "vid-mercado", 634);
    ep("p1", "fp", "El tren que cruza los Andes", { audio_type: "text/html", image: A("page-tren"), duration: null });
    ep("b1", "fb", "Don Quijote de la Mancha", { audio_type: "text/book", image: A("book-quijote"), duration: null });
    ep("r1", "fr", "En la tienda", { audio_type: "video/instagram", description: "ejemplo", duration: 42, image: A("reel-tienda") });
    s.saveLibrary(); await s.flushLibrary();
    localStorage.setItem("progress", JSON.stringify({ y1: { id: "y1", kind: "video", title: "Cómo hacer arepas en casa", sub: "YouTube", image: A("vid-arepas"), pos: 215, dur: 512, ts: Date.now() },
      e1: { id: "e1", kind: "audio", title: "El café que cambió una ciudad", sub: "Café con historia", image: A("pod-cafe"), pos: 660, dur: 1320, ts: Date.now() - 9e6 },
      p1: { id: "p1", kind: "page", title: "El tren que cruza los Andes", sub: "My webpages", frac: 0.4, ts: Date.now() - 9e7 } }));
    const L = await import("/js/libraryhome.js"); const log = {};
    for (const d of [0, 1, 2, 3]) for (const [k, sec] of [["youtube", 600], ["podcasts", 420], ["courses", 300], ["conversation", 120], ["reels", 90], ["pages", 80], ["books", 60], ["grammar", 60], ["lessons", 50]]) L.addSectionTime(log, k, sec, "es", L.localDay() - d);
    localStorage.setItem(L.TIME_KEY, JSON.stringify(log)); await new Promise((r) => setTimeout(r, 800)); return s.lib.episodes.length;`);
  console.log("episodes", made);
  await b.send("Page.reload", { ignoreCache: true }); await sleep(3500);
  await open("#/library?show=home", 4000); await b.shot(join(out, "home.png"));
  console.log("kinds", await b.js(`return [...document.querySelectorAll("#feed-list .t")].map((x) => x.textContent).join(" | ");`));
  for (const k of ["podcasts", "youtube", "courses", "grammar", "conversation", "reels", "lessons", "favourites", "audiobooks"]) {
    await open(`#/library?show=${k}`); await b.shot(join(out, `${k}.png`));
    console.log(k, "| buttons and links on the page:", await b.js(`return [...document.querySelectorAll("#view button, #view a, #view input, #view select")].filter((x) => x.offsetParent).length;`));
  }
  await open("#/library?show=home"); await b.js(`document.querySelector("#add-fab").click(); return 1;`).catch(() => {}); await sleep(600);
  await open("#/library?show=favourites"); await open("#/library?show=courses"); await b.js(`const f = document.querySelector("#add-fab"); f.click(); return f.offsetParent !== null;`).then((x) => console.log("plus button showing on Words:", x)); await sleep(600);
  await b.shot(join(out, "add.png"));
  await b.size(1280, 800, false);
  await b.send("Page.reload", { ignoreCache: true }); await sleep(3500);
  await open("#/library?show=home", 4000); await b.shot(join(out, "desk-home.png"));
  await open("#/library?show=podcasts"); await b.shot(join(out, "desk-podcasts.png"));
} catch (e) { console.error(e); } finally { console.log(b.logs.slice(0, 6)); await b.close(); }
