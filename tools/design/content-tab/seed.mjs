// The made-up library and listening history the pictures of the Content tab use (run in the page: browser.mjs js()).
export const SEED = `const s = await import("/js/store.js"); const t = Date.now() / 1000, A = (k) => location.origin + "/test-art/" + k + ".svg";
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
    localStorage.setItem(L.TIME_KEY, JSON.stringify(log)); await new Promise((r) => setTimeout(r, 800)); return s.lib.episodes.length;`;
