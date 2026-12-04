// Folders in My files (prototype my_files_folders, web/js/filefolders.js): making, renaming and deleting folders, moving
// things in and out, what shows where, and two devices' changes put together (the twin of app/filefolders.py).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GONE_DAYS, MAX_FOLDERS, cleanState, countByFolder, dropFolder, folderKey, folderOf, folderParents, foldersInside, inFolder, itemKey,
  lessonKey, liveFolders, makeFolder, mergeStates, moveFolder, nestFolder, placeItem, renameFolder,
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
  assert.deepEqual(liveFolders(one).map((f) => f.name), ["Phone's name", "B"]);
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
  assert.deepEqual(cleanState("not json"), { folders: {}, places: {}, order: {} });
  assert.deepEqual(cleanState({ folders: [1, 2], places: "x", order: [] }), { folders: {}, places: {}, order: {} });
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

test("folders are in the order they were made, oldest first (made at the same moment: by name)", () => {
  let s = {};
  for (const [i, n] of ["Unit 10", "unit 2", "Apples"].entries()) s = makeFolder(s, { id: `fold000${i}`, name: n }, i + 1);
  assert.deepEqual(liveFolders(s).map((f) => f.name), ["Unit 10", "unit 2", "Apples"]);
  s = makeFolder(s, { id: "foldsam2", name: "Unit 2" }, 9);
  s = makeFolder(s, { id: "foldsam1", name: "Unit 10" }, 9);
  assert.deepEqual(liveFolders(s).map((f) => f.name).slice(3), ["Unit 2", "Unit 10"]);
});

const names = (s, lang) => liveFolders(s, lang).map((f) => f.name);
const four = () => {
  let s = {};
  for (const [i, n] of ["Unit 3", "Homework", "Unit 10", "Unit 2"].entries()) s = makeFolder(s, { id: `fold000${i}`, name: n, lang: "ar" }, i + 1);
  return s;
};

test("dragging folders into your own order: by date added until the first drag", () => {
  let s = four();
  assert.deepEqual(names(s, "ar"), ["Unit 3", "Homework", "Unit 10", "Unit 2"]);
  assert.deepEqual(s.order, {}, "nothing dragged yet");
  assert.deepEqual(moveFolder(s, "fold0000", "fold0001", "ar", 9), s, "dropped where it was: still nothing dragged");
  s = moveFolder(s, "fold0003", "fold0000", "ar", 10); // Unit 2 to the top
  assert.deepEqual(names(s, "ar"), ["Unit 2", "Unit 3", "Homework", "Unit 10"]);
  assert.equal(Object.keys(s.order).length, 4, "the first drag gives every folder its spot");
  const before = JSON.stringify(s.order);
  s = moveFolder(s, "fold0002", "fold0001", "ar", 11); // Unit 10 between Unit 3 and Homework
  assert.deepEqual(names(s, "ar"), ["Unit 2", "Unit 3", "Unit 10", "Homework"]);
  const changed = Object.keys(s.order).filter((id) => JSON.stringify(s.order[id]) !== JSON.stringify(JSON.parse(before)[id]));
  assert.deepEqual(changed, ["fold0002"], "after that only the moved folder changes");
  s = moveFolder(s, "fold0003", "", "ar", 12); // Unit 2 to the end
  assert.deepEqual(names(s, "ar"), ["Unit 3", "Unit 10", "Homework", "Unit 2"]);
  assert.deepEqual(moveFolder(s, "fold0001", "fold0003", "ar", 13), s, "dropped where it was: nothing changes");
  s = makeFolder(s, { id: "foldnew1", name: "Apples", lang: "ar" }, 14);
  assert.deepEqual(names(s, "ar"), ["Unit 3", "Unit 10", "Homework", "Unit 2", "Apples"], "a new folder goes at the end");
  s = renameFolder(s, "fold0001", "Aaa homework", 15);
  assert.equal(names(s, "ar")[2], "Aaa homework", "renaming doesn't move it");
  s = dropFolder(s, "fold0002", 16);
  assert.equal(s.order.fold0002, undefined, "a deleted folder's spot goes too");
  assert.deepEqual(names(s, "ar"), ["Unit 3", "Aaa homework", "Unit 2", "Apples"]);
  // another language is by date added until it is dragged too; its new folders don't get a spot
  s = makeFolder(s, { id: "foldes01", name: "Zeta", lang: "es" }, 17);
  s = makeFolder(s, { id: "foldes02", name: "Alfa", lang: "es" }, 18);
  assert.deepEqual(names(s, "es"), ["Zeta", "Alfa"]);
  assert.equal(s.order.foldes02, undefined);
});

test("two devices: a drag on one and a rename on the other both stay", () => {
  const base = moveFolder(four(), "fold0002", "fold0001", "ar", 10); // Unit 10 before Homework
  const phone = renameFolder(base, "fold0003", "Unit two", 20);
  const comp = moveFolder(base, "fold0003", "fold0000", "ar", 21); // Unit 2 to the top
  const m = mergeStates(phone, comp, 30);
  assert.deepEqual(m, mergeStates(comp, phone, 30));
  assert.deepEqual(names(m, "ar"), ["Unit two", "Unit 3", "Unit 10", "Homework"]);
  // a folder from a device from before dragging (no spot) goes after the dragged ones, even an older one
  const old = { folders: { ...m.folders, foldold1: { id: "foldold1", name: "Aardvark", lang: "ar", made: 0.5, updated: 5 } }, places: {} };
  assert.deepEqual(names(mergeStates(m, old, 30), "ar"), ["Unit two", "Unit 3", "Unit 10", "Homework", "Aardvark"]);
  // junk spots are dropped
  const junk = cleanState({ ...m, order: { ...m.order, fold0000: { pos: "x" }, nothere1: { pos: 1 }, fold0001: { pos: 1e13 } } });
  assert.deepEqual(Object.keys(junk.order).sort(), ["fold0002", "fold0003"]);
});

test("many drags to the same place keep working", () => {
  let s = moveFolder(four(), "fold0000", "", "ar", 1);
  for (let i = 0; i < 80; i++) {
    const shown = liveFolders(s, "ar");
    s = moveFolder(s, shown[shown.length - 1].id, shown[1].id, "ar", 10 + i); // the last one into second place
  }
  const shown = names(s, "ar");
  assert.equal(new Set(shown).size, 4);
  assert.ok(Object.values(s.order).every((o) => Number.isFinite(o.pos)));
});

test("folders in folders: made inside, moved in and out, never into themselves", () => {
  let s = makeFolder({}, { id: "level002", name: "Level 2", lang: "ar" }, 1);
  s = makeFolder(s, { id: "unit0003", name: "Unit 3", lang: "ar", parent: "level002" }, 2);
  s = makeFolder(s, { id: "week0001", name: "Week 1", lang: "ar", parent: "unit0003" }, 3);
  s = makeFolder(s, { id: "homework", name: "Homework", lang: "ar" }, 4);
  const at = (under) => liveFolders(s, "ar", under).map((f) => f.name);
  assert.deepEqual(at(""), ["Level 2", "Homework"], "only the top ones at the top");
  assert.deepEqual(at("level002"), ["Unit 3"]);
  assert.deepEqual(at("unit0003"), ["Week 1"]);
  assert.equal(liveFolders(s, "ar").length, 4, "left out: every folder (the Move list)");
  assert.deepEqual([...foldersInside(s, "level002")].sort(), ["unit0003", "week0001"]);
  assert.deepEqual(nestFolder(s, "level002", "week0001", 5), s, "never into a folder it holds");
  assert.deepEqual(nestFolder(s, "level002", "level002", 5), s, "never into itself");
  s = nestFolder(s, "homework", "unit0003", 6);
  assert.deepEqual(at("unit0003"), ["Week 1", "Homework"], "moved in: at the end there");
  assert.deepEqual(at(""), ["Level 2"]);
  // the order is kept per folder: a drag only changes the folders beside it
  s = moveFolder(s, "homework", "week0001", "ar", 7);
  assert.deepEqual(at("unit0003"), ["Homework", "Week 1"]);
  assert.deepEqual(at(""), ["Level 2"]);
  s = nestFolder(s, "homework", "", 8);
  assert.deepEqual(at(""), ["Level 2", "Homework"], "back at the top, at the end");
  assert.equal(s.places[folderKey("homework")].folder, "");
  // a folder whose folder is deleted shows at the top; its own place goes once it is deleted itself
  s = dropFolder(s, "unit0003", 9);
  assert.equal(folderParents(s).week0001, "");
  assert.equal(s.places[folderKey("unit0003")], undefined);
  assert.throws(() => makeFolder(s, { name: " " }), /no name/);
  assert.equal(folderParents(makeFolder(s, { id: "orphan01", name: "X", parent: "unit0003" }, 10)).orphan01, "", "made in a deleted folder: at the top");
});

test("two devices: a loop of folders (A into B here, B into A there) is undone the same way everywhere", () => {
  let base = makeFolder({}, { id: "folderaa", name: "A" }, 1);
  base = makeFolder(base, { id: "folderbb", name: "B" }, 2);
  const here = nestFolder(base, "folderaa", "folderbb", 10);
  const there = nestFolder(base, "folderbb", "folderaa", 11);
  const m1 = mergeStates(here, there, 20), m2 = mergeStates(there, here, 20);
  assert.deepEqual(m1, m2);
  assert.deepEqual(folderParents(m1), { folderaa: "", folderbb: "folderaa" }, "the lowest id comes out to the top");
  assert.equal(liveFolders(m1, "", "").length, 1);
  assert.equal(liveFolders(m1, "", "folderaa").length, 1, "nothing is lost");
});

test("every version syncs it and keeps it", () => {
  const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
  const sync = read("mobile/src/js/sync.js");
  assert.match(sync, /file_folders: cleanFileFolders\(settings\.file_folders\)/, "the phones send it");
  assert.match(sync, /mergeFileFolders\(before, remote\.file_folders\)/, "the phones merge it");
  assert.match(sync, /file_folders: cleanFileFolders\(l\.file_folders\)[,)]/, "a change to it alone is uploaded");
  assert.match(read("mobile/src/js/store.js"), /file_folders: \{\}/);
  assert.match(read("mobile/src/js/app.js"), /"file_folders" in values\) requestSync/);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/filefolders\.js"/);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/components\/myfiles\.js"/);
  const engine = read("app/sync/engine.py");
  assert.match(engine, /"file_folders": filefolders\.clean_state/, "the computer sends it");
  assert.match(engine, /content\["file_folders"\]/, "a change to it alone is uploaded");
  assert.match(read("web/js/prototype.js"), /my_files_folders: \{[^\n]*released: false/, "a prototype until the owner says");
});
