// Card pictures, option B (the owner, 2026-11-29: "Card pictures B"): Wikimedia Commons as the backup when Openverse
// is down, refuses or finds nothing (web/js/cardpicture.js findPictures), with only commercial-use licences, no
// pictures of people or unsuitable ones, the right meaning through Wikidata, and "try again later" (picturebatch.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
localStorage.setItem("tamkeenPrototype", "1");

const pic = await import("../../web/js/cardpicture.js");
const batch = await import("../../web/js/picturebatch.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

/** A Commons search answer's page for one file. */
function file(id, { title = "Red apple", lic = "CC BY-SA 4.0", cats = "Apples|Featured pictures of fruit", mime = "image/jpeg", width = 2000,
                    restrictions = "", nonFree = "", artist = "<a href=\"x\">Jane Doe</a>", index = 1, desc = "" } = {}) {
  return {
    pageid: id, title: `File:${title}.jpg`, index,
    imageinfo: [{ mime, width, height: 1500, thumburl: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${id}.jpg/500px-${id}.jpg`,
                  descriptionurl: `https://commons.wikimedia.org/wiki/File:${id}.jpg`,
                  extmetadata: { LicenseShortName: { value: lic }, LicenseUrl: { value: "https://creativecommons.org/licenses/by-sa/4.0" },
                                 Artist: { value: artist }, Categories: { value: cats }, ObjectName: { value: title },
                                 Restrictions: { value: restrictions }, NonFree: { value: nonFree }, ImageDescription: { value: desc } } }],
  };
}
const answer = (pages, more = false) => ({ ok: true, status: 200, json: async () => ({ query: { pages: Object.fromEntries(pages.map((p) => [p.pageid, p])) }, ...(more ? { continue: { gsroffset: 20 } } : {}) }) });

test("Commons licences: only CC0, public domain, CC BY and CC BY-SA, with their version", () => {
  assert.deepEqual(pic.commonsLicense("CC BY-SA 4.0"), { license: "by-sa", version: "4.0" });
  assert.deepEqual(pic.commonsLicense("CC BY 2.0"), { license: "by", version: "2.0" });
  assert.deepEqual(pic.commonsLicense("CC BY-SA 2.0 fr"), { license: "by-sa", version: "2.0" });
  assert.deepEqual(pic.commonsLicense("CC0"), { license: "cc0", version: "" });
  assert.deepEqual(pic.commonsLicense("Public domain"), { license: "pdm", version: "" });
  for (const bad of ["GFDL 1.2", "CC BY-NC 3.0", "CC BY-ND 4.0", "CC BY-NC-SA 2.0", "Copyrighted free use", "", "Attribution"]) {
    assert.equal(pic.commonsLicense(bad), null, bad);
  }
});

test("a Commons file is kept with its credit; unsuitable, people, restricted or non-free files are not", () => {
  const ok = pic.commonsResult(file(7823406), "apple");
  assert.equal(ok.origin, "commons");
  assert.equal(ok.creator, "Jane Doe", "the author's name without its HTML");
  assert.equal(ok.license, "by-sa");
  assert.equal(ok.license_version, "4.0");
  assert.equal(ok.source, "https://commons.wikimedia.org/wiki/File:7823406.jpg");
  const drop = {
    "nudity in the categories": { cats: "Nude women|Paintings" }, "nudity in the description": { desc: "A naked man" },
    "gore": { title: "Wounded soldier", cats: "Wounds" }, "a person (birth year)": { title: "Rev Run of Run DMC", cats: "Run-DMC|1964 births" },
    "a portrait": { cats: "Portraits of men" }, "an interview": { title: "Happy 2017 interview" }, "personality rights": { restrictions: "personality" }, "a trademark": { restrictions: "trademarked" },
    "non-free": { nonFree: "true" }, "GFDL only": { lic: "GFDL 1.2" }, "non-commercial": { lic: "CC BY-NC 3.0" }, "an SVG": { mime: "image/svg+xml" },
    "too small": { width: 120 },
  };
  for (const [why, opts] of Object.entries(drop)) assert.equal(pic.commonsResult(file(1, opts), "x"), null, why);
});

test("Commons searching: names the app, no key; photos before paintings and maps; the word's Wikidata meaning first", async () => {
  const asked = [];
  const fetcher = async (url, opts) => {
    asked.push({ url: new URL(url), opts });
    const u = new URL(url);
    if (u.host === "www.wikidata.org") {
      return { ok: true, status: 200, json: async () => ({ search: [
        { id: "Q312", label: "Apple Inc.", description: "American multinational technology company" },
        { id: "Q213710", label: "Apple", description: "record label" },
        { id: "Q89", label: "apple", description: "edible fruit of the apple tree" }] }) };
    }
    return answer([file(1, { title: "Still life with apples", cats: "Oil paintings", index: 1 }), file(2, { title: "Apples on a tree", index: 2 }),
                   file(3, { title: "Map of apple farms", cats: "Maps", index: 3 })]);
  };
  const found = await pic.searchCommons("apple", { fetcher });
  assert.equal(found.depicts, "Q89", "the fruit, never Apple Inc or a record label");
  assert.deepEqual(found.results.map((r) => r.id), ["2", "1", "3"], "the photo first, the painting and the map after");
  const search = asked.find((a) => a.url.host === "commons.wikimedia.org").url;
  assert.equal(search.searchParams.get("gsrsearch"), "apple haswbstatement:P180=Q89 filetype:bitmap");
  assert.equal(search.searchParams.get("iiurlwidth"), "500", "a standard thumbnail width");
  assert.equal(search.searchParams.get("origin"), "*");
  for (const a of asked) {
    assert.equal(a.opts.headers["Api-User-Agent"], "Tamkeen/1.0 (https://learntamkeen.com)", "the app named, a website, no email");
    assert.equal(a.opts.credentials, "omit");
    assert.ok(!/key|token/i.test(a.url.search), "no key");
  }
});

test("Wikidata: a word naming only a song, a company or a name gives no meaning, and the plain search is used", async () => {
  const urls = [];
  const fetcher = async (url) => {
    const u = new URL(url);
    urls.push(u);
    if (u.host === "www.wikidata.org") return { ok: true, status: 200, json: async () => ({ search: [{ id: "Q24198308", label: "freedom", description: "2016 song by Beyoncé" }] }) };
    return answer([file(5, { title: "Freedom Monument" })]);
  };
  assert.equal(await pic.wikidataItem("freedom", { fetcher }), "");
  const found = await pic.searchCommons("freedom", { fetcher });
  assert.equal(found.depicts, undefined);
  assert.equal(urls.filter((u) => u.host === "commons.wikimedia.org").at(-1).searchParams.get("gsrsearch"), "freedom filetype:bitmap");
  // (the meaning found but nothing depicting it: the plain search)
  const seen = [];
  const f2 = async (url) => {
    const u = new URL(url);
    if (u.host === "www.wikidata.org") return { ok: true, status: 200, json: async () => ({ search: [{ id: "Q3947", label: "house", description: "building" }] }) };
    seen.push(u.searchParams.get("gsrsearch"));
    return u.searchParams.get("gsrsearch").includes("haswbstatement") ? answer([]) : answer([file(6, { title: "A house" })]);
  };
  assert.equal((await pic.searchCommons("house", { fetcher: f2 })).results.length, 1);
  assert.deepEqual(seen, ["house haswbstatement:P180=Q3947 filetype:bitmap", "house filetype:bitmap"]);
});

test("Openverse first; Commons when Openverse is down, refuses or finds nothing; one message when both are down", async () => {
  const commons = async () => ({ results: [{ id: "9", origin: "commons" }], pages: 1 });
  const ok = await pic.findPictures("dog", { openverse: async () => ({ results: [{ id: "a" }], pages: 3 }), commons });
  assert.equal(ok.from, "openverse");
  const down = await pic.findPictures("dog", { openverse: async () => { throw Object.assign(new Error("504"), { down: true }); }, commons });
  assert.equal(down.from, "commons");
  const empty = await pic.findPictures("dog", { openverse: async () => ({ results: [], pages: 0 }), commons });
  assert.equal(empty.from, "commons");
  const slow = await pic.findPictures("dog", { openverse: async () => { throw Object.assign(new Error("429"), { rate: true }); }, commons });
  assert.equal(slow.from, "commons", "Openverse slowing Tamkeen down: Commons answers meanwhile");
  await assert.rejects(pic.findPictures("dog", { openverse: async () => { throw Object.assign(new Error("x"), { down: true }); },
                                                 commons: async () => { throw Object.assign(new Error("y"), { down: true }); } }),
    (e) => e.down === true && e.message === pic.BOTH_DOWN);
  // "More pictures" stays with the site that answered
  let asked = "";
  await pic.findPictures("dog", { page: 2, from: "commons", openverse: async () => { asked = "openverse"; return { results: [], pages: 0 }; },
                                  commons: async () => { asked = "commons"; return { results: [], pages: 0 }; } });
  assert.equal(asked, "commons");
});

test("Openverse results it marks as possibly sensitive are skipped", () => {
  const r = { id: "abc", license: "by", license_version: "2.0", mature: false, thumbnail: "https://api.openverse.org/v1/images/abc/thumb/" };
  assert.ok(pic.cleanResult(r));
  assert.equal(pic.cleanResult({ ...r, unstable__sensitivity: ["sensitive_text"] }), null);
  assert.ok(pic.cleanResult({ ...r, unstable__sensitivity: [] }));
});

test("a Commons picture on a card keeps its source and credit (the computer keeps the same: app/pictures.py)", () => {
  const r = pic.commonsResult(file(42, { title: "Bridge", lic: "CC BY 3.0" }), "bridge");
  const meta = pic.cleanMeta(pic.pictureMeta(r, "a1b2c3d4e5f6"));
  assert.equal(meta.src, "commons");
  assert.equal(pic.creditText(meta), "Photo: Jane Doe · CC BY 3.0");
  assert.equal(pic.pictureOf({ picture: JSON.stringify(meta) }).src, "commons");
  assert.match(read("app/pictures.py"), /SOURCES = \("openverse", "commons"\)/);
  assert.equal(pic.cleanMeta({ ...meta, src: "pixabay" }), null);
});

test("try again later: cards stopped by the sites being down wait, and are done when they come back", async () => {
  batch._reset();
  batch.setAuto(true);
  const cards = [{ id: 1, uid: "a", meaning: "dog" }, { id: 2, uid: "b", meaning: "cat" }];
  let retry = null;
  batch._useDeps({ search: async () => { throw Object.assign(new Error("down"), { down: true }); }, use: async () => ({}), wait: async () => {},
                   room: () => true, count: () => {}, later: (fn, ms) => { retry = { fn, ms }; } });
  batch.addPictures(cards);
  await batch.run();
  assert.equal(batch.progress.stopped, "offline");
  assert.deepEqual(batch.waiting().map((x) => x.uid).sort(), ["a", "b"], "both kept for later");
  assert.equal(retry.ms, batch.RETRY_MS, "tried again by itself after a while");
  // The sites are back; card b got the learner's own picture meanwhile: only a is searched for.
  const done = [];
  batch._reset();
  localStorage.setItem("tk_pic_waiting", JSON.stringify([{ id: 1, uid: "a" }, { id: 2, uid: "b" }, { id: 9, uid: "z" }]));
  batch._useDeps({ search: async (q) => { done.push(q); return { results: [{ id: "x", origin: "commons" }] }; },
                   use: async () => ({ picture: JSON.stringify({ v: "a1b2c3d4", src: "own" }) }), wait: async () => {}, room: () => true, count: () => {} });
  const queued = await batch.resumeWaiting({ list: async () => [{ id: 1, uid: "a", meaning: "dog" }, { id: 2, uid: "b", meaning: "cat", picture: JSON.stringify({ v: "a1b2c3d4", src: "own" }) }] });
  assert.equal(queued, 1);
  await batch.run();
  assert.deepEqual(done, ["dog"]);
  assert.deepEqual(batch.waiting().map((x) => x.uid), ["z"], "a card not in this language's list keeps waiting");
  batch._reset();
  batch.setAuto(false);
  batch._useDeps({});
  assert.match(read("web/js/pages/vocab.js"), /m\.resumeWaiting\(\)/, "the Vocab page tries the waiting cards when it opens");
});

test("Commons and trying again later follow card_pictures_commons (released or in prototype mode); Openverse alone works without it", async () => {
  // (passes with the row released or not: the owner switched it on for everyone in v0.80.0)
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.ok(PROTOTYPES.card_pictures_commons, "the row exists");
  assert.equal(PROTOTYPES.card_pictures_openverse.released, true, "Openverse itself is released (v0.76.0)");
  // Without Commons (useCommons false, as on a device without it): Openverse alone, nothing asked of Commons.
  let asked = false;
  const commons = async () => { asked = true; return { results: [{ id: "9" }], pages: 1 }; };
  const found = await pic.findPictures("dog", { openverse: async () => ({ results: [], pages: 0 }), commons, useCommons: false });
  assert.equal(found.from, "openverse");
  await assert.rejects(pic.findPictures("dog", { openverse: async () => { throw Object.assign(new Error("504"), { down: true }); }, commons,
                                                 useCommons: false }), (e) => e.down === true);
  assert.equal(asked, false, "nothing is asked of Commons");
  // Out of prototype mode, Commons is on exactly when its row is released.
  localStorage.removeItem("tamkeenPrototype");
  try {
    const released = PROTOTYPES.card_pictures_commons.released === true;
    assert.equal(pic.commonsOn(), released);
    assert.equal(pic.noticeText(), released ? pic.NOTICE_BOTH : pic.NOTICE, "the notice names the sites used");
    batch._reset();
    let scheduled = false;
    batch._useDeps({ search: async () => { throw Object.assign(new Error("down"), { down: true }); }, use: async () => ({}), wait: async () => {},
                     room: () => true, count: () => {}, later: () => { scheduled = true; } });
    batch.addPictures([{ id: 1, uid: "a", meaning: "dog" }]);
    await batch.run();
    assert.deepEqual(batch.waiting().map((x) => x.uid), released ? ["a"] : [], "kept for later only with Commons on");
    assert.equal(scheduled, released);
  } finally {
    batch._reset();
    batch._useDeps({});
    localStorage.setItem("tamkeenPrototype", "1");
  }
  assert.equal(pic.commonsOn(), true, "prototype mode turns it on whatever the row says");
  assert.equal(pic.noticeText(), pic.NOTICE_BOTH);
});
