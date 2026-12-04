// The online part of live raid bosses (prototype "raid_live"): the calls to supabase/v23-raid-live.sql, and what they
// answer, checked before use (usernames cut to size, ids as ids, numbers in range). No page code here.

import { BOSSES } from "./game/data.js";
import { RAID_BOSSES, RAID_MAX } from "./game/raid.js";

export const POLL_MS = 3000;   // while in a raid, ask this often (the server gives up a place after 12 s of silence)

const missing = (code, msg) => code === "PGRST202" || code === "42883" || /could not find the function/i.test(msg);
const isId = (v) => typeof v === "string" && /^[0-9a-f-]{8,64}$/i.test(v);
const name = (v) => (typeof v === "string" ? v.slice(0, 20) : "");
const BOSS_IDS = new Set([...BOSSES.map((b) => b.id), ...Object.keys(RAID_BOSSES)]);

/** A plain message for what went wrong; `notReady` when the SQL file hasn't been run yet. */
export function raidError(error) {
  const msg = String((error && error.message) || "");
  const code = String((error && error.code) || "");
  const e = new Error(missing(code, msg) ? "Raids aren't switched on yet."
    : /Not signed in|JWT/i.test(msg) ? "Sign in to Friends first to join raids."
    : /daily_limit/.test(msg) ? "That's enough raids for today. Try again tomorrow."
    : /raid_gone/.test(msg) ? "That raid has already started or ended."
    : /raid_full/.test(msg) ? "That raid is full."
    : /raid_not_allowed/.test(msg) ? "You can only join raids of your friends and guild-mates."
    : /raid_too_few/.test(msg) ? "At least two players are needed to start."
    : code === "offline" || /fetch|network|Failed to/i.test(msg) ? "Couldn't reach the online service. Check your internet connection."
    : "That didn't work. Try again in a moment.");
  e.notReady = missing(code, msg);
  return e;
}

let client = null; // (tests put a stand-in here)
export function useClient(c) { client = c; }
async function rpc(fn, args) {
  let res;
  try { res = await (client || (await (await import("./social.js")).sb())).rpc(fn, args); } catch { throw raidError({ code: "offline" }); }
  if (res.error) throw raidError(res.error);
  return res.data;
}

/** A raid as the server shows it to a member, checked: {raid, state, boss, week, seed, opener, host, players, outcome,
 *  age, members: [{id, username, me, said}]} or {state: "gone"}. */
export function readRaid(x) {
  const o = x && typeof x === "object" ? x : {};
  if (!isId(o.raid) || !BOSS_IDS.has(o.boss)) return { state: "gone" };
  const members = (Array.isArray(o.members) ? o.members : []).filter((m) => m && isId(m.id)).slice(0, RAID_MAX)
    .map((m) => ({ id: m.id, username: name(m.username), me: m.me === true, said: ["won", "lost", "quit", "broken"].includes(m.said) ? m.said : null }));
  return {
    raid: o.raid, state: ["open", "started", "settled", "closed"].includes(o.state) ? o.state : "gone", boss: o.boss,
    week: Math.floor(Number(o.week) || 0), seed: (Math.floor(Number(o.seed) || 1) >>> 0) || 1, opener: isId(o.opener) ? o.opener : null, host: o.host === true,
    players: Math.max(0, Math.min(RAID_MAX, Math.floor(Number(o.players) || 0))), outcome: ["won", "lost", "void"].includes(o.outcome) ? o.outcome : null,
    age: Math.max(0, Number(o.age) || 0), members,
  };
}
/** Raids I may join: [{raid, boss, opener (username), members: [usernames], age}]. */
export function readInvites(x) {
  return (Array.isArray(x) ? x : []).filter((o) => o && isId(o.raid) && BOSS_IDS.has(o.boss)).slice(0, 20)
    .map((o) => ({ raid: o.raid, boss: o.boss, opener: name(o.opener), members: (Array.isArray(o.members) ? o.members : []).slice(0, RAID_MAX).map(name), age: Math.max(0, Number(o.age) || 0) }));
}
/** This week, on Home: {mine, beaten: [usernames], open}. */
export function readWeek(x) {
  const o = x && typeof x === "object" ? x : {};
  return { mine: o.mine === true, beaten: (Array.isArray(o.beaten) ? o.beaten : []).slice(0, 50).map(name).filter(Boolean), open: Math.max(0, Math.min(99, Math.floor(Number(o.open) || 0))) };
}

export const open = async (boss, week) => readRaid(await rpc("raid_open", { boss, week }));
export const invites = async () => readInvites(await rpc("raid_invites", {}));
export const join = async (raid) => readRaid(await rpc("raid_join", { raid }));
export const poll = async (raid) => readRaid(await rpc("raid_poll", { raid }));
export const start = async (raid) => readRaid(await rpc("raid_start", { raid }));
export const leave = (raid) => rpc("raid_leave", { raid });
export const report = async (raid, said) => readRaid(await rpc("raid_report", { raid, said }));
export const week = async (n) => readWeek(await rpc("raid_week", { week: n }));
