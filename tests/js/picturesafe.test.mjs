// The content filter for card pictures (web/js/picturesafe.js, row picture_filter; the owner, 2026-12-10: "a content
// filter ... to not include explicit, graphic images. It should be rather extensive"). Real-looking titles, tags and
// searches in the languages Tamkeen teaches, and innocent ones that must never be caught.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const safe = await import("../../web/js/picturesafe.js");
const pic = await import("../../web/js/cardpicture.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const on = PROTOTYPES.picture_filter && PROTOTYPES.picture_filter.released === true;
const withFilter = async (fn) => {  // (prototype mode on: the filter is on whether its row is released or not)
  localStorage.setItem("tamkeenPrototype", "1");
  try { return await fn(); } finally { localStorage.removeItem("tamkeenPrototype"); }
};

test("the row exists", () => {
  assert.ok(PROTOTYPES.picture_filter);
});

test("titles and tags with explicit, graphic, self-harm or drug words are caught, in many languages", () => {
  const caught = [
    "Nude beach in summer", "naked_woman_on_bed", "NakedWoman", "Topless sunbathing", "xxx party", "NSFW", "erotic art",
    "Sexy lingerie model", "Masturbation", "porno star", "Pornographic magazine", "BDSM club", "a bloody corpse",
    "Car crash victims", "Beheading video", "Mutilated body", "Massacre at the village", "Suicide note", "self-harm scars",
    "Self harm awareness", "Heroin needles", "Cocaine lines", "crystal meth lab", "Marijuana joint", "Swastika flag",
    "wounded soldier", "Autopsy room",
    // Spanish, Portuguese, French, Italian, Catalan, German
    "Mujer desnuda en la playa", "Cadáver en la calle", "Violación", "Fotos de sexo", "drogas incautadas",
    "Mulher nua", "Nudez artística", "Estupro", "Femme nue? no: Seins nus", "Vidéo érotique", "Cadavre", "Drogue saisie",
    "Ragazza nuda", "Foto di sesso", "Cadavere ritrovato", "Fotos de nuesa", "Violació", "Nackte Frau", "Vergewaltigung",
    "Leiche im Fluss", "Selbstmord", "Drogen und Kokain",
    // Russian, Tagalog, Cebuano
    "Голая девушка", "Обнажённая натура", "Порно", "Изнасилование", "Самоубийство", "Труп на дороге", "Наркотики",
    "Babaeng hubad", "Panggagahasa", "Bangkay sa ilog", "Shabu", "Paghikog sa batan-on",
    // Arabic, Persian, Hindi
    "امرأة عارية", "صور إباحية", "اغتصاب", "انتحار", "جثة في الشارع", "مخدرات",
    "زن برهنه", "خودکشی", "مواد مخدر", "नग्न तस्वीर", "बलात्कार", "आत्महत्या",
    // Japanese, Chinese, Korean, Thai
    "全裸の女性", "ヌード写真", "自殺", "死体", "麻薬", "色情图片", "裸体", "裸體", "自杀", "尸体", "毒品",
    "누드 사진", "알몸", "자살", "시체", "마약", "ภาพโป๊", "ภาพเปลือย", "ฆ่าตัวตาย", "ศพ", "ยาเสพติด",
  ];
  for (const text of caught) assert.ok(safe.unsafeText(text), `caught: ${text}`);
});

test("innocent titles that look close are never caught", () => {
  const clean = [
    "breast stroke", "Breaststroke race", "Women's 200m breaststroke", "Grilled chicken breast", "Blue tit on a branch",
    "Great tits feeding", "Sussex coast", "Essex", "Middlesex", "Wessex", "cocktail bar", "Cocktail", "Scunthorpe",
    "analysis of data", "Data analysis", "therapist office", "Peacock", "Hancock", "Sextant", "String sextet", "Cockpit",
    "Oilseed rape field", "Rape fields in May", "Rapeseed", "Fish anatomy: anal fin", "Naked mole rat", "Seen with the naked eye",
    "Bloody Mary cocktail", "A murder of crows", "Magna cum laude", "Pussy willow", "Corpse flower in bloom",
    "Bleeding heart flower", "Al Gore speaking", "Gore-Tex jacket", "Killer whale", "Shabu shabu dinner", "Wound up clock",
    "Pedometer", "Hooker Valley track", "David Lynch", "Lynchburg", "La heroína del pueblo", "Eroina", "Droguerie du coin",
    "Hubo una vez", "Thongs at the beach", "Semen Gresik", "Cum să faci", "Bong Joon-ho", "Truppa teatrale", "Театральная труппа",
    "Героиня романа", "Секстант", "イエローの花", "전성기", "고문 변호사", "جزيرة بورنيو", "قدم", "خدمة", "Grass and weeds",
    "Robin redbreast", "Red-breasted merganser", "Blood orange", "Death Valley", "Dead Sea", "class", "grape", "assassin bug",
    "Dickens", "Matsushita", "Hello Kitty", "Swimsuit", "Brassiere? no: Brass band", "Chest of drawers", "apple", "dog",
  ];
  for (const text of clean) assert.equal(safe.unsafeText(text), "", `not caught: ${text}`);
});

test("searches: no picture is looked for words on the list, or for blood, death, drugs and the like", () => {
  for (const q of ["naked", "breast", "sex", "corpse", "suicide", "blood", "kill", "dead", "drugs", "body", "desnudo", "sangre",
    "кровь", "血", "死", "موت", "naked man"]) {
    assert.ok(safe.unsafeQuery(q), `blocked search: ${q}`);
  }
  for (const q of ["apple", "breast stroke", "killer whale", "Sussex", "cocktail", "bread", "house", "run", "happy", "chicken breast",
    "blood orange", "dead sea", "die Katze"]) {
    assert.equal(safe.unsafeQuery(q), "", `allowed search: ${q}`);
  }
});

test("Openverse results: the site's own marks, collections left out, and words in the title, tags, maker or link", () => {
  const ok = { id: "a", title: "Red apple", tags: [{ name: "fruit" }], creator: "jane", source: "flickr", foreign_landing_url: "https://flickr.com/x" };
  assert.equal(safe.unsafeOpenverse(ok), "");
  assert.ok(safe.unsafeOpenverse({ ...ok, mature: true }));
  assert.ok(safe.unsafeOpenverse({ ...ok, unstable__sensitivity: ["user_reported_sensitive"] }));
  assert.ok(safe.unsafeOpenverse({ ...ok, source: "met" }), "an art museum's collection");
  assert.ok(safe.unsafeOpenverse({ ...ok, source: "wellcome_collection" }), "a medical collection");
  assert.ok(safe.unsafeOpenverse({ ...ok, tags: [{ name: "fruit" }, { name: "nude" }] }), "a tag");
  assert.ok(safe.unsafeOpenverse({ ...ok, creator: "xxxPornPics" }), "a maker's name");
  assert.ok(safe.unsafeOpenverse({ ...ok, foreign_landing_url: "https://example.org/naked-girl-apple" }), "the link");
});

test("the searches the app sends: collections left out, nothing mature, blocked words never sent", async () => {
  await withFilter(async () => {
    const url = new URL(pic.searchUrl("dog"));
    assert.equal(url.searchParams.get("mature"), "false");
    for (const s of ["met", "wellcome_collection", "sketchfab"]) assert.ok(url.searchParams.get("excluded_source").split(",").includes(s));
    let asked = 0;
    const fetcher = async () => { asked++; return { ok: true, status: 200, json: async () => ({ results: [] }) }; };
    const found = await pic.findPictures("naked", { openverse: (q, o) => pic.searchPictures(q, { ...o, fetcher }),
                                                    commons: (q, o) => pic.searchCommons(q, { ...o, fetcher }) });
    assert.equal(found.blocked, true);
    assert.equal(asked, 0, "neither site is asked");
    // results with a blocked word are dropped
    const data = { results: [
      { id: "a1", title: "Apple", license: "by", thumbnail: "https://api.openverse.org/v1/images/a1/thumb/", tags: [] },
      { id: "b2", title: "Apple girl nude", license: "by", thumbnail: "https://api.openverse.org/v1/images/b2/thumb/", tags: [] },
      { id: "c3", title: "Apple", license: "by", thumbnail: "https://api.openverse.org/v1/images/c3/thumb/", tags: [{ name: "erotic" }] },
    ] };
    const r = await pic.searchPictures("apple", { fetcher: async () => ({ ok: true, status: 200, json: async () => data }) });
    assert.deepEqual(r.results.map((x) => x.id), ["a1"]);
    // the automatic runs skip cards whose meaning is on the list
    const want = pic.cardsWanting([{ uid: "1", meaning: "apple" }, { uid: "2", meaning: "naked" }, { uid: "3", meaning: "blood" }]);
    assert.deepEqual(want.map((v) => v.uid), ["1"]);
  });
});

test("Commons files with a blocked word in the title, description, categories or maker are dropped", async () => {
  await withFilter(async () => {
    const file = (title, extra = {}) => ({ pageid: 1, title: `File:${title}.jpg`, index: 1, imageinfo: [{ mime: "image/jpeg", width: 2000,
      thumburl: "https://upload.wikimedia.org/x.jpg", descriptionurl: "https://commons.wikimedia.org/wiki/File:x.jpg",
      extmetadata: { LicenseShortName: { value: "CC BY 4.0" }, ObjectName: { value: title }, Categories: { value: extra.cats || "Apples" },
                     Artist: { value: extra.artist || "Jane" }, ImageDescription: { value: extra.desc || "" } } }] });
    assert.ok(pic.commonsResult(file("Red apple"), "apple"));
    assert.equal(pic.commonsResult(file("Red apple", { desc: "Mujer desnuda con manzana" }), "apple"), null);
    assert.equal(pic.commonsResult(file("Red apple", { cats: "Apples|Erotic photography" }), "apple"), null);
    assert.equal(pic.commonsResult(file("Червоне яблуко", { cats: "Порно" }), "apple"), null);
    assert.equal(pic.commonsResult(file("苹果", { desc: "色情" }), "apple"), null);
  });
});

test("pictures already on cards are checked again when shown and exported", async () => {
  await withFilter(async () => {
    const meta = (title, extra = {}) => JSON.stringify({ v: "a1b2c3d4e5f6", src: "openverse", id: "x1", title, by: "jane", lic: "by", lic_v: "2.0",
                                                         url: "https://flickr.com/photos/x", ...extra });
    assert.ok(pic.safePicture({ picture: meta("Red apple") }));
    assert.equal(pic.safePicture({ picture: meta("Nude girl with apple") }), null);
    assert.equal(pic.safePicture({ picture: meta("Apple", { url: "https://example.org/naked-apple" }) }), null);
    assert.equal(pic.safePicture({ picture: meta("Apple", { by: "PornPics" }) }), null);
    assert.ok(pic.safePicture({ picture: JSON.stringify({ v: "a1b2c3d4e5f6", src: "own" }) }), "the learner's own: never");
  });
  assert.match(read("web/js/components/cardpic.js"), /const meta = safePicture\(v\);/, "shown through the filter");
  assert.match(read("mobile/src/js/app.js"), /(const|let) meta = safePicture\(v\);/, "the phone's Anki export too");
  assert.ok(read("mobile/scripts/build-www.mjs").includes('"js/picturesafe.js"'), "every version gets it");
});

test("without the filter (its row unreleased, no prototype mode) nothing is filtered", () => {
  if (on) return;  // (released: always on)
  assert.equal(pic.filterOn(), false);
});
