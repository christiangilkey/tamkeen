// Run with: node --test tests/js/
// "Couldn't tell which Instagram account is signed in" (the owner, 2026-12-09, v0.90.0): both apps asked one
// address of Instagram's site who is signed in (/api/v1/accounts/edit/web_form_data/), and Instagram has been
// retiring its old /api/v1/ addresses a few accounts at a time. The computer's Instagram window
// (web/js/instagram-worker.js whoAmI) and the phone's (mobile/src/js/instagram-phone.js whoami) now try several
// ways, all of them reading only what the signed-in page itself is shown. Tried here against a pretend page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const COMPUTER = readFileSync(new URL("../../web/js/instagram-worker.js", import.meta.url), "utf8");
const PHONE = readFileSync(new URL("../../mobile/src/js/instagram-phone.js", import.meta.url), "utf8");
const GONE = "<!DOCTYPE html><html>the home page</html>"; // what a retired address answers now

function el(attrs = {}, { inside = [], img = false, text = "" } = {}) {
  return {
    textContent: text,
    getAttribute: (n) => (n in attrs ? attrs[n] : null),
    closest: (sel) => (inside.some((tag) => sel.includes(tag)) ? {} : null),
    querySelector: (sel) => (sel === "img" && img ? {} : null),
  };
}

/** A pretend page of instagram.com: its cookie, its own data, its links, and what each address answers. */
function page(source, { cookie = "", data = [], links = [], answers = {} } = {}) {
  const asked = [];
  const document = {
    cookie,
    querySelectorAll: (sel) => (sel.startsWith("script") ? data.map((text) => el({}, { text })) : sel === "a[href]" ? links : []),
    querySelector: () => null,
  };
  const fetch = (path) => {
    asked.push(path);
    const key = Object.keys(answers).find((k) => path.startsWith(k));
    const body = key ? answers[key] : GONE;
    return Promise.resolve({ ok: true, status: 200, headers: { get: () => "text/html" },
      json: () => Promise.resolve().then(() => (typeof body === "string" ? JSON.parse(body) : body)),
      text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), clone() { return this; } });
  };
  const win = { document, fetch, location: { hostname: "www.instagram.com", pathname: "/" }, XMLHttpRequest: function () {},
    BigInt, Promise, JSON, Math, Number, String, Error, RegExp, Object, encodeURIComponent };
  win.XMLHttpRequest.prototype = { send() {} };
  win.window = win;
  win.top = win;
  vm.runInNewContext(source, win);
  return { win, asked };
}

const computer = async (setup) => {
  const p = page(COMPUTER, setup);
  return { name: await p.win.__tkReels.whoAmI(), id: p.win.__tkReels.userId(), asked: p.asked };
};
const phone = async (setup) => {
  const p = page(PHONE, setup);
  p.win.__tkIg(1, "whoami");
  for (let i = 0; i < 50 && !JSON.parse(p.win.__tkReelState()).done; i++) await new Promise((r) => setImmediate(r));
  return { name: JSON.parse(p.win.__tkReelState()).result.username, asked: p.asked };
};

// The page's own data, as Instagram writes it into <script type="application/json">: the signed-in person
// (number 4242) somewhere among other people (a creator whose post is on the page).
const PAGE_DATA = [
  JSON.stringify({ require: [["PolarisViewer", [], { data: { id: "4242", username: "learner", full_name: "L" } }],
                             ["Post", [], { owner: { id: "777", username: "some.creator" } }]] }),
];
const ADDRESSES = ["/api/v1/accounts/edit/web_form_data/", "/api/v1/users/4242/info/"];

for (const [where, ask] of [["computer", computer], ["phone", phone]]) {
  test(`${where}: the name is read from the page itself, without asking the site`, async () => {
    const r = await ask({ cookie: "csrftoken=abc; ds_user_id=4242; mid=x", data: PAGE_DATA });
    assert.equal(r.name, "learner");
    assert.deepEqual(r.asked, [], "no request when the page already says");
  });

  test(`${where}: the old address still works where Instagram hasn't retired it`, async () => {
    const r = await ask({ cookie: "ds_user_id=4242", answers: { [ADDRESSES[0]]: { form_data: { username: "learner" } } } });
    assert.equal(r.name, "learner");
  });

  test(`${where}: with the old address gone, the person's own page details are asked by their number`, async () => {
    const r = await ask({ cookie: "ds_user_id=4242", answers: { [ADDRESSES[1]]: { user: { pk: "4242", username: "learner" } } } });
    assert.equal(r.name, "learner");
    assert.deepEqual(r.asked, ADDRESSES);
  });

  test(`${where}: with every address gone, the page's one Profile link says`, async () => {
    const links = [
      el({ href: "/learner/" }, { img: true }),                          // the Profile tab: a picture, outside the posts
      el({ href: "/explore/" }, { img: true }),                          // not a person
      el({ href: "/some.creator/" }, { img: true, inside: ["article"] }), // a post's maker
      el({ href: "/another/" }, { inside: ["main"] }),
      el({ href: "/plain.text/" }),                                      // no picture
    ];
    assert.equal((await ask({ cookie: "ds_user_id=4242", links })).name, "learner");
    links.push(el({ href: "/someone.else/" }, { img: true }));
    assert.equal((await ask({ cookie: "ds_user_id=4242", links })).name, "", "two candidates: no guess");
  });

  test(`${where}: another person's number on the page is never taken for the signed-in one`, async () => {
    // Number 42 is signed in; only 4242 (someone else) is described on the page.
    assert.equal((await ask({ cookie: "ds_user_id=42", data: PAGE_DATA })).name, "");
    assert.equal((await ask({ cookie: "ds_user_id=777", data: PAGE_DATA })).name, "some.creator", "(their own page data)");
  });

  test(`${where}: nobody signed in, nothing to say`, async () => {
    const r = await ask({});
    assert.equal(r.name, "");
    assert.deepEqual(r.asked, [ADDRESSES[0]], "no number, so the second address isn't asked");
  });
}

test("computer: the window says the signed-in number, for remembering the name", async () => {
  assert.equal((await computer({ cookie: "a=1; ds_user_id=4242" })).id, "4242");
  assert.equal((await computer({ cookie: "a=1" })).id, "");
});
