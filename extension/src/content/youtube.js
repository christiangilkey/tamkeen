// Tamkeen on YouTube (prototype "extension_youtube"), on YouTube's video pages, after content/notice.js: the
// "Add to Tamkeen" button in the corner. Pressed (or at once, when the learner came here from Tamkeen for this very
// video), it asks the part inside the page (content/youtube-main.js) which captions the video offers, the background
// part which to take, the page for that file, and hands it to the background part to keep for the web app. One small
// box in a closed shadow root; no innerHTML, like every script in someone else's page. Nothing happens by itself on
// any other video, and nothing is said about what is watched.
(function () {
  var notice = window.__tamkeenNotice;
  if (window.top !== window || window.__tamkeenYouTubeBox || !notice) return;
  window.__tamkeenYouTubeBox = true;
  // (the dark film colours of css/app.css: --media-3, --media-ink and --media-teal; the page has no tokens)
  var TEXT = "font: 400 14px/1.5 system-ui, sans-serif; color: #f2f1ec;";
  var host = null, box = null, video = "", turn = 0, about = null, closed = "", busy = false;

  function ask(type, fields) {
    if (notice.gone()) { hide(); notice.show(notice.STOPPED); return Promise.reject(new Error("gone")); }
    return chrome.runtime.sendMessage(Object.assign({ type: type }, fields));
  }
  function watched() {
    if (location.pathname !== "/watch") return "";
    var v = new URLSearchParams(location.search).get("v") || "";
    return /^[\w-]{11}$/.test(v) ? v : "";
  }
  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }
  function parse(e) { try { return JSON.parse(e.detail) || {}; } catch (x) { return {}; } }

  // ---------- the box ----------
  function hide() { if (host) { host.remove(); host = box = null; } }
  function button(label, filled, onclick) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.setAttribute("style", "all: unset; box-sizing: border-box; cursor: pointer; flex: none; display: inline-flex; align-items: center; justify-content: center; min-height: 44px; border-radius: 10px;" +
      "font: 600 14px/1.5 system-ui, sans-serif; " + (filled ? "padding: 0 16px; background: #2bb8c6; color: #111111;" : "padding: 0 8px; color: #2bb8c6;"));
    b.addEventListener("focus", function () { if (b.matches(":focus-visible")) b.style.outline = "2px solid #f2f1ec"; });
    b.addEventListener("blur", function () { b.style.outline = ""; });
    b.addEventListener("click", onclick);
    return b;
  }
  function cross() {
    var b = button("", false, function () { closed = video; turn++; busy = false; stop(); hide(); });
    b.setAttribute("aria-label", "Close");
    b.style.minWidth = "44px";
    b.style.padding = "0";
    b.style.color = "#f2f1ec";
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    [["width", "20"], ["height", "20"], ["viewBox", "0 0 24 24"], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", "2"], ["stroke-linecap", "round"], ["aria-hidden", "true"]]
      .forEach(function (a) { svg.setAttribute(a[0], a[1]); });
    path.setAttribute("d", "M6 6l12 12M18 6L6 18");
    svg.appendChild(path);
    b.appendChild(svg);
    return b;
  }
  /** Shows `words` (may be "") and at most one button. */
  function draw(words, act) {
    if (!host) {
      host = document.createElement("tamkeen-youtube");
      host.setAttribute("style", "all: initial; display: block; position: fixed; inset-inline-end: 16px; bottom: 16px; z-index: 2147483000;");
      box = document.createElement("div");
      box.setAttribute("style", "display: flex; align-items: center; gap: 8px; box-sizing: border-box; max-width: min(400px, calc(100vw - 32px)); padding: 8px; border-radius: 20px; background: #242424;" + TEXT);
      host.attachShadow({ mode: "closed" }).appendChild(box);
      document.documentElement.appendChild(host);
    }
    box.textContent = "";
    var say = document.createElement("span");
    say.setAttribute("role", "status");
    say.setAttribute("style", TEXT + "flex: 1 1 auto; min-width: 0;" + (words ? "padding-inline-start: 8px;" : ""));
    say.textContent = words;
    box.appendChild(say);
    if (act) box.appendChild(button(act.label, act.filled, act.run));
    box.appendChild(cross());
    follow();
  }
  function follow() { if (host) host.style.display = document.fullscreenElement ? "none" : "block"; }
  document.addEventListener("fullscreenchange", follow);

  function idle() { draw("", { label: "Add to Tamkeen", filled: true, run: add }); }
  function again(words) { draw(words, { label: "Try again", run: add }); }
  function openTamkeen(label, filled) { return { label: label, filled: filled, run: function () { ask("yt-open").catch(function () {}); } }; }

  // ---------- getting the captions ----------
  function facts() {
    return new Promise(function (done) {
      var got = null;
      function on(e) { got = parse(e); }
      document.addEventListener("tamkeen:yt-info", on);
      document.dispatchEvent(new CustomEvent("tamkeen:yt-ask"));
      document.removeEventListener("tamkeen:yt-info", on);
      done(got);
    });
  }
  function stop() { document.dispatchEvent(new CustomEvent("tamkeen:yt-stop")); }
  var WAITING = { ad: "Waiting for the advert to end…", play: "Press play to get the captions.", wait: "Getting the captions…" };

  function file(id, pick, mine) {
    return new Promise(function (done) {
      function state(e) { var d = parse(e); if (mine === turn && d.video === id && WAITING[d.state]) draw(WAITING[d.state]); }
      function text(e) {
        var d = parse(e);
        if (d.video !== id || d.lang !== pick.lang || (d.kind || "") !== pick.kind) return;
        end(typeof d.text === "string" ? d.text : "", d.busy === true);
      }
      function end(t, refused) {
        clearInterval(check);
        document.removeEventListener("tamkeen:yt-state", state);
        document.removeEventListener("tamkeen:yt-text", text);
        done({ text: t, busy: !!refused });
      }
      var check = setInterval(function () { if (mine !== turn) end(""); }, 500);
      document.addEventListener("tamkeen:yt-state", state);
      document.addEventListener("tamkeen:yt-text", text);
      document.dispatchEvent(new CustomEvent("tamkeen:yt-read", { detail: JSON.stringify({ video: id, lang: pick.lang, kind: pick.kind }) }));
    });
  }

  async function add() {
    var id = video, mine = ++turn;
    if (!id || busy) return;
    busy = true;
    try { await addVideo(id, mine); } catch (e) { if (mine === turn && !notice.gone()) again("Something went wrong. Try again."); } finally { if (mine === turn) busy = false; }
  }
  async function addVideo(id, mine) {
    draw(WAITING.wait);
    about = await ask("yt-page", { id: id });
    if (mine !== turn) return;
    if (!about.lang) { draw("Open Tamkeen first, so it knows which language you're learning.", openTamkeen("Open Tamkeen")); return; }
    var info = null;
    for (var i = 0; i < 40; i++) { // (the page fills in its facts a moment after it opens)
      info = await facts();
      if (mine !== turn) return;
      if (info && info.ready && info.videoId === id) break;
      info = null;
      await wait(500);
      if (mine !== turn) return;
    }
    if (!info) { again("YouTube didn't say which captions this video has."); return; }
    if (info.status === "LOGIN_REQUIRED") { again("YouTube wants you to sign in to watch this video."); return; }
    if (info.live) { draw("A live video can't be added. Try it once it has ended."); return; }
    if (info.status && info.status !== "OK") { draw("YouTube can't play this video here."); return; }
    var chosen = await ask("yt-choose", { tracks: info.tracks });
    if (mine !== turn) return;
    if (!chosen || !chosen.pick) { draw("This video has no " + about.name + " captions."); return; }
    var got = await file(id, chosen.pick, mine), text = got.text;
    if (mine !== turn) return;
    if (got.busy) { again("YouTube is turning down caption requests from your connection for now. Wait a while, then try again."); return; }
    if (!text) { again("YouTube didn't hand over the captions."); return; }
    var saved = await ask("yt-save", { id: id, title: info.title, channel: info.channel, duration: info.duration, kind: chosen.pick.kind, text: text });
    if (mine !== turn) return;
    if (!saved || !saved.ok) { again("These captions couldn't be read."); return; }
    if (saved.wanted) { // the learner is back in Tamkeen: no sound goes on behind it
      var v = document.querySelector("video.html5-main-video");
      if (v) v.pause();
    }
    draw(saved.auto ? "Added to Tamkeen, with YouTube's automatic captions." : "Added to Tamkeen.", openTamkeen("Go to Tamkeen"));
  }

  // ---------- following the page (YouTube changes videos without loading a new page) ----------
  async function look() {
    var id = watched();
    if (id === video) return;
    video = id;
    turn++;
    busy = false;
    stop();
    hide();
    if (!id || id === closed) return;
    var mine = turn;
    try { about = await ask("yt-page", { id: id }); } catch (e) { return; }
    if (mine !== turn || !about || !about.on) return;
    if (about.wanted) { add(); return; }
    idle();
    // (Once more: the web app's word that this video is wanted can arrive just after the page opens.)
    setTimeout(async function () {
      if (mine !== turn || busy || !host) return;
      var now = await ask("yt-page", { id: id }).catch(function () {});
      if (mine === turn && !busy && host && now && now.on && now.wanted) add();
    }, 1500);
  }
  document.addEventListener("yt-navigate-finish", look);
  window.addEventListener("popstate", function () { setTimeout(look, 0); });
  look();
})();
