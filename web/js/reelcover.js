// A small copy of each saved reel's cover picture, kept on the reel itself (its `image`), so the Library, the
// Reels page and the reel player show the reel instead of a grey box (the owner, 2026-12-11: "lets add that").
// Instagram's picture addresses stop working after a while and its picture servers won't show pictures inside
// other pages, so the picture itself is kept, not its address: the still Instagram's own embed page shows for the
// reel, shrunk to the size the Library shows it at.
//
// The same on every version. The page asks its backend (app/api/reels.py on the computer, mobile/src/js/backend.js
// on the phones and in the web app) for reels without a cover, for each one's picture as Instagram has it
// (each version fetches it its own way: the computer's server, the phone's own web requests, the web app's
// go-between server), shrinks it here, and stores it. New reels and reels saved before this existed alike,
// a few at a time and quietly; one that fails is tried once more days later, then left with the grey box.

/** The largest cover: 135 x 240 (a reel's 9:16, about twice the size the Library card shows it at) ... */
export const COVER_LONG = 240;
export const COVER_SHORT = 135;
/** ... and at most this many characters as a data: address (about 11 KB of picture), so that hundreds of reels
 *  add little to what each device syncs. The backends refuse anything bigger, or not a JPEG. */
export const COVER_MAX = 16000;
const COVER = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

/** Whether `s` is a cover as kept on a reel. */
export const isCover = (s) => typeof s === "string" && s.length <= COVER_MAX && COVER.test(s);

/** The width and height a picture of `w` x `h` is shrunk to (never made bigger). */
export function coverSize(w, h, scale = 1) {
  if (!(w > 0 && h > 0)) return [0, 0];
  const [long, short] = w >= h ? [w, h] : [h, w];
  const k = Math.min(1, COVER_LONG / long, COVER_SHORT / short) * scale;
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}

/** A picture (a data: address) as a cover, or "" if it can't be read or made small enough. */
export async function shrinkCover(src) {
  const img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error("not a picture")); img.src = src; });
  const canvas = document.createElement("canvas");
  for (const [scale, quality] of [[1, 0.62], [1, 0.45], [0.75, 0.45], [0.55, 0.4]]) {
    const [w, hgt] = coverSize(img.naturalWidth, img.naturalHeight, scale);
    if (!w) return "";
    canvas.width = w;
    canvas.height = hgt;
    const g = canvas.getContext("2d");
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, hgt); // (a picture with see-through parts gets black behind it, as in the player)
    g.drawImage(img, 0, 0, w, hgt);
    const out = canvas.toDataURL("image/jpeg", quality);
    if (isCover(out)) return out;
  }
  return "";
}

// Which reels were tried and failed: {code: [times, last tried (ms)]}, on this device. A reel is tried at most twice,
// the second time at least TRY_AGAIN_DAYS later (Instagram may have been unreachable, or the reel briefly hidden).
const TRIED_KEY = "tk-reel-covers-tried";
const TRY_AGAIN_DAYS = 3;
const PER_ROUND = 6;      // reels looked at in one round
const ROUND_MINUTES = 3;  // how often a round starts while the app is open and showing
function tried() {
  try { const t = JSON.parse(localStorage.getItem(TRIED_KEY) || "{}"); return t && typeof t === "object" ? t : {}; } catch { return {}; }
}
function noteTried(t) {
  const codes = Object.keys(t);
  for (const c of codes.slice(0, Math.max(0, codes.length - 2000))) delete t[c]; // (kept small: the oldest go first)
  try { localStorage.setItem(TRIED_KEY, JSON.stringify(t)); } catch { /* storage full: try again later */ }
}
/** Whether a reel that failed before should be tried now. */
export function dueAgain(entry, now = Date.now()) {
  if (!Array.isArray(entry)) return true;
  const [times, last] = entry;
  return times < 2 && now - (Number(last) || 0) >= TRY_AGAIN_DAYS * 86400000;
}

let running = null;
/** One quiet round: up to PER_ROUND reels without a cover get one. `api` is the app's (api(path, {method, body})).
 *  Resolves to how many covers were added. Never throws. `shrink` is for tests. */
export function fillReelCovers(api, { shrink = shrinkCover, now = () => Date.now() } = {}) {
  if (running) return running;
  running = (async () => {
    let added = 0;
    try {
      const missing = await api("/reels/covers/missing");
      const t = tried();
      const todo = (Array.isArray(missing) ? missing : []).filter((r) => r && r.code && dueAgain(t[r.code], now())).slice(0, PER_ROUND);
      let unreachable = 0;
      for (const r of todo) {
        let cover = "";
        let reached = true;
        try {
          const got = await api(`/reels/cover-source/${encodeURIComponent(r.code)}`);
          cover = got && got.src ? await shrink(got.src) : "";
        } catch {
          reached = false;
        }
        if (cover) {
          try { await api(`/reels/${encodeURIComponent(r.id)}/cover`, { method: "PUT", body: { image: cover } }); added++; delete t[r.code]; }
          catch { /* not kept this time; the next round tries again */ }
        } else {
          const before = Array.isArray(t[r.code]) ? t[r.code][0] : 0;
          t[r.code] = [before + 1, now()];
          if (!reached && ++unreachable >= 2) break; // offline, or Instagram is refusing just now: later
        }
      }
      noteTried(t);
    } catch { /* the backend couldn't list them: later */ }
    return added;
  })().finally(() => { running = null; });
  return running;
}

/** Start the quiet rounds: one soon after opening, then every few minutes while the app is showing. */
export function startReelCovers(api) {
  const round = () => { if (document.visibilityState !== "hidden" && navigator.onLine !== false) fillReelCovers(api); };
  setTimeout(round, 15000);
  setInterval(round, ROUND_MINUTES * 60000);
}
