// Run by the phone app inside a reel's ORDINARY Instagram page (instagram.com/reel/<code>/), for
// reels that Instagram does not let play on its embed page (mostly ones using a song from its music
// library). The ordinary page only plays for someone signed in to Instagram, so the phone has to be
// signed in (once, in the app's own browser; the sign-in is shared with this window).
//
// It does the same job as reel-embed.js and answers the app in the same way (__tkReelState,
// __tkReelDo), so the screen around the reel doesn't care which page it is showing. The differences
// are all about Instagram's page being a live app of its own: it mutes and restarts the reel by
// itself, puts dialogs in front of it, and scrolls on to other reels.
//
// The app sends this file followed by reel-embed.js to every page of its reel window. On an embed
// page this one steps aside; on an ordinary page it claims __tkReelState first, which makes
// reel-embed.js step aside.
//
// Plain script (not a module), no innerHTML, like the other scripts that run in others' pages.
(function () {
  if (window.top !== window || window.__tkReelState) return;
  if (!/(^|\.)instagram\.com$/.test(location.hostname) || /\/embed(\/|$)/.test(location.pathname)) return;

  var ends = 0;          // times the reel has played to its end
  var nav = "";          // the last Previous/Next press, numbered so a repeat press is a new value
  var presses = 0;
  var error = "";
  var started = Date.now();
  var wired = null;
  var want = true;       // should the reel be playing? (the app and taps on the picture change this)
  var finished = false;  // it reached its end: stay stopped until the app says otherwise
  var rate = 1;
  // A tapped word: the app asks the reel to pause by itself at the word's end (stopAtTime below), as reel-embed.js
  // does. The app hears where the reel is only a few times a second, and a moment late, so a pause sent from there came
  // after the next words had started. `stopArmed`: the reel has been seen before that time since.
  var stopAt = 0;
  var stopArmed = false;
  var stopTimer = 0;

  // "Not now" in the languages the app teaches and a few more: the choice that declines whatever
  // Instagram's dialog offers (saving the login, notifications, opening its own app).
  var NOT_NOW = /^(not now|ahora no|plus tard|pas maintenant|ليس الآن|لاحقًا|не сейчас|後で|以后再说|稍后再说|jetzt nicht|non ora|agora não|şimdi değil)$/i;

  function video() {
    var all = document.querySelectorAll("video");
    var best = null;
    var bestArea = 0;
    for (var i = 0; i < all.length; i++) {
      var r = all[i].getBoundingClientRect();
      var h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      var w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
      if (h * w >= bestArea) { bestArea = h * w; best = all[i]; }
    }
    return best;
  }

  function wire(v) {
    if (wired === v) return;
    wired = v;
    v.addEventListener("ended", function () { ends++; finished = true; stopWatching(); });
    v.addEventListener("error", function () { error = "video"; });
  }

  // Keep the reel the way the app wants it, whatever Instagram's own page does to it.
  function hold(v) {
    try { if (v.loop) v.loop = false; } catch (e) { /* read-only here */ }
    if (v.muted) v.muted = false;
    if (v.playbackRate !== rate) { try { v.playbackRate = rate; } catch (e) { /* not ready */ } }
    var play = want && !finished;
    if (play && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () { error = "blocked"; }); }
    else if (!play && !v.paused) v.pause(); // also stops Instagram replaying it after the end
  }

  /** Is Instagram asking for a sign-in instead of showing the reel? */
  function wantsSignIn(v) {
    if (/^\/accounts\/(login|emailsignup|signup)/.test(location.pathname)) return true;
    if (document.querySelector('input[name="username"], input[name="password"]')) return true;
    // Instagram's own "Log in" links where the reel should be (an age-restricted reel, or a sign-in
    // that has run out, when its cookie is still there and the check below would be fooled).
    if (!v && Date.now() - started > 3000 && document.querySelector('a[href^="/accounts/login"]')) return true;
    // No reel after a good wait, and no sign of being signed in: Instagram is showing its
    // "open the app / sign up" page instead.
    return !v && Date.now() - started > 8000 && !/(^|; )ds_user_id=\d/.test(document.cookie);
  }

  // "position: fixed" fills the window only when no box around the video is transformed, filtered
  // or contained (each of those makes the video fill that box instead, which left it a narrow
  // column in the middle of Instagram's page). Undo those on every box around it, and keep the
  // page from scrolling. Instagram may put them back, so this runs on every check.
  var UNLOCK = { transform: "none", filter: "none", "backdrop-filter": "none", perspective: "none", contain: "none", "will-change": "auto" };
  function pin(v) {
    if (!v.hasAttribute("data-tk-reel")) {
      var old = document.querySelectorAll("video[data-tk-reel]");
      for (var i = 0; i < old.length; i++) old[i].removeAttribute("data-tk-reel");
      v.setAttribute("data-tk-reel", "1");
    }
    for (var a = v.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      for (var k in UNLOCK) if (a.style.getPropertyValue(k) !== UNLOCK[k]) a.style.setProperty(k, UNLOCK[k], "important");
    }
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  }

  // Dialogs Instagram puts in front of the reel: press their "Not now".
  function dismissDialogs() {
    var dialogs = document.querySelectorAll('[role="dialog"]');
    for (var i = 0; i < dialogs.length; i++) {
      if (dialogs[i].__tkDone) continue;
      var buttons = dialogs[i].querySelectorAll('button, [role="button"]');
      for (var k = 0; k < buttons.length; k++) {
        if (NOT_NOW.test((buttons[k].innerText || "").replace(/\s+/g, " ").trim())) {
          dialogs[i].__tkDone = true;
          buttons[k].click();
          break;
        }
      }
    }
  }

  // The reel fills the window, on black, and nothing else of Instagram's page shows: not its header,
  // its "Use the app" banner or its bar of buttons at the bottom (they are made invisible, which also
  // keeps taps off them; dialogs are still answered by dismissDialogs). Only the reel's video (marked
  // data-tk-reel by pin; the page may hold other reels' videos too) and this script's own
  // Previous / Next buttons are visible.
  var style = document.createElement("style");
  style.textContent = "html,body{background:#000!important;overflow:hidden!important}" +
    "body *:not([data-tk]){visibility:hidden!important}" +
    "video[data-tk-reel]{visibility:visible!important;position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;" +
    "max-width:none!important;max-height:none!important;margin:0!important;" +
    "object-fit:contain!important;background:#000!important;z-index:2147483000!important}";
  (document.head || document.documentElement).appendChild(style);

  function button(label, side, dir) {
    var b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("data-tk", "1");
    b.style.cssText = "all:initial;position:fixed;top:8px;" + side + ":8px;z-index:2147483600;padding:9px 16px;border-radius:999px;" +
      "background:rgba(0,0,0,.28);color:rgba(255,255,255,.92);font:600 15px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
      "border:1px solid rgba(255,255,255,.28);-webkit-tap-highlight-color:transparent;";
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); presses++; nav = dir + ":" + presses; }, true);
    return b;
  }
  function addButtons() {
    if (!document.body || document.getElementById("tk-reel-prev")) return;
    var prev = button("‹ Previous", "left", "prev");
    var next = button("Next ›", "right", "next");
    prev.id = "tk-reel-prev";
    document.body.appendChild(prev);
    document.body.appendChild(next);
  }

  // A tap on the picture pauses and plays. It is handled here and kept from Instagram's page, which
  // would otherwise pause it too (and then be overruled a moment later).
  window.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.getAttribute && t.getAttribute("data-tk")) return;
    if (t && t.closest && t.closest('[role="dialog"], a, button, [role="button"]')) return; // Instagram's own controls
    var v = video();
    if (!v) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (finished) { finished = false; want = true; try { v.currentTime = 0; } catch (err) { /* not ready */ } }
    else want = !want;
    hold(v);
  }, true);
  // No sliding on to other reels: this window shows one reel; Previous/Next change it.
  ["touchmove", "wheel"].forEach(function (type) {
    window.addEventListener(type, function (e) { if (e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
  });

  setInterval(function () {
    addButtons();
    dismissDialogs();
    var v = video();
    if (wantsSignIn(v)) { error = "signin"; return; }
    if (error === "signin") error = "";
    if (v) { wire(v); hold(v); pin(v); }
    // No reel after a long wait, signed in. The app reads this together with what the reel's embed page said
    // (reels.js): after Instagram's "may be broken" page it is a reel that won't play; after a music reel it was only
    // slow, and is offered again. (15 seconds until 2026-12-14, too short for a slow phone.)
    else if (!error && Date.now() - started > 25000) error = "novideo";
  }, 300);

  function stopWatching() {
    stopAt = 0;
    if (stopTimer) clearInterval(stopTimer);
    stopTimer = 0;
  }
  /** Pause the reel once it has played up to `at` seconds (0: don't). Checked every few milliseconds, only meanwhile. */
  function stopAtTime(at) {
    stopWatching();
    stopAt = Math.max(0, Number(at) || 0);
    stopArmed = false;
    if (!stopAt) return;
    stopTimer = setInterval(function () {
      var v = video();
      if (!v) { stopWatching(); return; }
      if (v.currentTime < stopAt) stopArmed = true;
      else if (stopArmed && !v.paused) { stopWatching(); want = false; hold(v); }
    }, 15);
  }

  /** Where the reel is, as JSON text. The app asks a few times a second. */
  window.__tkReelState = function () {
    var v = video();
    return JSON.stringify({
      ready: !!v && v.readyState >= 1, t: v ? v.currentTime : 0, d: (v && v.duration) || 0,
      paused: v ? v.paused : true, rate: rate, ends: ends, nav: nav, error: error, page: location.pathname
    });
  };
  /** What the app tells the reel to do: "play", "pause", "seek" to a time in seconds, play at a "rate" (1 = normal
   * speed), or "stopAt" a time (pause by itself once it gets there, the end of a tapped word; 0: not any more). */
  window.__tkReelDo = function (what, time) {
    if (what === "stopAt") { stopAtTime(time); return; }
    var v = video();
    if (what === "pause") want = false;
    else if (what === "play") { want = true; if (finished && v) { try { if (v.currentTime >= (v.duration || 0) - 0.3) v.currentTime = 0; } catch (e) { /* not ready */ } } finished = false; }
    else if (what === "rate") rate = Math.max(0.25, Math.min(2, Number(time) || 1));
    else if (what === "seek") { finished = false; if (v) { try { v.currentTime = Math.max(0, Number(time) || 0); } catch (e) { /* not ready */ } } }
    if (v) hold(v);
  };
})();
