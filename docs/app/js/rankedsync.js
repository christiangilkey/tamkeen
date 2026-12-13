// Ranked battles (prototype "ranked"), the online part: my rating, the queue, reporting how a match ended, the
// leaderboard. The rules and every sum that moves points are in supabase/v18-ranked.sql (the server decides; a
// device only says what it saw), the same sums for showing in game/ranked.js, the screens in game/ranked-ui.js.
// Shared by the computer, the phones and the web app. Until the owner runs v18-ranked.sql every call fails with
// `notReady` and the screens say "Ranked isn't switched on yet."

import { readMine, readTop } from "./game/ranked.js";
import { readChampion } from "./game/champion.js";

export const POLL_MS = 3000;   // while in the queue, ask this often (the server counts 12 s of silence as gone)

const missing = (code, msg) => code === "PGRST202" || code === "42883" || /could not find the function/i.test(msg);

/** A plain message for what went wrong; `notReady` when the SQL file hasn't been run yet. */
export function rankedError(error) {
  const msg = String((error && error.message) || "");
  const code = String((error && error.code) || "");
  const e = new Error(missing(code, msg) ? "Ranked isn't switched on yet."
    : /Not signed in|JWT/i.test(msg) ? "Sign in to Friends first to play ranked battles."
    : /daily_limit/.test(msg) ? "That's enough ranked searching for today. Try again tomorrow."
    : /ranked_guests_full/.test(msg) ? "Guest ranked battles are full for today. Sign in to Friends to keep playing, or try again tomorrow."
    : /ranked_guest_wait/.test(msg) ? "Too many new guests from here today. Try again tomorrow, or sign in to Friends."
    : /ranked_guest_gone/.test(msg) ? "Your guest pass has expired. Start again as a new guest."
    : /ranked_no_match/.test(msg) ? "That match has ended."
    : code === "offline" || /fetch|network|Failed to/i.test(msg) ? "Couldn't reach the online service. Check your internet connection."
    : "That didn't work. Try again in a moment.");
  e.notReady = missing(code, msg);
  return e;
}

let client = null; // (tests put a stand-in here; social.js is loaded only when needed, as it needs a page)
export function useClient(c) { client = c; }

async function rpc(name, args) {
  let res;
  try { res = await (client || (await (await import("./social.js")).sb())).rpc(name, args); } catch { throw rankedError({ code: "offline" }); }
  if (res.error) throw rankedError(res.error);
  return res.data;
}

/** My rating: {rating, games, wins, tier, place}. */
export async function myRating() {
  const row = await rpc("ranked_me", {});
  const place = Number(row && row.place);
  return { ...readMine(row), place: Number.isFinite(place) && place > 0 ? Math.floor(place) : null };
}

/** What the queue says, checked: {status: "waiting", waited, window} | {status: "matched", match, seed, host, me,
 *  rival: {id, username, rating, games}} | {status: "none"} | {status: "out"}. */
export function readQueue(x) {
  const o = x && typeof x === "object" ? x : {};
  if (o.status === "waiting") return { status: "waiting", waited: Math.max(0, Number(o.waited) || 0), window: o.window == null ? Infinity : Math.max(0, Number(o.window) || 0) };
  if (o.status === "matched" && typeof o.match === "string" && o.rival && typeof o.rival === "object") {
    const rival = readMine(o.rival);
    return {
      status: "matched", match: o.match, seed: Math.floor(Number(o.seed) || 1), host: o.host === true,
      me: readMine(o.me),
      rated: o.rated !== false, // (false: a signed-in player against a guest, prototype ranked_guests: no points either way)
      rival: { id: typeof o.rival.id === "string" ? o.rival.id : null, username: typeof o.rival.username === "string" ? o.rival.username.slice(0, 20) : "", rating: rival.rating, games: rival.games, tier: rival.tier,
        guest: o.rival.guest === true, guestId: o.rival.guest === true && typeof o.rival.guest_id === "string" ? o.rival.guest_id : null },
    };
  }
  return { status: o.status === "none" ? "none" : "out" };
}

export const joinQueue = async () => readQueue(await rpc("ranked_join", {}));
export const pollQueue = async () => readQueue(await rpc("ranked_poll", {}));
export const leaveQueue = () => rpc("ranked_leave", {});

/** A match's end, from my side: said = "won" | "lost" | "quit" | "broken". Answers {status: "waiting"} or
 *  {status: "settled", outcome: "won" | "lost" | "void", change, rating}. */
export async function report(match, said) {
  return readResult(await rpc("ranked_report", { match, said }));
}
export const result = async (match) => readResult(await rpc("ranked_result", { match }));

export function readResult(x) {
  const o = x && typeof x === "object" ? x : {};
  if (o.status !== "settled") return { status: "waiting" };
  const change = Math.round(Number(o.change) || 0);
  return { status: "settled", outcome: ["won", "lost"].includes(o.outcome) ? o.outcome : "void", change: Math.max(-200, Math.min(200, change)), rating: readMine(o).rating, rated: o.rated !== false };
}

/** The leaderboard: [{username, rating, tier, me}]. */
export const top = async (most = 20) => readTop(await rpc("ranked_top", { most }));

// ---------- the champion in the championship hall (prototype "ranked_champion", supabase/v22-ranked-champion.sql) ----------
/** The best player I may see: {username, rating, tier, games, wins, me, team, hidden, partial} (champion.js readChampion),
 *  or null when nobody has played yet. Before v22 is run: the leaderboard's first row, just the name and rating. */
export async function champion() {
  try { return readChampion(await rpc("ranked_champion", {})); } catch (e) { if (!e.notReady) throw e; }
  const [first] = await top(1);
  return first ? readChampion(first, true) : null;
}

/** Keep my ranked team (as sent at a match: `team`, or null to leave it) and whether it may show if I'm the champion. */
export const showcase = (team, show) => rpc("ranked_showcase_set", { team: Array.isArray(team) ? team : null, show: show !== false });

// ---------- guests (prototype "ranked_guests", supabase/v27-ranked-guests.sql; the owner's picks R1-R5 A) ----------
// A guest is a secret pass kept on this device (never a Supabase user: the never-signed-in client, social.guestSb),
// with a random name ("Guest Falcon 12") and a private rating that is never on the leaderboard. Signing in carries the
// rating into the account once (claimGuest).
export const GUEST_KEY = "aps-ranked-guest";
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const guestPass = () => { const v = store() && store().getItem(GUEST_KEY); return v && /^[0-9a-f]{64}$/.test(v) ? v : null; };
const keepPass = (pass) => { try { if (pass) store().setItem(GUEST_KEY, pass); else store().removeItem(GUEST_KEY); } catch { /* private window: the guest lasts this visit */ } };

let guestClient = null; // (tests put a stand-in here)
export function useGuestClient(c) { guestClient = c; }
async function grpc(name, args) {
  let res;
  try { res = await (guestClient || (await (await import("./social.js")).guestSb())).rpc(name, args); } catch { throw rankedError({ code: "offline" }); }
  if (res.error) throw rankedError(res.error);
  return res.data;
}

/** The card of a guest: {name, rating, games, wins, tier} (readMine's numbers, and the random name). */
export function readGuest(x) {
  const o = x && typeof x === "object" ? x : {};
  return { ...readMine(o), name: typeof o.name === "string" ? o.name.slice(0, 40) : "Guest" };
}

/** This device's guest, as the server has it, or null when there is none yet (or it was deleted after 30 days). */
export async function guestMe() {
  const pass = guestPass();
  if (!pass) return null;
  const card = await grpc("ranked_guest_me", { pass });
  if (!card || card.status !== "ok") { keepPass(null); return null; }
  return readGuest(card);
}

/** A new guest for this device (its pass kept here); the card. */
export async function guestNew() {
  const card = await grpc("ranked_guest_new", {});
  keepPass(card && card.pass);
  return readGuest(card);
}

const withPass = async (name, args = {}) => {
  const pass = guestPass();
  if (!pass) throw rankedError({ message: "ranked_guest_gone" });
  try { return await grpc(name, { pass, ...args }); } catch (e) { if (/expired/.test(e.message)) keepPass(null); throw e; }
};

/** The same calls as a signed-in player's, for a guest: what findMatch and startRankedBattle use. */
export const guest = {
  joinQueue: async () => readQueue(await withPass("ranked_guest_join")),
  pollQueue: async () => readQueue(await withPass("ranked_guest_poll")),
  leaveQueue: () => withPass("ranked_guest_leave"),
  report: async (match, said) => readResult(await withPass("ranked_guest_report", { match, said })),
  result: async (match) => readResult(await withPass("ranked_guest_result", { match })),
  POLL_MS,
};

/** Signed in now with a guest pass still on this device: its rating goes into the account (once, and only while the
 *  account has no ranked battles yet; the server caps it). The pass is used up either way. Answers
 *  {status: "carried" | "kept" | "gone", rating} or null when there was no pass. */
export async function claimGuest() {
  const pass = guestPass();
  if (!pass) return null;
  const r = await rpc("ranked_guest_claim", { pass });
  keepPass(null);
  const o = r && typeof r === "object" ? r : {};
  return { status: ["carried", "kept"].includes(o.status) ? o.status : "gone", rating: readMine(o).rating };
}

/** Block a guest I met in a ranked battle: we are never paired again. */
export const blockGuest = (guestId) => rpc("ranked_block_guest", { guest: guestId });
