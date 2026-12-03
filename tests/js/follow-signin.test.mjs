// social.js followSignIn: one live channel per signed-in person, however often Supabase says SIGNED_IN (the owner,
// 2026-12-03: "Just by having Tamkeen desktop open and doin nothing the number memory usage climbs higher and higher").
// Before, two calls that overlapped both opened a channel and only one was ever closed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../../web/js/social.js", import.meta.url), "utf8");
const body = src.match(/export function followSignIn\([\s\S]*?\n}\n/)[0].replace("export ", "");

function make(userRef) {
  const currentUser = async () => { await new Promise((r) => setTimeout(r, 1)); return userRef.user; };
  return new Function("currentUser", `${body}; return followSignIn;`)(currentUser);
}

function channels() {
  const open = new Set();
  let n = 0;
  const subscribe = async () => {
    const id = ++n;
    await new Promise((r) => setTimeout(r, 5));
    open.add(id);
    return () => open.delete(id);
  };
  return { open, subscribe, made: () => n };
}

test("overlapping SIGNED_IN calls leave one channel, not two", async () => {
  const who = { user: { id: "u1" } };
  const ch = channels();
  let painted = 0;
  const watch = make(who)(ch.subscribe, () => painted++);
  await Promise.all([watch(), watch(), watch()]); // INITIAL_SESSION and SIGNED_IN together, then a focus
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(ch.open.size, 1);
  assert.equal(ch.made(), 1);
  for (let i = 0; i < 20; i++) await watch(); // SIGNED_IN on every return to the window: the channel stays
  assert.equal(ch.made(), 1);
  assert.ok(painted >= 20, "the badge is still painted each time");
});

test("signing out closes it, signing in as someone else opens one for them, even mid-subscribe", async () => {
  const who = { user: { id: "u1" } };
  const ch = channels();
  const watch = make(who)(ch.subscribe);
  const first = watch();
  await new Promise((r) => setTimeout(r, 2)); // (the first is still subscribing)
  who.user = null;
  await Promise.all([first, watch()]);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(ch.open.size, 0, "signed out: nothing left open");
  who.user = { id: "u2" };
  await watch();
  assert.equal(ch.open.size, 1);
  who.user = null;
  await watch();
  assert.equal(ch.open.size, 0);
});

test("the Friends badge and chat notifications use it", () => {
  assert.match(src, /const watch = followSignIn\(\(\) => onActivity\(paint\), paint\);/);
  const chat = readFileSync(new URL("../../web/js/chatnotify.js", import.meta.url), "utf8");
  assert.match(chat, /social\.followSignIn\(/);
  assert.doesNotMatch(chat, /off = await social\.onMessage/);
});
