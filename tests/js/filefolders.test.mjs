// Folders in My files (prototype my_files_folders, web/js/filefolders.js): making, renaming and deleting folders, moving
// things in and out, what shows where, and two devices' changes put together (the twin of app/filefolders.py).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GONE_DAYS, MAX_FOLDERS, cleanState, countByFolder, dropFolder, folderOf, inFolder, itemKey, lessonKey, liveFolders,
  makeFolder, mergeStates, placeItem, renameFolder,
} from "../../web/js/filefolders.js";

const DAY = 86400;
const items = [{ uid: "e1111" }, { uid: "e2222" }, { key: lessonKey("abc123") }, { id: "v3333" }];

test("a new folder, then moving things in and out of it", () => {
  let s = makeFolder({}, { id: "unit3aa", name: "  Unit   3 ", lang: "ar" }, 100);
  assert.deepEqual(liveFolders(s, "ar").map((f) => f.name), ["Unit 3"]);
  assert.equal(liveFolders(s, "es").length, 0, "another language's folders don't show");
  s = placeItem(s, "e1111", "unit3aa", 110);
  s = placeItem(s, lessonKey("abc123"), "unit3aa", 111);
  assert.equal(folderOf(s, "e1111"), "unit3aa");
  assert.deepEqual(inFolder(s, items, "unit3aa").map(itemKey), ["e1111", "lesson:abc123"]);
  assert.deepEqual(inFolder(s, items, "").map(itemKey), ["e2222", "v3333"], "old things with no folder show at the top");
  assert.deepEqual(countByFolder(s, items), { unit3aa: 2, "": 2 });
  s = placeItem(s, "e1111", "", 120);
  assert.equal(folderOf(s, "e1111"), "", "taken out: at the top level again");
  assert.throws(() => makeFolder(s, { name: "   " }), /no name/);
});

test("renaming keeps what is in the folder; deleting never deletes the things", () => {
  let s = makeFolder({}, { id: "newsfold", name: "News" }, 10);
  s = placeItem(s, "e1111", "newsfold", 11);
  s = renameFolder(s, "newsfold", "Radio", 12);
  assert.equal(liveFolders(s)[0].name, "Radio");
  assert.equal(folderOf(s, "e1111"), "newsfold");
  s = dropFolder(s, "newsfold", 13);
  assert.equal(liveFolders(s).length, 0);
  assert.equal(folderOf(s, "e1111"), "", "its things go back to the top level");
  assert.deepEqual(inFolder(s, items, "").map(itemKey), items.map(itemKey));
  assert.equal(s.places.e1111, undefined, "the old place is dropped");
  assert.equal(placeItem(s, "e2222", "newsfold", 14).places.e2222, undefined, "nothing can go into a deleted folder");
});

test("two devices: each folder and each place, the one changed last wins", () => {
  const base = makeFolder({}, { id: "folderaa", name: "A" }, 10);
  const phone = placeItem(renameFolder(base, "folderaa", "Phone's name", 20), "e1111", "folderaa", 21);
  const comp = placeItem(makeFolder(base, { id: "folderbb", name: "B" }, 30), "e1111", "folderbb", 31);
  const one = mergeStates(phone, comp, 40), two = mergeStates(comp, phone, 40);
  assert.deepEqual(one, two, "the same either way round");
  assert.equal(folderOf(one, "e1111"), "folderbb", "moved last on the computer");
  assert.deepEqual(liveFolders(one).map((f) => f.name), ["B", "Phone's name"]);
  // a folder deleted on one device while the other put something in it earlier
  const del = dropFolder(base, "folderaa", 50);
  const put = placeItem(base, "e2222", "folderaa", 45);
  const m = mergeStates(put, del, 60);
  assert.equal(liveFolders(m).length, 0);
  assert.equal(folderOf(m, "e2222"), "");
  // the deletion is remembered for GONE_DAYS, then forgotten
  assert.ok(mergeStates(del, {}, 50 + DAY).folders.folderaa.gone);
  assert.equal(mergeStates(del, {}, 50 + (GONE_DAYS + 1) * DAY).folders.folderaa, undefined);
  // an older device brings nothing back
  assert.equal(liveFolders(mergeStates(del, base, 60)).length, 0, "the older copy of the folder doesn't come back");
});

test("junk is dropped and the setting stays bounded", () => {
  assert.deepEqual(cleanState("not json"), { folders: {}, places: {} });
  assert.deepEqual(cleanState({ folders: [1, 2], places: "x" }), { folders: {}, places: {} });
  const s = cleanState({
    folders: { bad: { id: "x", name: "short id" }, noname: { id: "nonamexx", name: "" }, ok: { id: "okokokok", name: "Ok", updated: 1 } },
    places: { "bad key!": { folder: "okokokok", updated: 1 }, e9: { folder: "bad id!", updated: 1 }, e8: { folder: "okokokok", updated: 2 } },
  });
  assert.deepEqual(Object.keys(s.folders), ["okokokok"]);
  assert.deepEqual(Object.keys(s.places), ["e8"]);
  const many = {};
  for (let i = 0; i < MAX_FOLDERS + 20; i++) many[`folder${i}`] = { id: `folder${i}`, name: `F${i}`, updated: i };
  const kept = cleanState({ folders: many });
  assert.equal(Object.keys(kept.folders).length, MAX_FOLDERS);
  assert.ok(kept.folders[`folder${MAX_FOLDERS + 19}`], "the newest are kept");
});

test("folders are sorted by name, numbers in order", () => {
  let s = {};
  for (const [i, n] of ["Unit 10", "unit 2", "Apples"].entries()) s = makeFolder(s, { id: `fold000${i}`, name: n }, i + 1);
  assert.deepEqual(liveFolders(s).map((f) => f.name), ["Apples", "unit 2", "Unit 10"]);
});

test("every version syncs it and keeps it", () => {
  const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
  const sync = read("mobile/src/js/sync.js");
  assert.match(sync, /file_folders: cleanFileFolders\(settings\.file_folders\)/, "the phones send it");
  assert.match(sync, /mergeFileFolders\(before, remote\.file_folders\)/, "the phones merge it");
  assert.match(sync, /file_folders: cleanFileFolders\(l\.file_folders\) \}\)/, "a change to it alone is uploaded");
  assert.match(read("mobile/src/js/store.js"), /file_folders: \{\}/);
  assert.match(read("mobile/src/js/app.js"), /"file_folders" in values\) requestSync/);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/filefolders\.js"/);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/components\/myfiles\.js"/);
  const engine = read("app/sync/engine.py");
  assert.match(engine, /"file_folders": filefolders\.clean_state/, "the computer sends it");
  assert.match(engine, /content\["file_folders"\]/, "a change to it alone is uploaded");
  assert.match(read("web/js/prototype.js"), /my_files_folders: \{[^\n]*released: false/, "a prototype until the owner says");
});
