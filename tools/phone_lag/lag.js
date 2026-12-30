// THE LAG RECORDER, for the phone test's copy only (tools/phone_lag/README.md): nothing in web/ knows of it, so no player
// ever gets it. It keeps the last minutes of frame lengths and what the game was doing, notices a slow spell by itself
// and sends one line about it to the phone test's own server on this PC (lag-server.mjs writes it to lag-log.jsonl).
// In a line: times, counts, sizes, names of the game's own parts, bosses, attacks and files. Never a word, a name, a
// setting's content or a key: of what is saved only which drawer and how long, of an address only a file of the game's.
(() => {
  if (window.__lag) return;
  const SLOW = 33, STEP = 250, KEEP = 720; // (a frame over SLOW ms is slow; a note of the state every STEP ms, KEEP of them: 3 minutes)
  const now = () => performance.now(), r1 = (n) => Math.round(n * 10) / 10, id = Math.random().toString(36).slice(2, 8);
  const N = 12288, len = new Float32Array(N), work = new Float32Array(N); let n = 0, last = 0, busy = 0; // (each frame: how long it was, how much of it was the page's own work)
  const span = new Map(), notes = [], states = [], canvases = []; let game = null, hidden = 0;
  const note = (kind, what, size = 0) => { notes.push([now(), kind, what, size]); if (notes.length > 900) notes.splice(0, 300); };

  // ---------- what runs ----------
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => { const a = now(); try { f(t); } finally { busy += now() - a; } });
  /** The parts of a game, each of its functions timed from now on: {name: object}. A part inside another counts in both. */
  function wrap(parts) {
    for (const [name, o] of Object.entries(parts)) for (const k of o ? Object.keys(o) : []) {
      const d = Object.getOwnPropertyDescriptor(o, k), f = d && d.value; if (typeof f !== "function" || !d.writable || f.timed) continue;
      const key = `${name}.${k}`, s = [0, 0, 0]; span.set(key, s);
      o[k] = function (...a) { const t = now(); try { return f.apply(this, a); } finally { const d = now() - t; s[0] += d; s[1]++; if (d > s[2]) s[2] = d; } };
      o[k].timed = true;
    }
  }
  const taken = () => new Map([...span].map(([k, s]) => [k, s.slice()]));
  const calls = { put: [0, 0], get: [0, 0] }; // (pictures made or read dot by dot: how often, how many dots)
  const C2 = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (C2) {
    const put = C2.putImageData, get = C2.getImageData;
    C2.putImageData = function (...a) { calls.put[0]++; calls.put[1] += a.length > 5 ? a[5] * a[6] : a[0].width * a[0].height; return put.apply(this, a); };
    C2.getImageData = function (...a) { calls.get[0]++; calls.get[1] += a[2] * a[3]; return get.apply(this, a); };
  }
  const mk = Document.prototype.createElement;
  Document.prototype.createElement = function (tag, ...a) { const e = mk.call(this, tag, ...a); if (tag === "canvas") canvases.push(new WeakRef(e)); return e; };
  function canvasSum() { let c = 0, b = 0, w = 0; for (const q of canvases) { const e = q.deref(); if (e) { canvases[w++] = q; c++; b += e.width * e.height * 4; } } canvases.length = w; return [c, r1(b / 1048576)]; }
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { const a = now(); set.call(this, k, v); note("save", String(k).split(":")[0].replace(/[^\w.-].*/, "").slice(0, 24), String(v).length); if (now() - a > 8) note("slow save", "", Math.round(now() - a)); };
  if (window.IDBObjectStore) { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { const t = now(), r = put.apply(this, a); note("store", String(this.name).slice(0, 24), Math.round(now() - t)); return r; }; }
  const watch = (type, f) => { try { new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({ type }); } catch { /* (this browser has none) */ } };
  watch("resource", (e) => { const u = new URL(e.name, location.href), own = u.origin === location.origin && /^\/app\/(game-art|js|css|fonts|icons)\//.test(u.pathname); note("load", own ? u.pathname.slice(5).slice(-48) : "other", Math.round(e.duration)); });
  const long = []; // (what the browser itself says took long: which function of which file)
  watch("long-animation-frame", (e) => { for (const s of e.scripts || []) if (s.duration > 15) long.push([e.startTime, `${s.sourceFunctionName || s.invoker || "?"} ${String(s.sourceURL || "").split("?")[0].split("/").pop()}`.slice(0, 60), s.duration]); long.push([e.startTime, "(layout and paint)", Math.max(0, e.startTime + e.duration - (e.renderStart || e.startTime + e.duration)) - (e.scripts || []).filter((s) => s.startTime >= e.renderStart).reduce((m, s) => m + s.duration, 0)]); if (long.length > 600) long.splice(0, 200); });

  // ---------- what the game is doing ----------
  /** The battle hands itself over once as it opens (make.mjs puts the call in): `state()` a short line of what is going on. */
  function join(state, parts) { game = state; note("battle", "opens"); wrap(parts); }
  function stateNow() { let s = ""; try { s = game ? game() : ""; } catch { s = "?"; } if (!s) s = (location.hash || "").replace(/[^#/a-z-].*$/, "").slice(0, 24); if (document.getElementsByClassName("rv-show").length) s += " card"; return s; }
  const heap = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0);

  // ---------- slow spells ----------
  /** What is counted from one line to the next; single long frames (HITCH ms and more) too, each with what the game was doing. */
  function none(from) { return { from, frames: 0, slow: 0, ms: 0, worst: 0, spells: 0 }; }
  const HITCH = 150, EVERY = 180000;
  let spell = null, sum = none(0), hitches = [], first = true, power = "";
  const send = (o) => { try { fetch("/lag", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, at: Math.round(now() / 1000), ...o }) }).catch(() => {}); } catch { /* never in the game's way */ } };
  /** Of the last `ms`: how much was slow frames, all of it, the page's own work, the longest. */
  function back(ms) { let all = 0, slow = 0, own = 0, worst = 0, c = 0; for (let k = n - 1; k >= 0 && k > n - N && all < ms; k--) { const d = len[k % N]; all += d; own += work[k % N]; c++; if (d > SLOW) slow += d; if (d > worst) worst = d; } return { all, slow, own, worst, c }; }
  function begin(t) { const b = back(1000), before = back(12000); spell = { t: t - b.all, n: n - b.c, spans: ring[0] || taken(), put: calls.put.slice(), get: calls.get.slice(), usual: r1((before.all - b.all) / Math.max(1, before.c - b.c)), usualWork: r1((before.own - b.own) / Math.max(1, before.c - b.c)), heap: heap(), canvas: canvasSum() }; }
  function finish(t) {
    const s = spell; spell = null; let all = 0, slow = 0, own = 0, worst = 0, c = 0; for (let k = Math.max(s.n, n - N + 1); k < n; k++) { const d = len[k % N]; all += d; own += work[k % N]; c++; if (d > SLOW) slow++; if (d > worst) worst = d; }
    const inIt = (q) => q[0] >= s.t - 1500 && q[0] <= t, group = (l, key, val) => { const o = {}; for (const q of l) { const k = key(q); (o[k] = o[k] || [0, 0])[0]++; o[k][1] += val(q); } return Object.entries(o).sort((a, b) => b[1][1] - a[1][1] || b[1][0] - a[1][0]).slice(0, 10).map(([k, v]) => `${k} x${v[0]} ${Math.round(v[1])}`); };
    const parts = [...span].map(([k, v]) => { const w = s.spans.get(k) || [0, 0, 0]; return [k, v[0] - w[0], v[1] - w[1]]; }).filter((q) => q[1] > 5).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, ms, x]) => `${k} ${Math.round(ms)} ms x${x}`);
    sum.spells++;
    send({ kind: "slow spell", began: r1(s.t / 1000), secs: r1(all / 1000), frames: c, slow, worst: Math.round(worst), ownWork: Math.round(own), usual: s.usual, usualWork: s.usualWork, parts, states: states.filter((q) => q[0] >= s.t - 1500 && q[0] <= t).map((q) => q[1]).filter((q, i, l) => q !== l[i - 1]).slice(0, 14), notes: group(notes.filter(inIt), (q) => `${q[1]} ${q[2]}`, (q) => q[3]), long: group(long.filter(inIt), (q) => q[1], (q) => q[2]), put: [calls.put[0] - s.put[0], Math.round((calls.put[1] - s.put[1]) / 1000)], get: [calls.get[0] - s.get[0], Math.round((calls.get[1] - s.get[1]) / 1000)], heap: [s.heap, heap()], canvases: [s.canvas, canvasSum()], power });
  }
  const ring = []; let lastState = 0, lastRing = 0, calmFor = 0;
  function each(t) {
    raf(each);
    const d = last ? t - last : 0, own = busy; busy = 0; last = t;
    if (!d || document.hidden || t - hidden < 1500) return;
    len[n % N] = d; work[n % N] = own; n++; sum.frames++; if (d > SLOW) { sum.slow++; sum.ms += d; } if (d > sum.worst) sum.worst = d;
    if (t - lastState > STEP) { lastState = t; states.push([t, stateNow()]); if (states.length > KEEP) states.splice(0, 100); }
    if (t - lastRing > 1000) { lastRing = t; if (!spell) { ring.push(taken()); if (ring.length > 2) ring.shift(); } }
    if (d > SLOW || spell) { // (a spell: half of a whole second in slow frames; over when a second goes by with hardly any)
      const b = back(1000);
      if (!spell && b.slow >= 500 && b.all >= 900) { begin(t); calmFor = 0; }
      else if (spell) { calmFor = b.slow < 150 ? calmFor + d : 0; if (calmFor > 300 || t - spell.t > 30000) finish(t); }
    }
    if (d >= HITCH) hitches.push([t, d]);
    if (!sum.from) sum.from = t; else if (t - sum.from > (first ? 30000 : EVERY)) soFar("so far"); // (the first line after half a minute: with it in the log, no other line means no slow spell)
  }
  /** A line without a slow spell: how it has gone since the last one. Also sent as the page is left, so a short visit leaves one too. */
  function soFar(kind) {
    const at = now(); if (sum.frames < 30) return; first = false;
    const what = (t, d) => { const l = long.filter((q) => q[0] + q[2] > t - d - 60 && q[0] < t + 20).sort((a, b) => b[2] - a[2])[0]; return l ? ` ${l[1]}` : ""; }, st = (t) => { const q = states.filter((q) => q[0] <= t).at(-1); return q ? q[1] : ""; };
    send({ kind, secs: Math.round((at - sum.from) / 1000), frames: sum.frames, slow: sum.slow, slowSecs: r1(sum.ms / 1000), worst: Math.round(sum.worst), spells: sum.spells, hitches: hitches.length, longest: hitches.sort((a, b) => b[1] - a[1]).slice(0, 6).map(([t, d]) => `${Math.round(d)} ms at ${r1(t / 1000)}, ${st(t)}${what(t, d)}`), heap: heap(), canvases: canvasSum(), state: stateNow(), power });
    sum = none(at); hitches = [];
  }
  // ---------- presses that do nothing ----------
  // (Chris, 2026-12-30, in El Testigo's fight: "I got completely frozen, like unable to move or do any of my attacks for a
  // while". Two presses on the picture or the cards and DEAD ms without the creature moving or doing anything: one line with
  // everything that could be holding it, and one more when it goes on. Never what a card says.)
  const DEAD = 2000, tidy = (s) => String(s || "").replace(/[^\w .:+/()'-]/g, "").slice(0, 120); let ask = null, dead = null;
  const answers = (f) => { ask = f; dead = null; }, look = () => { try { return ask && ask(); } catch (e) { return { does: "?", time: 0, held: [`look failed ${tidy(e.message)}`] }; } };
  const nameOf = (e) => (e ? `${e.tagName.toLowerCase()}.${tidy(typeof e.className === "string" ? e.className : "").replace(/ +/g, ".")}` : "").slice(0, 60);
  /** What lies over the fight and takes taps, by the names of its parts, and what is under the finger. */
  const over = (x, y) => [`under the finger ${nameOf(document.elementFromPoint(x, y))}`, ...[...document.body.children].filter((e) => { if (e.classList.contains("live-wrap") || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.15; }).map((e) => `over ${nameOf(e)} ${getComputedStyle(e).pointerEvents === "none" ? "lets through" : "takes taps"} ${getComputedStyle(e).opacity}`)].slice(0, 6);
  addEventListener("pointerdown", (e) => {
    const s = ask && look(); if (!s) return;
    if (!(e.target.closest && e.target.closest(".live-wrap")) && !dead) return;
    if (!dead) dead = { t: now(), does: s.does, time: s.time, n: 0, told: false };
    dead.n++; dead.x = e.clientX; dead.y = e.clientY;
  }, true);
  setInterval(() => {
    if (!dead || document.hidden) { if (dead && document.hidden) dead = null; return; }
    const s = look(), t = now(); if (!s) { dead = null; return; }
    if (s.does !== dead.does) { if (dead.told) send({ kind: "goes on", after: r1((t - dead.t) / 1000), presses: dead.n, gameTime: r1(s.time - dead.time), state: stateNow() }); dead = null; return; }
    if (!dead.told && dead.n > 1 && t - dead.t > DEAD) { dead.told = true; send({ kind: "no answer", secs: r1((t - dead.t) / 1000), presses: dead.n, gameTime: r1(s.time - dead.time), held: s.held, over: over(dead.x, dead.y), states: states.filter((q) => q[0] > t - 20000).map((q) => q[1]).filter((q, i, l) => q !== l[i - 1]).slice(-10), faults: [...faults].map(([k, c]) => `${k} x${c}`).slice(0, 5), power }); }
  }, 200);
  // Errors: each different one once, and how often it has come when it is told.
  const faults = new Map();
  function fault(err, where) { const at = String((err && err.stack) || "").match(/([\w-]+\.js)[^:\s]*:(\d+)/), k = `${where} ${tidy(err && err.message ? err.message : err)}${at ? ` ${at[1]}:${at[2]}` : ""}`, c = (faults.get(k) || 0) + 1; if (c === 1 && faults.size > 20) return; faults.set(k, c); if (c === 1 || c === 100) send({ kind: "error", what: k, times: c, state: stateNow() }); }
  addEventListener("error", (e) => { if (e.error) fault(e.error, "page"); });
  addEventListener("unhandledrejection", (e) => fault(e.reason, "promise"));

  raf(each);
  document.addEventListener("visibilitychange", () => { if (document.hidden) soFar("left"); hidden = now(); last = 0; spell = null; note("page", document.hidden ? "hidden" : "shown"); });
  if (navigator.getBattery) navigator.getBattery().then((b) => { const f = () => { power = `${Math.round(b.level * 100)}%${b.charging ? " charging" : ""}`; }; f(); b.addEventListener("levelchange", f); b.addEventListener("chargingchange", f); }).catch(() => {});
  addEventListener("load", () => setTimeout(() => send({ kind: "start", screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory || 0 }), 3000));
  window.__lag = { join, note, wrap, send, answers, fault, look, get spell() { return !!spell; } };
})();
