// The performance pass (2026-12-04): the web app's first screen waited for every page and the whole game (460
// files) before it showed anything. Each page is now fetched when it is first opened (app.js PAGES).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const SHELLS = ["web/js/app.js", "mobile/src/js/app.js"];

for (const shell of SHELLS) {
  test(`${shell}: no page is imported up front, and every route's page can be fetched`, () => {
    const s = read(shell);
    assert.doesNotMatch(s, /^import \* as \w+ from "\.\/(pages\/|web-youtube|web-sites)/m, "a page imported at the start again");
    const pages = new Set([...s.matchAll(/^ {2}(\w+): lazy\(\(\) => import\("([^"]+)"\)\),$/gm)].map((m) => m[1]));
    assert.ok(pages.size >= 12, "the PAGES list");
    const routes = [...s.matchAll(/^ {2}\[\/.*?\/, "(\w+)", /gm)].map((m) => m[1]);
    assert.ok(routes.length >= 17, "the routes");
    for (const r of routes) assert.ok(pages.has(r), `route to "${r}" has a page to fetch`);
    assert.match(s, /const mod = await importAgain\(PAGES\[\w+\]\);.*\n\s+if \(turn !== routeTurn\) return;/, "a page left while its files arrive is not drawn");
    assert.match(s, /warmPages\(\);/, "the other pages are fetched quietly after the first is up");
  });

  test(`${shell}: what changes things as it loads still loads at the start`, () => {
    const s = read(shell);
    // dliclass.js shows or hides the Class tab; boat.js and pondscenes.js rename the fishing spots and fish that
    // other screens (rolls, friends' aquariums) show.
    for (const f of ["./dliclass.js", "./game/boat.js", "./game/pondscenes.js"]) assert.ok(s.includes(`import "${f}";`), f);
  });
}

test("a page whose files failed to arrive is fetched again next time", async () => {
  const src = read("web/js/app.js").match(/^const lazy = .*$/m)[0];
  const lazy = new Function(`${src}; return lazy;`)();
  let calls = 0;
  const load = lazy(() => (++calls === 1 ? Promise.reject(new Error("offline")) : Promise.resolve({ ok: 1 })));
  await assert.rejects(load(), /offline/);
  assert.deepEqual(await load(), { ok: 1 });
  assert.deepEqual(await load(), { ok: 1 });
  assert.equal(calls, 2, "kept once it arrived");
});
