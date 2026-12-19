// Settings → Contact on every device: email the developer a problem, a question or an idea (web/js/components/contact.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("the email is filled in: the address, a subject, and which Tamkeen it comes from", async () => {
  const src = read("web/js/components/contact.js");
  const { SUPPORT_EMAIL } = await import("../../web/js/safety.js");
  assert.match(src, /import \{ SUPPORT_EMAIL \} from "\.\.\/safety\.js";/);
  assert.match(src, /querySelector\("\.contact-mail"\)\.textContent = SUPPORT_EMAIL;/);
  assert.match(src, />Write to the person who makes Tamkeen\.</);
  // (mailto and mailBody are plain functions: run them without the page)
  const body = src.slice(src.indexOf("export function mailto("), src.indexOf("/** The Contact card."));
  const { mailto, mailBody } = await import(`data:text/javascript,${encodeURIComponent(
    `const SUPPORT_EMAIL = ${JSON.stringify(SUPPORT_EMAIL)};\n${body}`)}`);
  const link = mailto("Tamkeen: a problem", mailBody("problem", { version: "0.59.0", device: "Android" }));
  assert.ok(link.startsWith(`mailto:${SUPPORT_EMAIL}?subject=Tamkeen%3A%20a%20problem&body=`));
  assert.match(decodeURIComponent(link.split("body=")[1]), /^Tamkeen 0\.59\.0 on Android\n\nWhat happened:/);
  assert.equal(mailBody("question", {}), "Tamkeen (version unknown) on (device unknown)\n\n");
});

test("Contact is a Settings section on the computer and on the phones and web app, and the phone build carries it", () => {
  assert.match(read("web/js/components/settingsui.js"), /\{ id: "contact", icon: "message", title: "Contact"/);
  assert.match(read("web/js/components/settingsui.js"), /\{ s: "contact", id: "contact", label: "Contact"/);
  assert.match(read("web/js/pages/settings.js"), /const BUILD = \{[^}]*\bcontact \};/);
  assert.match(read("web/js/pages/settings.js"), /contactCard\(\{ version: status\.version, device, outside: true \}\)/);
  assert.match(read("mobile/src/js/pages/settings.js"), /const BUILD = \{[^}]*\bcontact \};/);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/components\/contact\.js"/);
  assert.match(read("web/js/padscreens.js"), /"data", ("about", )?"contact"]/); // (About: prototype about_page)
});

// ---------- nobody's own details in what we ship ----------

// The Contact page used to show everyone the developer's own email address, rank and unit (until 2026-12-19). What must
// never come back is kept here as fingerprints only, so that this test doesn't tell either.
const PRIVATE = new Set(["2ab829b51ef7799e2b57", "f8c47b723b8e3263f261"]);
const isPrivate = (words) => PRIVATE.has(createHash("sha256").update(words.toLowerCase()).digest("hex").slice(0, 20));
// Mailboxes a person has, unlike an address in a licence or an example
const MAILBOX = /[\w.%+-]+@(?:gmail|googlemail|outlook|hotmail|live|msn|yahoo|icloud|me|aol|proton|protonmail|gmx)\.[a-z.]{2,6}\b|[\w.%+-]+@[\w.-]+\.mil\b/gi;
const CHANGELOGS = ["CHANGELOG.md", "web/changelog.md"];

/** What `files` say that they must not: [file, "an email address" or "a name or unit"]. */
function details(files) {
  const allowed = new Set([/SUPPORT_EMAIL = "([^"]+)"/.exec(read("web/js/safety.js"))[1]]);
  // (podcasts' own public descriptions, offered in the podcast search, name their makers' addresses)
  for (const m of read("web/js/podcast-picks.js").match(MAILBOX) || []) allowed.add(m.toLowerCase());
  const seen = new Map(), found = [];
  const known = (w) => { if (!seen.has(w)) seen.set(w, isPrivate(w)); return seen.get(w); };
  for (const file of files) {
    const text = read(file);
    if ((text.match(MAILBOX) || []).some((m) => !allowed.has(m.toLowerCase()))) found.push([file, "an email address"]);
    if ((text.match(/\b[A-Z][a-z]{5}\b|\b[A-Z]{6}\b/g) || []).some(known)
      || (text.match(/\b[A-Z]{3} [A-Z]{3}\b/g) || []).some(known)) found.push([file, "a name or unit"]);
  }
  return found;
}

test("the only address in what we ship is the support address, and no person's name or unit is in it", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const files = execFileSync("git", ["ls-files", "web", "mobile", "extension", "webapp", "app", "packaging", "licenses",
    "tools/i18n", "docs/*.html", "README.md"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }).split("\n")
    .filter((f) => /\.(js|mjs|css|html|json|md|txt|py|java|kt|swift|xml|plist|gradle|iss|yml|webmanifest)$/.test(f))
    .filter((f) => !/^docs\/app\/|\/vendor\//.test(f) && !CHANGELOGS.includes(f) && existsSync(`${root}/${f}`));
  assert.ok(files.filter((f) => f.startsWith("web/i18n/")).length >= 16 && files.length > 300, "the files were found");
  assert.deepEqual(details(files), []);
});

test("the changelog the app shows has none either", { todo: "v0.59.0's line about Contact waits for the owner, who writes the changelog" }, () => {
  assert.deepEqual(details(CHANGELOGS), []);
});
