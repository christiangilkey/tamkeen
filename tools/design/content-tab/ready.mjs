// The real web app (mobile/www, built first) with content_doors on and prototype mode off, as an ordinary user will have it, for
// states.mjs and flow.mjs. Made-up data only; browser.mjs lets nothing out.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ART } from "./art.mjs";
import { openBrowser } from "./browser.mjs";
const repo = resolve(import.meta.dirname, "../../.."), www = join(repo, "mobile/www");
const extra = mkdtempSync(join(tmpdir(), "tk-content-art-"));
mkdirSync(join(extra, "test-art")); mkdirSync(join(extra, "js"));
for (const [k, v] of Object.entries(ART)) writeFileSync(join(extra, "test-art", `${k}.svg`), v);
cpSync(join(repo, "docs/app/index.html"), join(extra, "index.html"));
// (the switch as released, whatever it is in this copy; and the list of jobs, which nothing else can reach)
const proto = readFileSync(join(www, "js/prototype.js"), "utf8");
writeFileSync(join(extra, "js/prototype.js"), proto.replace(/(content_doors: \{.*?released: )false/s, "$1true"));
writeFileSync(join(extra, "js/transcribe-service.js"), readFileSync(join(www, "js/transcribe-service.js"), "utf8") + "\nwindow.__jobs = jobs;\n");
/** The browser on that app. Its close() also deletes the files made here. */
export async function openApp() {
  await dliCourse(join(extra, "dli"));
  const b = await openBrowser([extra, www, join(repo, "docs/app"), join(repo, "docs")]);
  return { ...b, close: async () => { await b.close(); rmSync(extra, { recursive: true, force: true }); } };
}
/** More made-up things, after seed.mjs: files of one's own, an audiobook, and one of each state (run in the page). */
export const MORE = `const s = await import("/js/store.js"); const e = (id) => s.lib.episodes.find((x) => x.uid === id);
  const t = Date.now() / 1000; const add = (uid, feed_uid, title, o) => s.lib.episodes.push({ ...e("e1"), uid, guid: uid, feed_uid, title, image: null, transcript_rev: 0, created_at: t - 5e5, ...o });
  if (!s.lib.feeds.some((f) => f.uid === "fv")) {
    const feed = (uid, url, title) => s.lib.feeds.push({ ...s.lib.feeds[0], uid, url, title, image: null, description: "" });
    feed("fv", "local:videos", "My videos"); feed("fa", "local:audio", "My audio"); feed("fk", "https://librivox.org/rss/99", "Cuentos de la selva by Horacio Quiroga");
    add("v1", "fv", "Mi clase del martes", { audio_url: "drive:v1", audio_type: "video/mp4", remote_audio: 1, transcript_rev: 1 }); add("v2", "fv", "La receta de mi tía", { audio_url: "drive:v2", audio_type: "video/mp4", remote_audio: 1 });
    add("a1", "fa", "Entrevista en la plaza", { audio_url: "drive:a1", remote_audio: 1, transcript_rev: 1 });
    for (let i = 1; i < 5; i++) add("k" + i, "fk", "Capítulo " + i, { transcript_rev: i < 3 ? 1 : 0, duration: 900 + i * 60 });
    e("e4").transcribe_requested_at = t;
  }
  const J = window.__jobs; J.set("e3", { status: "transcribing", progress: 42, step: null, waiting: "Writing 8:00–10:00 on this device · about 12 min left" }); J.set("e6", { status: "failed", progress: 0, error: "Groq didn't accept the key. Check it in Settings, then try again." });
  s.saveLibrary(); await s.flushLibrary(); return s.lib.episodes.length;`;

/** A made-up DLI course for `code`, sealed with the made-up key states.mjs sets (32 zero bytes): never the real material. */
async function dliCourse(folder, code = "es") {
  const dli = await import("../../../web/js/dli.js"), key = "A".repeat(43) + "=";
  mkdirSync(folder, { recursive: true });
  const hex = (n) => n.toString(16).padStart(32, "0");
  const words = [["la reunión", "meeting"], ["el informe", "report"], ["la frontera", "border"], ["el acuerdo", "agreement"]];
  const chapters = ["At work", "In the news", "On the road", "Family", "Health", "The weather"].map((title, i) => ({ id: `c${String(i + 1).padStart(3, "0")}`, title, words: words.length, file: hex(i + 1) }));
  for (const c of chapters) writeFileSync(join(folder, `${c.file}.bin`), await dli.sealJson(key, { id: c.id, words: words.map(([text, meaning], i) => ({ n: i + 1, text, meaning, in: [c.id] })) }, { name: c.file }));
  const sheet = hex(99);
  writeFileSync(join(folder, `${sheet}.bin`), await dli.sealBytes(key, new TextEncoder().encode("Ejemplo"), { name: sheet }));
  const index = { v: 1, made: 1, content: { [code]: [{ kind: "deck", id: `${code}-example`, title: "Example vocabulary", short: "Example", words: chapters.length * words.length, chapters },
    { kind: "file", id: sheet, title: "Example worksheet", name: "worksheet.txt", type: "text/plain", size: 7, group: "Worksheets" }] } };
  writeFileSync(join(folder, "index.bin"), await dli.sealJson(key, index, { name: "index" }));
}
