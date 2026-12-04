// Class guests (prototype "class_start"; supabase/v24-dli-class-content.sql; the owner's answers 20-33 and 42 B).
// A teacher turns on "Let guests join"; the class code as a web address, learntamkeen.com/join/CODE, opens the web
// app straight into that classroom: no account, no sign-in, no popups, no age question (21 B, the owner's own
// exception to 16+). The server makes the visitor a guest of that class only, with a random name ("Guest Falcon 12",
// which they can roll again, 22 B), and hands this browser a secret pass. Only the pass's hash is kept online, and
// it opens that one class's classroom as a student sees it, nothing else (guests are not Supabase users at all).
// What a guest saves for later stays in this browser (24 A). The link off stops new guests; those in stay until
// the teacher removes them (25 C). Limits online (30 B): 60 a class, 20 new an hour.
// The page is mobile/src/js/guestpage.js (web app only); the shared classroom view components/classroomview.js.

import { guestSb } from "./social.js";
import { cleanRoom } from "./dliweeks.js";

export const GUEST_KEY = "tamkeenGuest"; // { pass, code, guest: { id, name }, class: { id, name, language } }
const CLASS_BUCKET = "dli-class";
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LANGS = ["ar", "zh", "fa", "fr", "ko", "ru", "es"];
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* storage off */ } };
const text = (v, n) => String(v ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);

/** The class code in a guest link's address (#/join/CODE, as 404.html forwards /join/CODE), or "". */
export function codeFromHash(hash) {
  const m = /^#\/join\/([A-Za-z0-9-]{6,9})(?:[/?].*)?$/.exec(String(hash || ""));
  const c = m ? m[1].replace(/-/g, "").toUpperCase() : "";
  return /^[A-Z2-9]{6}$/.test(c) ? c : "";
}

/** What the server answered on joining, made safe: { pass, code, guest, class } or null. */
export function cleanGuestCard(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const g = r.guest || {}, c = r.class || {};
  const card = {
    pass: /^[0-9a-f]{64}$/.test(String(r.pass || "")) ? String(r.pass) : "",
    code: /^[A-Z2-9]{6}$/.test(String(r.code || "")) ? String(r.code) : "",
    guest: { id: ID.test(String(g.id || "")) ? String(g.id) : "", name: text(g.name, 40) },
    class: { id: ID.test(String(c.id || "")) ? String(c.id) : "", name: text(c.name, 60), language: LANGS.includes(c.language) ? c.language : "" },
  };
  return card.guest.id && card.guest.name && card.class.id ? card : null;
}

/** This browser's guest pass and who it is, or null. */
export function guestCard() {
  try {
    const c = cleanGuestCard(JSON.parse(read(GUEST_KEY) || "null"));
    return c && c.pass ? c : null;
  } catch { return null; }
}
const keep = (card) => write(GUEST_KEY, card ? JSON.stringify(card) : null);

const MESSAGES = {
  closed: "This class isn't letting guests in right now. Ask your teacher to turn on the guest link.",
  full: "This class has as many guests as it can take (60).",
  busy: "Many guests joined this class in the last hour. Try again in a little while.",
  wait: "Too many codes that didn't work from here today. Try again tomorrow.",
  no: "That class link doesn't work. Check it with your teacher.",
  gone: "Your teacher removed you from this class.",
};
export const guestProblem = (status) => MESSAGES[status] || "";

async function rpc(name, args) {
  let res;
  try { res = await (await guestSb()).rpc(name, args); } catch (e) {
    const err = new Error("Couldn't reach the class. Check your internet and try again.");
    err.offline = true;
    throw err;
  }
  if (res.error) {
    const msg = String(res.error.message || "");
    const err = new Error(/dli_guest_gone/.test(msg) ? MESSAGES.gone
      : /could not find the function|schema cache/i.test(msg) ? "Class guests aren't switched on yet." : "That didn't work. Try again in a moment.");
    err.gone = /dli_guest_gone/.test(msg);
    err.notReady = /could not find the function|schema cache/i.test(msg);
    throw err;
  }
  return res.data;
}

/** Open the guest link of class `code`. Resolves to { status, card }: "joined" (this browser keeps the pass), or
 *  why not ("closed", "full", "busy", "wait", "no"). A browser that is a guest of that class already stays one. */
export async function joinAsGuest(code) {
  const had = guestCard();
  if (had && had.code === code) {
    const r = await guestMe();
    if (r.status === "joined") return { status: "joined", card: guestCard() };
  }
  const raw = await rpc("dli_guest_join", { code });
  const status = /^[a-z_]{1,20}$/.test(String(raw && raw.status)) ? raw.status : "no";
  if (status !== "joined") return { status, card: null };
  const card = cleanGuestCard({ ...raw, code });
  if (!card || !card.pass) return { status: "no", card: null };
  keep(card);
  return { status, card };
}

/** Is this browser still a guest? { status: "joined" } (its name and class brought up to date) or "gone" (the pass
 *  is forgotten: the teacher removed them). */
export async function guestMe() {
  const had = guestCard();
  if (!had) return { status: "gone" };
  const raw = await rpc("dli_guest_me", { pass: had.pass });
  if (!raw || raw.status !== "joined") { keep(null); return { status: "gone" }; }
  const card = cleanGuestCard({ ...raw, pass: had.pass, code: had.code });
  if (card) keep(card);
  return { status: "joined", card: card || had };
}

/** Roll a new random name (22 B). Resolves to it. */
export async function guestRename() {
  const had = guestCard();
  if (!had) throw new Error(MESSAGES.gone);
  const name = text(await rpc("dli_guest_rename", { pass: had.pass }), 40);
  if (name) keep({ ...had, guest: { ...had.guest, name } });
  return name;
}

/** The guest's classroom, as a student of the class sees it (dliweeks.js cleanRoom). */
export async function guestClassroom() {
  const had = guestCard();
  if (!had) throw Object.assign(new Error(MESSAGES.gone), { gone: true });
  try { return cleanRoom(await rpc("dli_guest_classroom", { pass: had.pass })); } catch (e) {
    if (e.gone) keep(null);
    throw e;
  }
}

/** The words that came with a classroom item (a gzipped Blob), when it is open to the class; null otherwise. */
export async function guestFile(path) {
  if (!path || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.gz$/.test(path)) return null;
  const { data, error } = await (await guestSb()).storage.from(CLASS_BUCKET).download(path);
  return error ? null : data;
}

/** Leave the class for good: the pass stops working and this browser forgets it. */
export async function leaveAsGuest() {
  const had = guestCard();
  if (had) { try { await rpc("dli_guest_leave", { pass: had.pass }); } catch { /* forgotten here anyway */ } }
  keep(null);
}
