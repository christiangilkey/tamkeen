// Folders in My files (prototype my_files_folders, web/js/filefolders.js): making, renaming and deleting folders, moving
// things in and out, folders in folders, the three orders, and two devices' changes put together (the twin of
// app/filefolders.py).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GONE_DAYS, MAX_FOLDERS, cleanState, countByFolder, dropFolder, dropFolders, dropManyPreview, dropPreview, folderKey, folderOf, folderParents, folderPath, folderTree,
  foldersInside, inFolder, itemKey, lessonKey, liveFolders, makeFolder, mergeStates, moveFolder, nestFolder, placeItem,
  renameFolder, setSort, sortOf,
} from "../../web/js/filefolders.js";

const DAY = 86400;
const items = [{ uid: "e1111" }, { uid: "e2222" }, { key: lessonKey("abc123") }, { id: "v3333" }];
const EMPTY = { folders: {}, places: {}, order: {}, sort: { by: "new", updated: 0 } };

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
  assert.deepEqual(dropPreview(s, "newsfold"), { folders: 0, things: 1, to: "", toName: "" });
  s = dropFolder(s, "newsfold", 13);
  assert.equal(liveFolders(s).length, 0);
  assert.equal(folderOf(s, "e1111"), "", "its things go back to the top level");
  assert.deepEqual(inFolder(s, items, "").map(itemKey), items.map(itemKey));
  assert.equal(placeItem(s, "e2222", "newsfold", 14).places.e2222, undefined, "nothing can go into a deleted folder");
});

test("two devices: each folder and each place, the one changed last wins", () => {
  const base = makeFolder({}, { id: "folderaa", name: "A" }, 10);
  const phone = placeItem(renameFolder(base, "folderaa", "Phone's name", 20), "e1111", "folderaa", 21);
  const comp = placeItem(makeFolder(base, { id: "folderbb", name: "B" }, 30), "e1111", "folderbb", 31);
  const one = mergeStates(phone, comp, 40), two = mergeStates(comp, phone, 40);
  assert.deepEqual(one, two, "the same either way round");
  assert.equal(folderOf(one, "e1111"), "folderbb", "moved last on the computer");
  assert.deepEqual(liveFolders(one).map((f) => f.name), ["B", "Phone's name"], "newest first");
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
  // the order chosen last wins
  const az = setSort(base, "az", 70), mine = setSort(base, "mine", 71);
  assert.equal(sortOf(mergeStates(az, mine, 80)), "mine");
  assert.equal(sortOf(mergeStates(mine, az, 80)), "mine");
});

test("junk is dropped and the setting stays bounded", () => {
  assert.deepEqual(cleanState("not json"), EMPTY);
  assert.deepEqual(cleanState({ folders: [1, 2], places: "x", order: [], sort: { by: "zz", updated: 9 } }), EMPTY);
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

test("the three orders: newest first (the start), A to Z with numbers in order, and My order", () => {
  let s = {};
  for (const [i, n] of ["Apples", "Unit 10", "unit 2"].entries()) s = makeFolder(s, { id: `fold000${i}`, name: n }, i + 1);
  const names = () => liveFolders(s).map((f) => f.name);
  assert.equal(sortOf(s), "new");
  assert.deepEqual(names(), ["unit 2", "Unit 10", "Apples"]);
  s = setSort(s, "az", 5);
  assert.deepEqual(names(), ["Apples", "unit 2", "Unit 10"]);
  assert.deepEqual(setSort(s, "az", 6), s, "picked again: nothing changes");
  assert.deepEqual(setSort(s, "sideways", 6), s, "an order that doesn't exist: nothing changes");
  assert.deepEqual(liveFolders(s, "", undefined, "new").map((f) => f.name), ["unit 2", "Unit 10", "Apples"], "asked for one order");
  s = setSort(s, "mine", 7);
  assert.deepEqual(names(), ["unit 2", "Unit 10", "Apples"], "My order before any drag: newest first");
});

const names = (s, lang, under) => liveFolders(s, lang, under).map((f) => f.name);
const four = () => {
  let s = {};
  for (const [i, n] of ["Unit 3", "Homework", "Unit 10", "Unit 2"].entries()) s = makeFolder(s, { id: `fold000${i}`, name: n, lang: "ar" }, i + 1);
  return s;
};

test("dragging folders: it switches to My order, which stays when another order is picked", () => {
  let s = four();
  assert.deepEqual(names(s, "ar"), ["Unit 2", "Unit 10", "Homework", "Unit 3"], "newest first");
  assert.deepEqual(moveFolder(s, "fold0002", "fold0001", "ar", 9), s, "dropped where it was: nothing changes");
  s = moveFolder(s, "fold0000", "fold0003", "ar", 10); // Unit 3 to the top
  assert.equal(sortOf(s), "mine");
  assert.deepEqual(names(s, "ar"), ["Unit 3", "Unit 2", "Unit 10", "Homework"]);
  assert.equal(Object.keys(s.order).length, 4, "the first drag gives every folder its spot");
  const before = JSON.stringify(s.order);
  s = moveFolder(s, "fold0001", "fold0003", "ar", 11); // Homework between Unit 3 and Unit 2
  assert.deepEqual(names(s, "ar"), ["Unit 3", "Homework", "Unit 2", "Unit 10"]);
  const changed = Object.keys(s.order).filter((id) => JSON.stringify(s.order[id]) !== JSON.stringify(JSON.parse(before)[id]));
  assert.deepEqual(changed, ["fold0001"], "after that only the moved folder changes");
  s = setSort(s, "az", 12);
  assert.deepEqual(names(s, "ar"), ["Homework", "Unit 2", "Unit 3", "Unit 10"]);
  assert.deepEqual(names(setSort(s, "mine", 13), "ar"), ["Unit 3", "Homework", "Unit 2", "Unit 10"], "My order is still there");
  // dragged while A to Z: My order becomes what showed, with the drag
  s = moveFolder(s, "fold0002", "fold0001", "ar", 14); // Unit 10 to the top of the A to Z list
  assert.equal(sortOf(s), "mine");
  assert.deepEqual(names(s, "ar"), ["Unit 10", "Homework", "Unit 2", "Unit 3"]);
  s = makeFolder(s, { id: "foldnew1", name: "Apples", lang: "ar" }, 15);
  assert.deepEqual(names(s, "ar"), ["Unit 10", "Homework", "Unit 2", "Unit 3", "Apples"], "in My order a new folder goes at the end");
  s = renameFolder(s, "fold0001", "Aaa homework", 16);
  assert.equal(names(s, "ar")[1], "Aaa homework", "renaming doesn't move it");
  s = dropFolder(s, "fold0002", 17);
  assert.equal(s.order.fold0002, undefined, "a deleted folder's spot goes too");
  assert.deepEqual(names(s, "ar"), ["Aaa homework", "Unit 2", "Unit 3", "Apples"]);
  // another language with nothing dragged yet: newest first, and its new folders get no spot
  s = makeFolder(s, { id: "foldes01", name: "Zeta", lang: "es" }, 18);
  s = makeFolder(s, { id: "foldes02", name: "Alfa", lang: "es" }, 19);
  assert.deepEqual(names(s, "es"), ["Alfa", "Zeta"]);
  assert.equal(s.order.foldes02, undefined);
});

test("two devices: a drag on one and a rename on the other both stay", () => {
  const base = moveFolder(four(), "fold0000", "fold0003", "ar", 10); // Unit 3 to the top
  const phone = renameFolder(base, "fold0003", "Unit two", 20);
  const comp = moveFolder(base, "fold0001", "fold0000", "ar", 21); // Homework to the top
  const m = mergeStates(phone, comp, 30);
  assert.deepEqual(m, mergeStates(comp, phone, 30));
  assert.deepEqual(names(m, "ar"), ["Homework", "Unit 3", "Unit two", "Unit 10"]);
  // a folder from a device from before dragging (no spot) goes after the dragged ones, even an older one
  const old = { folders: { ...m.folders, foldold1: { id: "foldold1", name: "Aardvark", lang: "ar", made: 0.5, updated: 5 } }, places: {} };
  assert.deepEqual(names(mergeStates(m, old, 30), "ar"), ["Homework", "Unit 3", "Unit two", "Unit 10", "Aardvark"]);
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
  s = setSort(s, "mine", 5);
  const at = (under) => names(s, "ar", under);
  assert.deepEqual(at(""), ["Homework", "Level 2"], "only the top ones at the top");
  assert.deepEqual(at("level002"), ["Unit 3"]);
  assert.deepEqual(at("unit0003"), ["Week 1"]);
  assert.equal(liveFolders(s, "ar").length, 4, "left out: every folder (the Move list)");
  assert.deepEqual(folderPath(s, "week0001").map((f) => f.name), ["Level 2", "Unit 3", "Week 1"]);
  assert.deepEqual([...foldersInside(s, "level002")].sort(), ["unit0003", "week0001"]);
  const tree = (skip) => folderTree(s, "ar", skip).map(({ folder, depth }) => `${depth}:${folder.name}`);
  assert.deepEqual(tree(), ["0:Homework", "0:Level 2", "1:Unit 3", "2:Week 1"], "the Move list: each folder under the one it is in");
  assert.deepEqual(tree("unit0003"), ["0:Homework", "0:Level 2"], "moving Unit 3: not into itself or Week 1");
  assert.deepEqual(nestFolder(s, "level002", "week0001", 6), s, "never into a folder it holds");
  assert.deepEqual(nestFolder(s, "level002", "level002", 6), s, "never into itself");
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
  assert.throws(() => makeFolder(s, { name: " " }), /no name/);
});

test("deleting a folder moves what is in it up one level; its folders keep what is in them", () => {
  let s = makeFolder({}, { id: "level002", name: "Level 2", lang: "ar" }, 1);
  s = makeFolder(s, { id: "unit0003", name: "Unit 3", lang: "ar", parent: "level002" }, 2);
  s = makeFolder(s, { id: "week0001", name: "Week 1", lang: "ar", parent: "unit0003" }, 3);
  s = placeItem(s, "e1111", "unit0003", 4);
  s = placeItem(s, "e2222", "week0001", 5);
  assert.deepEqual(dropPreview(s, "unit0003"), { folders: 1, things: 1, to: "level002", toName: "Level 2" });
  s = dropFolder(s, "unit0003", 9);
  assert.equal(folderParents(s).week0001, "level002", "its folder moves up into Level 2");
  assert.equal(folderOf(s, "e1111"), "level002", "its file too");
  assert.equal(folderOf(s, "e2222"), "week0001", "what was in Week 1 stays in it");
  assert.equal(s.places[folderKey("unit0003")], undefined, "its own place goes");
  assert.equal(folderParents(makeFolder(s, { id: "orphan01", name: "X", parent: "unit0003" }, 10)).orphan01, "", "made in a deleted folder: at the top");
  s = dropFolder(s, "level002", 11);
  assert.equal(folderParents(s).week0001, "", "deleted at the top: up to My files");
  assert.equal(folderOf(s, "e1111"), "");
  // a parent deleted on another device: its folders show at the top, and nothing is lost
  const there = dropFolder(makeFolder({}, { id: "gonepar1", name: "P" }, 1), "gonepar1", 30);
  const here = makeFolder(makeFolder({}, { id: "gonepar1", name: "P" }, 1), { id: "childaa1", name: "C", parent: "gonepar1" }, 20);
  assert.equal(folderParents(mergeStates(here, there, 40)).childaa1, "");
});

test("deleting several folders at once (prototype folder_select): each one's things move up a level, nothing is lost", () => {
  let s = makeFolder({}, { id: "level002", name: "Level 2", lang: "ar" }, 1);
  s = makeFolder(s, { id: "unit0003", name: "Unit 3", lang: "ar", parent: "level002" }, 2);
  s = makeFolder(s, { id: "unit0004", name: "Unit 4", lang: "ar", parent: "level002" }, 3);
  s = makeFolder(s, { id: "unit0005", name: "Unit 5", lang: "ar", parent: "level002" }, 4);
  s = makeFolder(s, { id: "week0001", name: "Week 1", lang: "ar", parent: "unit0004" }, 5);
  s = placeItem(s, "e1111", "unit0003", 6);
  s = placeItem(s, "e2222", "unit0004", 7);
  s = placeItem(s, "e3333", "week0001", 8);
  assert.deepEqual(dropManyPreview(s, ["unit0003", "unit0004", "unit0004"]), { folders: 1, things: 2, to: "level002", toName: "Level 2" });
  assert.deepEqual(dropManyPreview(s, []), { folders: 0, things: 0, to: "", toName: "" });
  s = dropFolders(s, ["unit0003", "unit0004"], 9);
  assert.deepEqual(liveFolders(s, "ar", "level002").map((f) => f.id).sort(), ["unit0005", "week0001"], "the third stays; Week 1 moves up");
  assert.equal(folderOf(s, "e1111"), "level002");
  assert.equal(folderOf(s, "e2222"), "level002");
  assert.equal(folderOf(s, "e3333"), "week0001", "what was in Week 1 stays in it");
  assert.deepEqual(dropFolders(s, ["nosuch01"], 10), cleanState(s), "an unknown folder changes nothing");
});

test("the delete question counts what the folders' rows show, not places left by removed files or other languages", () => {
  // (Temkeen Main Chat, 2026-12-10: Homework "1 thing" and Unit 3 "0 things" ticked, and the question said "The 2 things")
  let s = makeFolder({}, { id: "homework", name: "Homework", lang: "ar" }, 1);
  s = makeFolder(s, { id: "unit0003", name: "Unit 3", lang: "ar" }, 2);
  s = makeFolder(s, { id: "spanish1", name: "Tarea", lang: "es", parent: "unit0003" }, 3); // (another language's folder)
  s = placeItem(s, "e1111", "homework", 4); // (shown)
  s = placeItem(s, "e9999", "homework", 5); // (a file since removed: its place is still on record)
  const shown = ["e1111"];
  const counts = countByFolder(s, shown, (k) => k);
  const view = { counts, lang: "ar" };
  const row = (id) => (counts[id] || 0) + liveFolders(s, "ar", id).length; // (as My files' rows count: filesHead countOf)
  assert.equal(row("homework") + row("unit0003"), 1);
  const p = dropManyPreview(s, ["homework", "unit0003"], view);
  assert.equal(p.folders + p.things, 1, "the question says 1, as the rows do");
  assert.deepEqual(dropPreview(s, "homework", view), { folders: 0, things: 1, to: "", toName: "" });
  assert.deepEqual(dropPreview(s, "unit0003", view), { folders: 0, things: 0, to: "", toName: "" });
  assert.equal(dropManyPreview(s, ["homework", "unit0003"]).things, 2, "without the view, every place on record counts (as before)");
  // Deleting still moves everything, the hidden ones too: nothing is lost.
  s = dropFolders(s, ["homework", "unit0003"], 9);
  assert.equal(folderOf(s, "e9999"), "");
  assert.equal(folderParents(s).spanish1, "");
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
  assert.match(read("web/js/prototype.js"), /my_files_folders: \{[^\n]*released: true/, "released in v0.89.0 (the owner, 2026-12-07)");
});
