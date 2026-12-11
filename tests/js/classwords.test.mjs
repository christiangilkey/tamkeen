// The Class tab's content in stages (prototype "class_start"; supabase/v24-dli-class-content.sql; the owner's Class
// answers, 2026-12-03/04): saving words before review, meanings at review, word lists, the new-item dot, and class
// battles (who is in the room, challenges, guests' creatures). Plus the wiring of the screens that use them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  BATTLE_MIN_WORDS, CLASS_MEDIA_FOLDER, GUEST_PICKS, MEANINGS_SHOWN, STARTERS, addSaved, battleWords, classMediaName, cleanCall,
  cleanPicks, cleanPlayer, cleanSaved, cleanSavedMap, driveFileIdOk, dropSaved, folderNotes, folderWords, glossaryOf, isSaved, lineAt,
  lineWords, markSeen, meaningsOf, ownRecording, recordingMime, roomPlayers, savedWords, seedOf, shapeOf, teamGrowth, unseen,
} from "../../web/js/classwords.js";
import { cleanPostItem } from "../../web/js/dliweeks.js";
import { DRIVE_API_KEY, driveMediaUrl } from "../../web/js/drivekey.js";
import { asWords, recordingIcon } from "../../web/js/classwords.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const ID2 = "1f8fad5b-d9cb-469f-a165-70867728950e";
const K1 = "2f8fad5b-d9cb-469f-a165-70867728950e";
const K2 = "3f8fad5b-d9cb-469f-a165-70867728950e";

test("a saved word is a tapped word or a blank box of a line, made safe", () => {
  assert.deepEqual(cleanSaved({ w: " <b>كتاب</b> ", s: "هذا كتاب." }), { w: "bكتاب/b", s: "هذا كتاب." });
  assert.deepEqual(cleanSaved({ line: 3, word: 2, t: 12.345 }), { line: 3, word: 2, t: 12.3 });
  assert.equal(cleanSaved({ line: -1, word: 0 }), null);
  assert.equal(cleanSaved({ line: 1.5, word: 0 }), null);
  assert.equal(cleanSaved({ w: "…" }), null, "punctuation alone is no word");
  assert.equal(cleanSaved(null), null);
});

test("saved words are kept by item, once each, on this device only", () => {
  let m = addSaved({}, ID, { w: "المدرسة", s: "a" });
  m = addSaved(m, ID, { w: "المَدْرَسَة" }); // the same word
  m = addSaved(m, ID, { line: 0, word: 1, t: 2 });
  m = addSaved(m, "not-an-id", { w: "x" });
  assert.equal(m[ID].length, 2);
  assert.ok(!("not-an-id" in m));
  assert.ok(isSaved(m, ID, { w: "المدرسة" }) && isSaved(m, ID, { line: 0, word: 1 }));
  m = dropSaved(m, ID, { line: 0, word: 1 });
  assert.equal(m[ID].length, 1);
  assert.deepEqual(dropSaved(m, ID, { w: "المدرسة" }), {}, "an item with nothing saved is dropped");
  assert.deepEqual(cleanSavedMap({ [ID]: "junk", x: [] }), {});
  // saved words never go anywhere: the module writes nothing and calls nothing online
  const src = read("web/js/classwords.js");
  assert.ok(!/fetch\(|rpc\(|localStorage|\bsb\(|import\(/.test(src));
});

test("the line being said: boxes stay a moment after it ends, none between lines", () => {
  const shape = [{ s: 0, e: 2, n: 3 }, { s: 5, e: 7, n: 4 }];
  assert.equal(lineAt(shape, 1), 0);
  assert.equal(lineAt(shape, 3), 0, "still showing just after");
  assert.equal(lineAt(shape, 4), -1);
  assert.equal(lineAt(shape, 6), 1);
  assert.equal(lineAt([], 1), -1);
});

test("a transcript's shape has lengths and times, never the words", () => {
  const segs = [{ start: 0, end: 2.004, text: "one two three", words: [[0, 1, "one"], [1, 1.5, "two"], [1.5, 2, "three"]] }, { start: 3, end: 1, text: "four  five" }];
  const shape = shapeOf(segs);
  assert.deepEqual(shape, [{ s: 0, e: 2, n: 3 }, { s: 3, e: 3, n: 2 }]);
  assert.ok(!JSON.stringify(shape).includes("one"));
  assert.deepEqual(lineWords(segs[0]), ["one", "two", "three"]);
  assert.deepEqual(lineWords(segs[1]), ["four", "five"]);
});

test("at review, saved boxes become words with their sentence, once each; a box that no longer fits is left out", () => {
  const segs = [{ text: "the big school.", words: [[0, 1, "the"], [1, 2, "big"], [2, 3, "school."]] }];
  const out = savedWords([{ line: 0, word: 2 }, { w: "School", s: "x" }, { line: 4, word: 0 }, { w: "big", s: "y" }], segs);
  assert.deepEqual(out, [{ w: "school", s: "the big school." }, { w: "big", s: "y" }]);
});

test("meanings: the teacher's first, then the dictionary's, up to three with the rest under More", () => {
  const notes = [{ w: "مدرسة", meaning: "school (our unit 3)" }];
  const r = meaningsOf("المدرسة".slice(2), notes, { meaning: "school", other_meanings: ["academy", { meaning: "School" }, "college", "seminary"] });
  assert.equal(MEANINGS_SHOWN, 3);
  assert.deepEqual(r.shown, ["school (our unit 3)", "school", "academy"]);
  assert.deepEqual(r.more, ["college", "seminary"]);
  assert.equal(r.teacher, true);
  assert.deepEqual(meaningsOf("x", [], null), { shown: [], more: [], teacher: false });
});

test("a word list: each word once, every one important, its meaning kept", () => {
  const words = folderWords([{ w: "قلم", meaning: "pen" }, { w: "قَلَم", meaning: "again" }, { w: "", meaning: "x" }, { w: "باب" }]);
  assert.deepEqual(words, [{ w: "قلم", meaning: "pen" }, { w: "باب", meaning: "" }]);
  assert.deepEqual(folderNotes(words)[0], { w: "قلم", important: true, meaning: "pen", note: "", s: "" });
});

test("battle words: only words with a meaning, as challenge words, and none with fewer than four meanings", () => {
  const three = [{ w: "a", meaning: "1" }, { w: "b", meaning: "2" }, { w: "c", meaning: "3" }, { w: "d", meaning: "" }];
  assert.equal(BATTLE_MIN_WORDS, 4);
  assert.deepEqual(battleWords(three), []);
  const four = battleWords([...three, { w: "e", meaning: "4" }]);
  assert.equal(four.length, 4);
  assert.ok(four.every((x) => x.uid.startsWith("challenge:") && x.meaning), "never added to the student's cards (rules.js isChallengeWord)");
});

test("a glossary shows only when it is a shared word list of the class", () => {
  const items = [{ id: ID, stage: "review", item: { kind: "words", title: "G" } }, { id: ID2, stage: "draft", item: { kind: "words", title: "D" } }];
  assert.equal(glossaryOf({ item: { glossary: ID } }, items).id, ID);
  assert.equal(glossaryOf({ item: { glossary: ID2 } }, items), null, "a draft list isn't shown");
  assert.equal(glossaryOf({ item: {} }, items), null);
});

test("the dot: what opened or moved on since I last looked; drafts never count", () => {
  const items = [{ id: ID, stage: "viewable" }, { id: ID2, stage: "draft" }];
  assert.equal(unseen(items, {}).length, 1);
  const seen = markSeen({}, items);
  assert.deepEqual(seen, { [ID]: "viewable" });
  assert.equal(unseen(items, seen).length, 0);
  assert.equal(unseen([{ id: ID, stage: "review" }], seen).length, 1, "opened for review: new again");
});

test("the battle room: players are checked, each tab once, me left out", () => {
  const presence = {
    a: [{ key: K1, name: "<b>layla</b>", growth: 7, cards: -3 }, { key: K1, name: "dup" }],
    b: [{ key: K2, name: "Guest Falcon 12", guest: true }, { key: "nope", name: "x" }, { key: ID, name: "" }],
    c: "junk",
  };
  const list = roomPlayers(presence, K2);
  assert.deepEqual(list, [{ key: K1, name: "blayla/b", guest: false, growth: 1, cards: 0 }]);
  assert.equal(cleanPlayer({ key: K2, name: "x", guest: "yes" }).guest, false, "guest is true or nothing");
  assert.equal(cleanPlayer({ key: K2, name: "x" }).growth, 0.3);
});

test("a challenge message is checked; the arena is the same on both devices", () => {
  assert.deepEqual(cleanCall({ t: "ask", from: K1, to: K2, match: ID, name: "<i>a</i>", extra: 1 }), { t: "ask", from: K1, to: K2, match: ID, name: "ia/i" });
  assert.equal(cleanCall({ t: "hack", from: K1, to: K2, match: ID }), null);
  assert.equal(cleanCall({ t: "yes", from: K1, to: "x", match: ID }), null);
  assert.equal(seedOf(ID), seedOf(ID));
  assert.notEqual(seedOf(ID), seedOf(ID2));
  assert.ok(Number.isInteger(seedOf(ID)) && seedOf(ID) >= 0);
});

test("a guest's creatures: three of the six first creatures, grown to the team they meet", () => {
  assert.deepEqual(STARTERS, ["chick", "axolotl", "fawn", "firefly", "pebble", "winged_fox"]);
  assert.equal(GUEST_PICKS, 3);
  assert.deepEqual(cleanPicks(["fawn", "fawn", "dragon", "pebble"]), ["fawn", "pebble", "chick"]);
  assert.deepEqual(cleanPicks(null), ["chick", "axolotl", "fawn"]);
  assert.equal(teamGrowth([{ growth: 0.2 }, { growth: 0.6 }]), 0.4);
  assert.equal(teamGrowth([]), 0.3);
  const beasts = read("web/js/game/beasts.js");
  for (const id of STARTERS) assert.ok(beasts.includes(`id: "${id}"`), `${id} is a creature`);
});

test("wiring: class battles are a live battle in mode class, with no rating", () => {
  const rules = read("web/js/game/rules.js");
  assert.ok(/result\.mode !== "raid" && result\.mode !== "class"(?: && result\.mode !== "adventure")?\)/.test(rules), "a class battle changes no rating");
  const live = read("web/js/game/rankedlive.js");
  assert.ok(live.includes('v2 = false, mode = "ranked",') && live.includes("makeMap(seed >>> 0), mode, wordMode"));
  const cb = read("web/js/components/classbattle.js");
  assert.ok(cb.includes('mode: "class"') && cb.includes("runLiveBattle({ mode: \"class\"") && cb.includes("client.channel(`class-${classId}`"));
  assert.ok(cb.includes("report: async () => {}"), "nothing is reported to the ranked server");
  assert.ok(cb.includes("Your teacher hasn't picked the battle words yet."), "no battles until the teacher picks (16 A)");
});

test("wiring: the Class tab's new parts are behind the prototype and on every version", () => {
  const page = read("web/js/pages/class.js");
  assert.ok(page.includes('if (feature("class_start")) { contentParts(part, c); return part; }'));
  assert.ok(page.includes("classEditor(room, c") && page.includes("classroomView(room,") && page.includes("guestCard(guests, c"));
  const www = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/classwords.js", "js/classguest.js", "js/components/classroomview.js", "js/components/classeditor.js", "js/components/classbattle.js"]) {
    assert.ok(www.includes(`"${f}"`), `${f} goes to the phones and the web app`);
    assert.ok(existsSync(new URL(`../../web/${f}`, import.meta.url)));
  }
  // the guest page: the web app only, before any first-run screen, and its link page
  const app = read("mobile/src/js/app.js");
  assert.ok(/if \(isWeb && !cameBack && \/\^#\\\/join\\\/\/\.test\(location\.hash\)\) \{ await \(await import\("\.\/guestpage\.js"\)\)\.bootGuest\(\); return; \}/.test(app));
  const notFound = read("webapp/site/404.html");
  assert.ok(notFound.includes('"/app/#/join/"'));
  const guest = read("mobile/src/js/guestpage.js");
  assert.ok(guest.includes("classBattles(battles") && guest.includes("await guestSb()") && guest.includes("guest: true"));
  // a guest's client never signs in or keeps a session
  const social = read("web/js/social.js");
  assert.ok(/persistSession:\s*false/.test(social) && /autoRefreshToken:\s*false/.test(social));
  // the dot on the Class button (18 A)
  assert.ok(read("web/js/pages/friends.js").includes('"tamkeen:class-seen"') && page.includes("tamkeen:class-seen"));
});

test("a teacher's own recording goes to the class through their Google Drive, as a hidden id (44 A via Drive, 45 A, 46 A)", () => {
  // which library items: only my own audio and video files
  assert.ok(ownRecording({ feed_url: "local:videos", audio_type: "video/mp4" }));
  assert.ok(ownRecording({ feed_url: "local:audio", audio_type: "audio/mpeg" }));
  assert.ok(!ownRecording({ feed_url: "https://example.com/feed", audio_type: "audio/mpeg" }));
  assert.ok(!ownRecording({ feed_url: "local:videos", audio_type: "text/html" }) && !ownRecording(null));
  // the copy's name in the teacher's Drive, and the folder it goes in
  assert.equal(CLASS_MEDIA_FOLDER, "Tamkeen class files");
  assert.equal(classMediaName("Lesson 1: the market?", ".MP4"), "Lesson 1 the market.mp4");
  assert.equal(classMediaName("", ".exe; rm"), "Tamkeen recording");
  assert.equal(classMediaName("x".repeat(500), ".mp4").length, 124);
  // the class item keeps the copy's id and type, nothing else, and never a link
  assert.ok(driveFileIdOk("1AbC_def-ghij") && !driveFileIdOk("short") && !driveFileIdOk("../../x/y/z/w") && !driveFileIdOk(null));
  assert.equal(recordingMime("video/mp4"), "video/mp4");
  assert.equal(recordingMime("text/html"), "");
  const kept = cleanPostItem({ kind: "text", title: "Lesson 1", drive: "1AbC_def-ghij", mime: "audio/mpeg", link: "https://drive.google.com/x" });
  assert.equal(kept.drive, "1AbC_def-ghij");
  assert.equal(kept.mime, "audio/mpeg");
  assert.ok(!("link" in kept));
  const odd = cleanPostItem({ kind: "text", title: "Lesson 1", drive: "javascript:alert(1)", mime: "audio/mpeg" });
  assert.ok(!("drive" in odd) && !("mime" in odd));
  assert.ok(!("drive" in cleanPostItem({ kind: "text", title: "x", drive: "1AbC_def-ghij", mime: "text/html" })));
});

test("wiring: sharing a recording asks Google only for drive.file, on every version", () => {
  const FILES = "https://www.googleapis.com/auth/drive.file";
  const drive = read("mobile/src/js/drive.js");
  assert.ok(drive.includes(`export const FILES_SCOPE = "${FILES}";`));
  assert.ok(!/auth\/drive"/.test(drive) && !/auth\/drive"/.test(read("app/sync/oauth.py")), "never the whole of Drive");
  assert.ok(read("app/sync/oauth.py").includes(`FILES_SCOPE = "${FILES}"`));
  assert.ok(read("mobile/android/app/src/main/java/io/github/christiangilkey/arabicpodcaststudio/GoogleDriveAuthPlugin.java")
    .includes(`if (files) scopes.add(new Scope("${FILES}"));`));
  assert.ok(read("mobile/native-ios/ios/Sources/TamkeenNative/GoogleAuth.swift").includes(`filesScope = "${FILES}"`));
  assert.ok(read("mobile/native-ios/ios/Sources/TamkeenNative/GoogleDriveAuthPlugin.swift").includes('call.getBool("files", false)'));
  // the web app's trip to Google asks for it, and says to press Add again on coming back
  const app = read("mobile/src/js/app.js");
  assert.ok(app.includes("${files ? ` ${FILES_SCOPE}` : \"\"}") && app.includes("kept.then.files"));
  // the editor shares on adding, takes the link back on removing; the phone and web app answer the same routes
  const ed = read("web/js/components/classeditor.js");
  assert.ok(ed.includes('api("/class/media", { method: "POST"') && ed.includes('api("/class/media/stop", { method: "POST"'));
  const backend = read("mobile/src/js/backend.js");
  const routes = backend.split(String.fromCharCode(92)).join(""); // (the routes are regular expressions: no backslashes here)
  assert.ok(routes.includes("/^/class/media$/") && routes.includes("/^/class/media/stop$/"));
  const phone = read("mobile/src/js/classmedia.js");
  assert.ok(phone.includes("myDrive.shareWithLink(pass, id)") && phone.includes("myDrive.stopLink(pass, id)"));
  assert.ok(read("app/api/episodes.py").includes('@router.post("/class/media")'));
  // anyone with the link, but not listed or searchable
  assert.ok(drive.includes('role: "reader", type: "anyone", allowFileDiscovery: false'));
  assert.ok(read("app/sync/drive.py").includes('{"role": "reader", "type": "anyone", "allowFileDiscovery": False}'));
});

test("students play a shared recording in Tamkeen's own player, fetched with Tamkeen's Drive key (47 A)", () => {
  // the key: empty until the owner pastes his in; a recording then says it can't play yet
  assert.equal(typeof DRIVE_API_KEY, "string");
  assert.equal(driveMediaUrl("1AbC_def-ghij", ""), "");
  assert.equal(driveMediaUrl("../etc/passwd", "AIzaSyA1234567890abcdefghijklmnopqrstu"), "");
  assert.equal(driveMediaUrl("1AbC_def-ghij", "AIzaSyA1234567890abcdefghijklmnopqrstu"),
    "https://www.googleapis.com/drive/v3/files/1AbC_def-ghij?alt=media&key=AIzaSyA1234567890abcdefghijklmnopqrstu");
  // a recording is its own kind, with something to play, or nothing
  const rec = cleanPostItem({ kind: "recording", title: "Lesson 1", drive: "1AbC_def-ghij", mime: "video/mp4" });
  assert.deepEqual([rec.kind, rec.drive, rec.mime], ["recording", "1AbC_def-ghij", "video/mp4"]);
  assert.equal(cleanPostItem({ kind: "recording", title: "Lesson 1" }), null);
  assert.equal(recordingIcon(rec), "video");
  assert.equal(recordingIcon({ ...rec, mime: "audio/mpeg" }), "podcast");
  assert.equal(recordingIcon({ kind: "text" }), "");
  // into my library it goes as its words, as before (the Drive id stays behind)
  assert.deepEqual(asWords(rec), { kind: "text", title: "Lesson 1", url: "", subtitle: "", image: "" });
  const page = { kind: "page", title: "x" };
  assert.equal(asWords(page), page);
  // like other audio and video, its transcript waits for review: the database opens early only reading items
  const sql = read("supabase/v24-dli-class-content.sql");
  assert.ok(sql.includes("coalesce(item->>'kind', '') in ('page', 'book', 'text')"));
});

test("wiring: the student's view plays it, the editor makes it a recording, every version has the key file", () => {
  const view = read("web/js/components/classroomview.js");
  assert.ok(view.includes('import { driveMediaUrl } from "../drivekey.js";') && view.includes("const src = driveMediaUrl(item.drive);"));
  assert.ok(view.includes('} else if (p.item.kind === "recording") {') && view.includes("media = recordingPlayer(p.item);"));
  assert.ok(view.includes("This recording can't play here yet."));
  assert.ok(view.includes("openMedia(asWords(p.item), r.hash)"));
  assert.ok(read("web/js/components/classeditor.js").includes('kind: "recording", drive: shared.drive'));
  assert.ok(read("web/js/components/classroompanel.js").includes("acceptMediaInfo(asWords(p.item), asWords(raw))"));
  assert.ok(read("mobile/scripts/build-www.mjs").includes('"js/drivekey.js"'));
  const key = read("web/js/drivekey.js");
  assert.ok(/export const DRIVE_API_KEY = "[A-Za-z0-9_-]*";/.test(key), "one plain line the owner fills in");
});
