// Run by the phone app inside a page of instagram.com, in the hidden reel window, while the user
// picks reels from their own Instagram saves (see reels-phone.js). It asks Instagram's site, as
// the signed-in page, what the user has saved and where a reel's video is. It only reads: nothing
// on the page or the account is changed.
//
// That window has no bridge to the app. The app starts a job by running __tkIg(...) in it and
// hears the result the way it hears where a reel is: by asking __tkReelState() a few times a second.
//
// Plain script (not a module), like the other scripts that run inside other people's websites.
(function () {
  if (window.top !== window || window.__tkIg) return;
  var APP_ID = "936619743392459"; // the id Instagram's own website sends with its requests
  var job = 0;
  var done = true;
  var result = null;
  var error = "";

  function get(path) {
    return fetch(path, { credentials: "include", headers: { "X-IG-App-ID": APP_ID, "X-Requested-With": "XMLHttpRequest" } })
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      });
  }

  // Who is signed in, from what the page itself holds (see whoami).
  var NOT_A_NAME = /^(explore|reels?|direct|accounts|stories|p|tv|about|legal|developer|privacy|web|challenge|emails|session|your_activity|notifications|create|threads|saved)$/i;
  function goodName(n) { return typeof n === "string" && /^[A-Za-z0-9._]{1,30}$/.test(n) && !NOT_A_NAME.test(n) ? n : ""; }
  function cookieId() {
    try { var m = /(?:^|; )ds_user_id=(\d+)/.exec(document.cookie || ""); return m ? m[1] : ""; } catch (e) { return ""; }
  }
  function nameInPageData(id) {
    if (!id) return "";
    try {
      var near = new RegExp('\\{[^{}]*"(?:pk|id|pk_id|fbid|user_id)":"?' + id + '(?!\\d)[^{}]*\\}', "g");
      var scripts = document.querySelectorAll('script[type="application/json"]');
      for (var i = 0; i < scripts.length; i++) {
        var found = (scripts[i].textContent || "").match(near) || [];
        for (var j = 0; j < found.length; j++) {
          var u = /"username":"([A-Za-z0-9._]{1,30})"/.exec(found[j]);
          if (u && goodName(u[1])) return u[1];
        }
      }
    } catch (e) { /* no page data */ }
    return "";
  }
  function nameInProfileLink() {
    try {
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
    } catch (e) { return ""; }
  }

  function area(x) { return (x.width || 0) * (x.height || 0); }

  // The reel's sound on its own, from the stream description Instagram keeps beside the video
  // (video_dash_manifest): a small fraction of the video's size, so it downloads quickly and is never
  // too large to send for transcription. "" when there is none.
  function audioOnly(m) {
    var mpd = typeof m.video_dash_manifest === "string" ? m.video_dash_manifest : "";
    var sets = mpd.split(/<AdaptationSet\b/).slice(1);
    for (var i = 0; i < sets.length; i++) {
      if (!/contentType="audio"|mimeType="audio\//.test(sets[i])) continue;
      var url = /<BaseURL>([^<]+)<\/BaseURL>/.exec(sets[i]);
      if (url) return url[1].replace(/&amp;/g, "&").trim();
    }
    return "";
  }

  // One saved post, as the app's picking list wants it.
  function post(m) {
    if (!m || typeof m.code !== "string") return null;
    var videos = (m.video_versions || []).slice().sort(function (a, b) { return area(a) - area(b); });
    var pictures = ((m.image_versions2 || {}).candidates || []).slice().sort(function (a, b) { return area(a) - area(b); });
    var thumb = "";
    for (var i = 0; i < pictures.length; i++) { thumb = pictures[i].url || thumb; if ((pictures[i].width || 0) >= 150) break; }
    var clip = m.clips_metadata || {};
    var owner = m.user || m.owner || {};
    return {
      code: m.code,
      user: typeof owner.username === "string" ? owner.username : "",
      caption: ((m.caption && m.caption.text) || "").slice(0, 300),
      video: m.media_type === 2,
      seconds: Math.round(m.video_duration || 0),
      thumb: thumb,
      src: videos.length ? videos[0].url || "" : "", // the smallest version of the video
      audio: audioOnly(m),
      // A song from Instagram's music library: such a reel plays only on its ordinary page, signed in.
      music: clip.audio_type === "licensed_music" || !!clip.music_info
    };
  }

  // Instagram's number for a post, from the short code in its address.
  function pk(code) {
    var A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    var n = 0n;
    for (var i = 0; i < code.length; i++) n = n * 64n + BigInt(A.indexOf(code[i]));
    return n.toString();
  }

  function pages(base, limit, each) {
    var seen = 0;
    function next(max, turn) {
      return get(base + (max ? (base.indexOf("?") < 0 ? "?" : "&") + "max_id=" + encodeURIComponent(max) : "")).then(function (d) {
        var items = (d && d.items) || [];
        for (var i = 0; i < items.length; i++) { if (each(items[i])) seen++; }
        if (d && d.more_available && d.next_max_id && seen < limit && turn < 8) return next(d.next_max_id, turn + 1);
        return null;
      });
    }
    return next("", 0);
  }

  var JOBS = {
    // Who is signed in ("" = nobody).
    // Instagram keeps retiring the addresses that say so (its old /api/v1/ ones went a few accounts
    // at a time in late 2026), so this tries several, as the computer's window does
    // (web/js/instagram-worker.js whoAmI): the page's own data beside the signed-in person's number,
    // then two of the site's addresses, then the page's one "Profile" link.
    whoami: function () {
      function done(n) { return { username: goodName(n) }; }
      var id = cookieId();
      var name = nameInPageData(id);
      if (name) return Promise.resolve(done(name));
      return get("/api/v1/accounts/edit/web_form_data/").then(function (d) {
        return goodName(d && d.form_data && d.form_data.username);
      }).catch(function () { return ""; }).then(function (n) {
        if (n || !id) return n;
        return get("/api/v1/users/" + id + "/info/").then(function (d) {
          return goodName(d && d.user && d.user.username);
        }).catch(function () { return ""; });
      }).then(function (n) { return done(n || nameInProfileLink()); });
    },
    // Instagram's website has no address that lists the user's collections (the app's own one,
    // /api/v1/collections/list/, answers "not found" there; checked on the real site 2026-10-12).
    // But every saved post says which collections it is in, and a collection will give its name.
    // So the app walks the saves a page at a time (savedIds) and asks each new number for its
    // name: alongside the next page (savedIds' `names`), so the names cost no waiting of their own,
    // and the last ones with collectionNames.
    //
    // One page of the user's saves, newest first: the collection numbers its posts carry, how many
    // posts it had, where the next page starts ("" = that was the last), and the posts themselves
    // with the collections each is in (so a collection chosen right after needn't be read again).
    // `names`: collection numbers to look up at the same time (see collectionNames); their answers
    // come back as `named`.
    savedIds: function (arg) {
      var max = arg && arg.max ? String(arg.max) : "";
      var asked = JOBS.collectionNames({ ids: (arg && arg.names) || [] });
      var read = fetch("/api/v1/feed/saved/posts/" + (max ? "?max_id=" + encodeURIComponent(max) : ""),
                   { credentials: "include", headers: { "X-IG-App-ID": APP_ID, "X-Requested-With": "XMLHttpRequest" } })
        .then(function (r) {
          if (!r.ok) throw new Error("http " + r.status);
          return r.text();
        }).then(function (text) {
          var d = JSON.parse(text);
          // Read from the text itself: the numbers are too long for JavaScript to hold exactly
          // should Instagram ever send them as numbers instead of text.
          var ids = [];
          var lists = /"saved_collection_ids":\s*\[([^\]]*)\]/g;
          for (var m = lists.exec(text); m; m = lists.exec(text)) {
            var found = m[1].match(/\d{5,25}/g) || [];
            for (var i = 0; i < found.length; i++) if (ids.indexOf(found[i]) < 0) ids.push(found[i]);
          }
          // The posts, with each one's collection numbers kept as text (see above).
          var items = [];
          try {
            var quoted = JSON.parse(text.replace(/("saved_collection_ids":\s*\[)([^\]]*)\]/g, function (all, start, inside) {
              return start + (inside.match(/\d{5,25}/g) || []).map(function (n) { return '"' + n + '"'; }).join(",") + "]";
            }));
            var list = (quoted && quoted.items) || [];
            for (var j = 0; j < list.length; j++) {
              var m2 = list[j] && (list[j].media || list[j]);
              var p = post(m2);
              if (!p) continue;
              var cs = (m2.saved_collection_ids || list[j].saved_collection_ids || []).map(String).filter(function (c) { return /^\d{5,25}$/.test(c); });
              items.push({ post: p, in: cs });
            }
          } catch (e) { items = []; }
          return { ids: ids, posts: ((d && d.items) || []).length, next: d && d.more_available && d.next_max_id ? String(d.next_max_id) : "", items: items };
        });
      return Promise.all([read, asked]).then(function (both) { both[0].named = both[1]; return both[0]; });
    },
    // Several collections' names at once: {number: {name, whole}} (see collectionName); one Instagram
    // won't name is left out.
    collectionNames: function (arg) {
      var ids = ((arg && arg.ids) || []).map(String).filter(function (id) { return /^\d{5,25}$/.test(id); }).slice(0, 30);
      var out = {};
      return Promise.all(ids.map(function (id) {
        return JOBS.collectionName({ id: id }).then(function (a) { out[id] = a; }, function () {});
      })).then(function () { return out; });
    },
    // The name of one collection ("" if Instagram won't say). The answer also carries the
    // collection's newest posts: when it says there are no more, that is the whole collection
    // (`whole`), and choosing it right after needn't ask Instagram again.
    collectionName: function (arg) {
      var id = String((arg && arg.id) || "");
      if (!/^\d{5,25}$/.test(id)) return Promise.reject(new Error("not a collection"));
      return get("/api/v1/feed/collection/" + id + "/all/").then(function (d) {
        var c = (d && d.save_media_response) || d || {};
        var out = { name: typeof c.collection_name === "string" ? c.collection_name.slice(0, 80) : "" };
        if (Array.isArray(c.items) && c.items.length && c.more_available === false) { // only when it plainly says so
          out.whole = [];
          for (var i = 0; i < c.items.length; i++) { var p = post(c.items[i] && (c.items[i].media || c.items[i])); if (p) out.whole.push(p); }
        }
        return out;
      });
    },
    // The posts in one collection ("all" = everything saved), newest save first.
    list: function (arg) {
      var out = [];
      var limit = Math.max(1, Math.min(Number(arg && arg.limit) || 80, 200));
      var base = !arg || arg.collection === "all" ? "/api/v1/feed/saved/posts/"
        : "/api/v1/feed/collection/" + encodeURIComponent(String(arg.collection)) + "/posts/";
      return pages(base, limit, function (item) {
        var p = post(item && (item.media || item));
        if (!p || out.length >= limit) return false;
        out.push(p);
        return true;
      }).then(function () { return { posts: out }; });
    },
    // One post, asked afresh (the address of a video only works for a while).
    info: function (arg) {
      return get("/api/v1/media/" + pk(String(arg.code)) + "/info/").then(function (d) {
        return { post: post(d && d.items && d.items[0]) };
      });
    },
    // The app has the last answer: let go of it (answers can be long, and are asked for over and over).
    clear: function () { return Promise.resolve(null); }
  };

  /** Start job number `n` (the app counts them); the answer appears in __tkReelState(). */
  window.__tkIg = function (n, what, arg) {
    job = n;
    done = false;
    result = null;
    error = "";
    var run;
    try { run = JOBS[what] ? JOBS[what](arg || {}) : Promise.reject(new Error("unknown job")); }
    catch (e) { run = Promise.reject(e); }
    run.then(function (r) { if (job === n) { result = r; done = true; } },
             function (e) { if (job === n) { error = String((e && e.message) || e || "failed"); done = true; } });
  };

  window.__tkReelState = function () {
    return JSON.stringify({ ig: 1, host: location.hostname, page: location.pathname, job: job, done: done, result: result, error: error });
  };
})();
