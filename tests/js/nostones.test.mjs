// No Waystone is named where none is (prototype adv_boss_places; waywords.js, bossplaces.js): the lines said with the switch on,
// and the same as ever with it off.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CALM, PLACES } from "../../web/js/game/bossplaces.js";
import { NO_STONE, said } from "../../web/js/game/waywords.js";
import { word } from "../../web/js/game/bossplace-ui.js";
import * as PROTO from "../../web/js/prototype.js";

const read = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8"), STONE = /waystone/i;
test("a way in names no Waystone in any of its lines, and has every line the screen asks for", () => {
  for (const [id, r] of Object.entries({ ...PLACES, ...CALM })) {
    for (const [k, s] of Object.entries(r.way)) if (typeof s === "string") assert.doesNotMatch(s, STONE, `${id} ${k}`);
    for (const k of [...(CALM[id] ? [] : ["away"]), "title", "wake", "shield", "count", "line", "open", "find", "tell", "tellChests"]) assert.ok(r.way[k], `${id} ${k}`);
    assert.equal(word({ place: { row: r } }, "wake", 1), r.way.wake.replace("{0} cards", "1 card")); assert.equal(word({ place: { row: r } }, "wake", 3), r.way.wake.replace("{0}", "3")); // (never "1 cards")
    assert.match(word({ place: { row: r } }, "shield", 1), /answer a flashcard/); assert.match(word({ place: { row: r } }, "shield", 2), /answer 2 flashcards/);
  }
});
test("every line that names a Waystone wherever one is has one without, and is the old one with the switch off", () => {
  for (const [old, now] of Object.entries(NO_STONE)) { assert.match(old, STONE); assert.doesNotMatch(now, STONE); assert.equal(said(old), PROTO.feature("adv_boss_places") ? now : old); }
  assert.equal(said("Anything else"), "Anything else");
  const all = readdirSync(new URL("../../web/js/game/", import.meta.url)).filter((f) => f.endsWith(".js") && f !== "waywords.js").map(read).join("\n");
  for (const old of Object.keys(NO_STONE)) assert.ok(all.includes(JSON.stringify(old)), `still said somewhere: ${old}`);
});
test("the lines said in an area ask its way in first", () => {
  const ui = read("adventure-ui.js"), world = read("advworld-ui.js"), back = read("advresume-ui.js");
  assert.match(ui, /hunt \? PUI\.word\(a, "find"\) \|\| t\("Find the Waystone"\)/); assert.match(ui, /WUI\.lineOf\(e, !!a\.place\)/);
  for (const s of world.match(/t\("[^"]*Waystone[^"]*"\)/g)) assert.ok(world.split(s)[0].slice(-90).includes("place ?"), s);
  assert.match(back, /row \? t\(row\.way\.line/); assert.match(back, /row \? row\.way\.find/);
});
