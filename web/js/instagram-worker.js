// Run by the computer app inside its own Instagram window while it looks for reels (see
// app/reels_worker.py). It only listens: it notes the posts Instagram's site describes to the
// page as it loads search results and creators' reel lists (who made each, how many plays and
// likes, how long), so the app can pick popular ones. It changes nothing on the page or account.
//
// Plain script (not a module), like the other scripts that run inside other people's websites.
(function () {
  if (window.__tkReels) return;
  var posts = {};

  function num(o, names) {
    for (var i = 0; i < names.length; i++) if (typeof o[names[i]] === "number") return o[names[i]];
    return 0;
  }
  function captionOf(o) {
    if (o.caption && typeof o.caption.text === "string") return o.caption.text;
    try { return o.edge_media_to_caption.edges[0].node.text || ""; } catch (e) { return ""; }
  }
  // Instagram describes a post in a few different shapes; all have a short code and its maker.
  function walk(o, depth) {
    if (!o || typeof o !== "object" || depth > 16) return;
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) walk(o[i], depth + 1); return; }
    var code = typeof o.code === "string" ? o.code : (typeof o.shortcode === "string" ? o.shortcode : null);
    var owner = o.user || o.owner;
    if (code && owner && typeof owner === "object" && typeof owner.username === "string") {
      var prev = posts[code] || {};
      posts[code] = {
        code: code,
        user: owner.username,
        verified: !!owner.is_verified || !!prev.verified,
        plays: num(o, ["play_count", "ig_play_count", "view_count", "video_view_count"]) || prev.plays || 0,
        likes: num(o, ["like_count"]) || (o.edge_liked_by && o.edge_liked_by.count) || prev.likes || 0,
        video: o.media_type === 2 || o.product_type === "clips" || o.is_video === true || !!prev.video,
        taken: o.taken_at || o.taken_at_timestamp || prev.taken || 0,
        seconds: Math.round(o.video_duration || 0) || prev.seconds || 0,
        caption: (captionOf(o) || prev.caption || "").slice(0, 300)
      };
    }
    for (var k in o) { if (o[k] && typeof o[k] === "object") walk(o[k], depth + 1); }
  }
  function scan(text) {
    if (typeof text !== "string" || text.length < 80) return;
    try { walk(JSON.parse(text.replace(/^for \(;;\);/, "")), 0); } catch (e) { /* not data */ }
  }

  var realFetch = window.fetch;
  window.fetch = function () {
    var p = realFetch.apply(this, arguments);
    try {
      p.then(function (r) {
        try {
          if (/json|text|javascript/.test(r.headers.get("content-type") || "")) r.clone().text().then(scan).catch(function () {});
        } catch (e) { /* unreadable answer */ }
      }).catch(function () {});
    } catch (e) { /* leave the page's own request alone */ }
    return p;
  };
  var realSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () {
    var x = this;
    x.addEventListener("load", function () {
      try {
        if (!x.responseType || x.responseType === "text") scan(x.responseText);
        else if (x.responseType === "json") scan(JSON.stringify(x.response));
      } catch (e) { /* unreadable answer */ }
    });
    return realSend.apply(this, arguments);
  };
  // Posts already written into the page itself.
  try {
    [].forEach.call(document.querySelectorAll('script[type="application/json"]'), function (s) { scan(s.textContent); });
  } catch (e) { /* nothing there */ }

  // Whose account the window is signed in to. Instagram keeps retiring the addresses that say so
  // (it moved its old /api/v1/ ones a few accounts at a time in late 2026), so several ways are
  // tried, cheapest first. All of them only read what the signed-in page itself is shown.
  var NOT_A_NAME = /^(explore|reels?|direct|accounts|stories|p|tv|about|legal|developer|privacy|web|challenge|emails|session|your_activity|notifications|create|threads|saved)$/i;
  function cookieId() {
    var m = /(?:^|; )ds_user_id=(\d+)/.exec(document.cookie || "");
    return m ? m[1] : "";
  }
  function goodName(n) { return typeof n === "string" && /^[A-Za-z0-9._]{1,30}$/.test(n) && !NOT_A_NAME.test(n) ? n : ""; }
  // 1. The page's own data: the signed-in person's number (from the cookie above) beside a username.
  function nameInPageData(id) {
    try {
      var v = window._sharedData && window._sharedData.config && window._sharedData.config.viewer;
      if (v && goodName(v.username)) return v.username;
    } catch (e) { /* not there */ }
    if (!id) return "";
    var near = new RegExp('\\{[^{}]*"(?:pk|id|pk_id|fbid|user_id)":"?' + id + '(?!\\d)[^{}]*\\}', "g");
    var scripts = document.querySelectorAll('script[type="application/json"]');
    for (var i = 0; i < scripts.length; i++) {
      var found = (scripts[i].textContent || "").match(near) || [];
      for (var j = 0; j < found.length; j++) {
        var u = /"username":"([A-Za-z0-9._]{1,30})"/.exec(found[j]);
        if (u && goodName(u[1])) return u[1];
      }
    }
    return "";
  }
  // 3. The site's "Profile" link: the one link to a person's page with a picture in it that sits
  // outside the posts (not in <main>, a post, or a pop-up). Only an answer if there is exactly one.
  function nameInProfileLink() {
    var names = {};
    var links = document.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (a.closest && a.closest('main, article, [role="dialog"]')) continue;
      var m = /^\/([A-Za-z0-9._]{1,30})\/$/.exec(a.getAttribute("href") || "");
      if (m && goodName(m[1]) && a.querySelector("img")) names[m[1]] = 1;
    }
    var all = Object.keys(names);
    return all.length === 1 ? all[0] : "";
  }
  // 2. Two of the site's own addresses (null when one is gone or answers with a page instead).
  function ask(path) {
    return realFetch.call(window, path, { credentials: "include",
      headers: { "X-IG-App-ID": "936619743392459", "X-Requested-With": "XMLHttpRequest" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  window.__tkReels = {
    /** The signed-in person's number on Instagram ("" if nobody), for remembering their username. */
    userId: function () { return cookieId(); },
    /** A promise of the signed-in person's username, or "" if no way of asking answered. */
    whoAmI: function () {
      var id = cookieId();
      var name = nameInPageData(id);
      if (name) return Promise.resolve(name);
      return ask("/api/v1/accounts/edit/web_form_data/").then(function (d) {
        var n = goodName(d && d.form_data && d.form_data.username);
        if (n || !id) return n;
        return ask("/api/v1/users/" + id + "/info/").then(function (d2) { return goodName(d2 && d2.user && d2.user.username); });
      }).then(function (n) { return n || nameInProfileLink(); }, function () { return nameInProfileLink(); });
    },
    /** Everything noted on this page so far, as JSON text. */
    posts: function () { return JSON.stringify(Object.keys(posts).map(function (c) { return posts[c]; })); },
    /** "yes" when the window is signed in to Instagram. Only whether, never who. */
    signedIn: function () {
      if (!/(^|\.)instagram\.com$/.test(location.hostname)) return ""; // e.g. on Facebook's sign-in page
      var cookie = /(^|; )ds_user_id=\d/.test(document.cookie);
      var form = !!document.querySelector('input[name="username"], input[name="password"]');
      var nav = !!document.querySelector('a[href*="/direct/"], a[href="/reels/"], a[href="/explore/"]');
      return cookie || (nav && !form) ? "yes" : "";
    },
    /** On Facebook: "yes" once the person has signed in THERE and Facebook is just showing its own
     * pages (not in the middle of asking for a password, a code, or permission). The app then
     * goes back to Instagram, which offers to continue with that Facebook sign-in. */
    facebookReady: function () {
      if (!/(^|\.)facebook\.com$/.test(location.hostname)) return "";
      if (!/(^|; )c_user=\d/.test(document.cookie)) return "";
      if (/^\/(login|dialog|checkpoint|two_step|two_factor|oidc|v\d|privacy|recover|confirm)/.test(location.pathname)) return "";
      if (document.querySelector('input[type="password"]')) return "";
      return "yes";
    },
    /** On Instagram's sign-in page only: press its own "Continue as …" / "Log in with Facebook"
     * button. Returns what was pressed, or "". Never used on a sign-UP page: the app must not
     * create an account for anyone. */
    continueWithFacebook: function () {
      if (!/(^|\.)instagram\.com$/.test(location.hostname)) return "";
      if (!(location.pathname === "/" || /^\/accounts\/login/.test(location.pathname))) return "";
      var CONTINUE_AS = /^(continue as|continuar como|continuer en tant que|weiter als|continua come|продолжить как|المتابعة باسم|متابعة باسم|以.*身份继续|.*としてログイン|.*として続行)/i;
      var buttons = document.querySelectorAll('button, [role="button"]');
      var facebook = null;
      for (var i = 0; i < buttons.length; i++) {
        var text = (buttons[i].innerText || "").replace(/\s+/g, " ").trim();
        if (!text || text.length > 80) continue;
        if (CONTINUE_AS.test(text)) { buttons[i].click(); return "continue-as"; }
        if (!facebook && /facebook|فيسبوك|فيس بوك/i.test(text)) facebook = buttons[i];
      }
      if (facebook) { facebook.click(); return "facebook"; }
      return "";
    }
  };
})();
