// The web app's Drive pass renewed in a hidden frame, and the first screen no longer waits for Google (the main chat,
// 2026-12-05: the owner's "When I first open the web app, it takes forever to load"; with the pass run out the app
// went to Google's page and back before showing anything, loading twice: 3.2 s to the first screen instead of 1.2 at
// a phone's fast 4G, 6.3 instead of 1.2 at slow 4G; notes game-freeze/renewtest.py).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { frameFailedLately, frameUrl, readAnswer, renewInFrame } from "../../mobile/src/js/webpass.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

function memory() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

/** A page with one place for frames, and its messages. */
function page() {
  const listeners = new Set();
  const frames = [];
  const win = {
    location: { origin: "https://learntamkeen.com", pathname: "/app/" },
    addEventListener: (type, f) => { if (type === "message") listeners.add(f); },
    removeEventListener: (type, f) => listeners.delete(f),
    send: (e) => { for (const f of [...listeners]) f(e); },
    listeners,
  };
  const doc = {
    createElement: () => {
      const el = { style: {}, setAttribute() {}, contentWindow: { frame: true }, removed: false };
      el.remove = () => { el.removed = true; };
      return el;
    },
    body: { append: (el) => frames.push(el) },
  };
  return { win, doc, frames };
}

test("Google's answer is read from the address, and the question asks for nothing on screen", () => {
  assert.deepEqual(readAnswer("#access_token=abc&expires_in=3599&scope=openid%20x&state=s1"), { token: "abc", expiresIn: "3599", scope: "openid x", error: "", state: "s1" });
  assert.equal(readAnswer("#error=interaction_required&state=s1").error, "interaction_required");
  const u = new URL(frameUrl({ clientId: "id", email: "a@b.c", redirect: "https://learntamkeen.com/app/", scope: "openid email d", state: "s" }));
  assert.equal(u.origin + u.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(u.searchParams.get("prompt"), "none", "never a sign-in or consent screen in the hidden frame");
  assert.equal(u.searchParams.get("response_type"), "token");
  assert.equal(u.searchParams.get("login_hint"), "a@b.c", "the account it had");
  assert.equal(u.searchParams.get("redirect_uri"), "https://learntamkeen.com/app/", "the app's own address, already allowed in Google Cloud");
  assert.equal(u.searchParams.get("include_granted_scopes"), "true");
});

test("a pass from the frame made here, for this question; anything else is ignored", async () => {
  const { win, doc, frames } = page();
  const store = memory();
  const asked = renewInFrame({ clientId: "id", email: "a@b.c", scope: "openid email d", doc, win, store, wait: 2000 });
  assert.equal(frames.length, 1);
  const frame = frames[0];
  assert.equal(frame.hidden, true);
  const state = new URL(frame.src).searchParams.get("state");
  assert.match(state, /^[0-9a-f]{32}$/);
  const answer = `access_token=good&expires_in=3599&scope=openid%20email%20d&state=${state}`;
  win.send({ origin: "https://evil.example", source: frame.contentWindow, data: { tamkeenPass: answer.replace("good", "bad") } });
  win.send({ origin: win.location.origin, source: { other: true }, data: { tamkeenPass: answer.replace("good", "bad") } });
  win.send({ origin: win.location.origin, source: frame.contentWindow, data: { tamkeenPass: answer.replace(state, "0".repeat(32)) } });
  win.send({ origin: win.location.origin, source: frame.contentWindow, data: { tamkeenPass: answer } });
  assert.deepEqual(await asked, { token: "good", expiresIn: "3599", scope: "openid email d" });
  assert.equal(frame.removed, true, "the frame goes");
  assert.equal(win.listeners.size, 0);
  assert.equal(frameFailedLately(store), false);
});

test("no answer in time, or Google wanting a tap: no pass, and no frame again for half an hour", async () => {
  const { win, doc, frames } = page();
  const store = memory();
  assert.equal(await renewInFrame({ clientId: "id", scope: "d", doc, win, store, wait: 20 }), null);
  assert.equal(frames[0].removed, true);
  assert.equal(frameFailedLately(store), true);
  assert.equal(frameFailedLately(store, Date.now() + 20 * 60 * 1000), true, "not again within half an hour");
  assert.equal(frameFailedLately(store, Date.now() + 31 * 60 * 1000), false, "tried again after half an hour (2026-12-11: a day kept the reconnect button up all day)");
  assert.equal(await renewInFrame({ clientId: "id", scope: "d", doc, win, store }), null);
  assert.equal(frames.length, 1, "not tried while it failed lately");
  const p2 = page();
  const store2 = memory();
  const asked = renewInFrame({ clientId: "id", scope: "d", doc: p2.doc, win: p2.win, store: store2, wait: 2000 });
  const state = new URL(p2.frames[0].src).searchParams.get("state");
  p2.win.send({ origin: p2.win.location.origin, source: p2.frames[0].contentWindow, data: { tamkeenPass: `error=interaction_required&state=${state}` } });
  assert.equal(await asked, null);
});

test("the page's first script hands the frame's answer over and loads nothing more; the app no longer goes to Google first", () => {
  const html = read("mobile/src/index.html");
  const guard = html.indexOf("tamkeenPass");
  assert.ok(guard > 0 && guard < html.indexOf("<link"), "before anything else is asked for");
  assert.match(html, /window\.parent !== window && \/\[#&\]state=\/\.test\(location\.hash\)/);
  assert.match(html, /parent\.postMessage\(\{ tamkeenPass: location\.hash\.slice\(1\) \}, location\.origin\); \} catch \(e\) \{\} window\.stop\(\);/,
    "only to this app's own address");
  const app = read("mobile/src/js/app.js");
  const boot = app.slice(app.indexOf("async function boot()"));
  assert.ok(!/await renewQuietly\(\)/.test(boot.slice(0, boot.indexOf("route();"))), "nothing waits for Google before the first screen");
  assert.ok(!app.includes("Reconnecting to Google…"));
  assert.match(boot, /if \(!cameBack && settings\.signed_in && webPassLeft\(\) < 2 \* 60 \* 1000\) setTimeout\(renewQuietly, 1500\);/);
  // the frame first; the trip to Google's page with a change to send or at a natural moment, after half a minute, quietly
  const renew = app.slice(app.indexOf("function renewQuietly("), app.indexOf("/** The web app: sign in to Friends."));
  const at = (s) => { const i = renew.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at("await passInFrame()") < at("Date.now() - frontSince < HOP_AFTER_MS || !(moment || changeWaiting())"));
  assert.ok(at("!(moment || changeWaiting())") < at("goToGoogleSignIn({ quiet: true })"));
  assert.match(app, /const HOP_AFTER_MS = 30 \* 1000;/);
  assert.match(app, /window\.addEventListener\(PASS_EVENT, \(\) => \{ chip\.hidden = true; chip\.disabled = false; \}\);/, "the button goes when a pass came");
  assert.match(app, /webPassLeft\(\) < 60 \* 1000 && !\(await passInFrame\(\)\)/, "the refresh button tries the frame first too");
  const sync = read("mobile/src/js/sync.js");
  assert.match(sync, /export const changeWaiting = \(\) => unsent \|\| pending\.pending;/);
  assert.match(sync, /unsent = unsent \|\| sending; \/\/ not sent after all/);
});

test("the Reconnect Google button shows only when Google has said a tap is needed (the owner, 2026-12-11)", () => {
  const app = read("mobile/src/js/app.js");
  const at = app.indexOf("window.addEventListener(RECONNECT_EVENT, () => {");
  const body = app.slice(at, app.indexOf("});\n    });", at));
  const gate = body.indexOf("if (how || !quietFailedLately()) return;");
  assert.ok(gate > 0 && gate < body.indexOf("chip.hidden = false;"), "a pass that ran out is renewed quietly, not a button");
  // the trip happens at natural moments: a page change and the reviewer closing, once the pass has run out
  assert.match(app, /setTimeout\(\(\) => renewQuietly\(\{ moment: true \}\), 400\)/);
  assert.match(app, /window\.addEventListener\("tamkeen:review-closed", \(\) => \{ if \(!chip\.hidden \|\| webPassLeft\(\) < 2 \* 60 \* 1000\) setTimeout\(\(\) => renewQuietly\(\{ moment: true \}\), 400\); \}\);/);
  // only Google's own "no" (the quiet trip coming back with an error) marks a tap as needed
  assert.match(app, /if \(quiet && \(answer\.get\("error"\) \|\| answer\.get\("state"\) !== kept\.state\)\) \{ quietFailed\(\); return; \}/);
});
