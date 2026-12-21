// Run with: node --test tests/js/
// Settings → About, Best practices (web/js/components/aboutpage.js, prototype about_page): every tip names the study
// behind it, and tapping that opens the study's topic in Supporting studies (web/whatis-studies.md). The owner
// (2026-12-09): proof under each tip, so students know it isn't made up. So each citation must point at a topic that
// exists and that really discusses that study.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");

/** The citations in the tips: [{ who, sec }]. */
function citations() {
  const src = read("web/js/components/aboutpage.js");
  const consts = Object.fromEntries([...src.matchAll(/^const (\w+) = "([^"]+)";/gm)].map((m) => [m[1], m[2]]));
  return [...src.matchAll(/\{ who: "([^"]+)", sec: (?:"([^"]+)"|(\w+)) \}/g)]
    .map((m) => ({ who: m[1], sec: m[2] || consts[m[3]] }));
}

/** Supporting studies' topics: heading → its text. */
function topics() {
  const md = read("web/whatis-studies.md");
  const out = {};
  for (const part of md.split(/^### /m).slice(1)) {
    const [head, ...rest] = part.split("\n");
    assert.ok(!(head in out), `"${head}" is a topic only once`);
    out[head] = rest.join("\n").split(/^## /m)[0];
  }
  return out;
}

test("every Best practices tip cites at least one study", () => {
  const src = read("web/js/components/aboutpage.js");
  const tips = (src.match(/\{ (?:star: true, )?do: "/g) || []).length;
  const cited = (src.match(/cite: \[\{ who: /g) || []).length;
  assert.equal(tips, 17, "three scores, five tips each, and Reading's textbook and Gemini tips (the owner, 2026-12-10)");
  assert.equal(cited, tips, "each tip has its citation");
});

test("each citation opens a Supporting studies topic that discusses that study", () => {
  const all = topics();
  // (sources that aren't named by an author in the topic's text)
  const named = { DLIFLC: "Defense Language Institute", "ILR speaking levels": "ILR" };
  const cites = citations();
  assert.ok(cites.length >= 15);
  for (const { who, sec } of cites) {
    assert.ok(sec && sec in all, `"${sec}" (for ${who}) is a topic in whatis-studies.md`);
    const author = named[who] || who.split(/,| & | et al\./)[0].trim();
    const year = (who.match(/\d{4}/) || [""])[0];
    assert.ok(all[sec].includes(author), `the "${sec}" topic names ${author}`);
    if (year) assert.ok(new RegExp(`${author}[^\\n]*\\(${year}\\)`).test(all[sec]), `the "${sec}" topic lists ${who} under Studies`);
  }
});

test("every study a topic lists is also in Part 2, the list of every study", () => {
  const md = read("web/whatis-studies.md");
  const [part1, part2] = md.split("## Part 2 · Every study cited");
  const refs = (txt) => new Set(txt.split("\n").filter((l) => l.startsWith("- ")));
  const all = refs(part2);
  for (const r of refs(part1)) assert.ok(all.has(r), `Part 2 lists: ${r.slice(0, 60)}`);
});

test("Reading and Listening each start with a tip marked Start here (the owner, 2026-12-09 and 2026-12-10)", () => {
  const src = read("web/js/components/aboutpage.js");
  const stars = [...src.matchAll(/\{ star: true, do: "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(stars, ["Put your textbook in My files and follow it in class.", "Train your ear with Type what you hear."]);
  for (const [from, to] of [['id: "reading"', 'id: "listening"'], ['id: "listening"', 'id: "speaking"']]) {
    const part = src.slice(src.indexOf(from), src.indexOf(to));
    assert.ok(part.indexOf("star: true") > 0 && part.indexOf("star: true") < part.indexOf("{ do: "), `first in ${from}`);
  }
});

test("the textbook tip: course files in My files, followed in class, words kept with Save (the owner, 2026-12-10)", () => {
  const src = read("web/js/components/aboutpage.js");
  const reading = src.slice(src.indexOf('id: "reading"'), src.indexOf('id: "listening"'));
  assert.match(reading, /Add your course PDFs and textbook files in Content → My files\. Open them in class/);
  assert.match(reading, /press Save to keep it for later/);
  // (the word popup's own button, and My files' own name)
  assert.match(read("web/js/components/wordbubble.js"), /"Saved" : "Save"\}<\/button>/);
  assert.match(read("web/js/pages/library.js"), /label: "My files"/);
});

test("Reading explains meanings in context with a Gemini key, in the app's own words (the owner, 2026-12-10)", () => {
  const src = read("web/js/components/aboutpage.js");
  const reading = src.slice(src.indexOf('id: "reading"'), src.indexOf('id: "listening"'));
  assert.match(reading, /do: "Get each word's meaning in its own sentence\."/);
  // The steps name the real controls (components/aisetup.js, definer.js) and never call the Gemini key free.
  const setup = read("web/js/components/aisetup.js"), definer = read("web/js/definer.js"), help = read("web/js/components/keyhelp.js");
  assert.match(reading, /Settings → Word definitions\. Pick AI explanations and Gemini \(Google\)\. Press Get your Gemini API key/);
  // the owner (2026-12-10): say what Google does with what you send without billing; 2026-12-20: never call the key free
  assert.match(reading, /Without billing set up in AI Studio, Google may use what you send to improve its products, and people at Google may read it, so don't send anything private\./);
  assert.match(read("web/js/components/settingsui.js"), /title: "Word definitions"/);
  assert.match(setup, /<strong>AI explanations<\/strong>/);
  assert.match(definer, /label: "Gemini \(Google\)"/);
  assert.match(setup, /`Get your \$\{info\.short\} API key ↗`/);
  assert.match(help, /You pay Google directly for what you use\./);
  assert.doesNotMatch(reading.match(/how: "Go to Settings → Word definitions[^"]*"/)[0] + help.match(/gemini: \{[\s\S]*?cost: "[^"]*"/)[0], /free/i);
});
