// Puts Tamkeen on its own address, https://learntamkeen.com, the GitHub repo christiangilkey/learntamkeen whose GitHub
// Pages site has that domain:
// - at the top, the front page (webapp/site: index.html, site.css, forward.js), the sign-in page the owner sends his
//   students (signin/), the DLI students' link (dli/, prototype "dli_link"), and the privacy, terms and cookie pages;
// - in /app/, a copy of the built web app (docs/app, made by build-web.mjs). It moved there from the top on
//   2026-11-27; the learner's saved data didn't move with it because there was nothing to move: a browser keeps a
//   site's storage for the whole address (learntamkeen.com), not per folder. forward.js sends old links, home-screen
//   installs and "Share → Tamkeen" on to /app/, and the top's sw.js retires the old app's service worker there.
// The old address (christiangilkey.github.io/tamkeen/app/) stays as it is: installed apps fetch dictionaries, books
// and courses from there.
//
// Run at every release, after build-web.mjs:   node webapp/publish-site.mjs <the learntamkeen repo's folder>
// It lays the site out, commits and pushes (nothing to push when nothing changed). With --no-push it only lays the
// site out (for a look, or a test), leaving git alone.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const push = !args.includes("--no-push");
const site = args.find((a) => !a.startsWith("--"));
if (!site || !existsSync(site) || (push && !existsSync(join(site, ".git")))) throw new Error("Give the folder of the learntamkeen repo (a git checkout).");
const app = join(root, "docs", "app");
if (!existsSync(join(app, "index.html"))) throw new Error("No web app build in docs/app: run webapp/build-web.mjs first.");
// The sign-in page uses the app's own files (its age check: "../app/js/onlineage.js"). A build older than the page
// (made before a file was renamed: agegate.js became onlineage.js, 2026-12-06) would leave it a missing file.
for (const page of ["signin/signin.js", "dli/dli.js"]) {
  const src = readFileSync(join(root, "webapp", "site", page), "utf8");
  for (const m of src.matchAll(/from\s+"\.\.\/app\/([^"]+)"/g)) {
    if (!existsSync(join(app, m[1]))) throw new Error(`${page} needs app/${m[1]}, which docs/app doesn't have: run webapp/build-web.mjs first.`);
  }
}

// Everything but git's own folder goes, so files the site no longer has don't linger.
for (const name of readdirSync(site)) if (name !== ".git") rmSync(join(site, name), { recursive: true, force: true });
cpSync(join(root, "webapp", "site"), site, { recursive: true }); // the front page, the sign-in page, the old worker's retirement
cpSync(app, join(site, "app"), { recursive: true });
// Where the app's scripts were before the move (js/…): a page of the old app still open asks for them when it opens a
// screen it hadn't loaded yet, and webapp/old-app-stub.js sends it on to the current app (the owner's Mac, 2026-12-04).
const stub = readFileSync(join(root, "webapp", "old-app-stub.js"));
for (const rel of readdirSync(join(app, "js"), { recursive: true })) {
  if (!/\.m?js$/.test(rel)) continue;
  mkdirSync(dirname(join(site, "js", rel)), { recursive: true });
  writeFileSync(join(site, "js", rel), stub);
}
for (const name of ["privacy.html", "terms.html", "cookies.html", "style.css", "icon.png"]) {
  if (existsSync(join(root, "docs", name))) cpSync(join(root, "docs", name), join(site, name));
}
writeFileSync(join(site, "CNAME"), "learntamkeen.com\n");  // GitHub Pages' custom domain
writeFileSync(join(site, ".nojekyll"), "");                 // served as they are, folders starting with _ too

const version = (/APP_VERSION = "([^"]+)"/.exec(readFileSync(join(app, "js", "version.js"), "utf8")) || [])[1] || "?";
if (!push) { console.log(`learntamkeen.com laid out in ${site} (web app ${version}); not committed.`); process.exit(0); }
const git = (...a) => execFileSync("git", ["-C", site, ...a], { encoding: "utf8" }).trim();
git("add", "-A");
if (!git("status", "--porcelain")) { console.log("learntamkeen.com already has this build."); process.exit(0); }
git("commit", "-q", "-m", `Web app ${version}`);
git("push", "-q", "origin", "HEAD");
console.log(`learntamkeen.com: web app ${version} pushed.`);
