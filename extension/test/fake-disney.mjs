// A local stand-in for Disney+'s web player, for testing the extension's Disney+ part (prototype "disney_plus",
// the light way) without Disney, any account or any sign-in (extension/test/disney-e2e.mjs drives a real Edge
// against it).
//   http://localhost:8951/home          a page of titles (no player)
//   http://127.0.0.1:8951/app/          a blank stand-in for the web app (only so the extension's first tab stays local)
//   http://localhost:8951/play/<id>     the player: markup in the shape of Disney+'s (tests/js/fixtures/disneyplus/
//                                       player.html) around a <video>, its subtitle lines changing with the time,
//                                       one element per line as Disney+ draws them. The lines are written for this
//                                       test; nothing comes from Disney.
// The page keeps a log of anything done to its <video> (window.__videoLog: play, pause, seeking, rate) so the test
// can check that Tamkeen never controls Disney's player.
//   node extension/test/fake-disney.mjs
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
export const PORT = 8951;
export const TITLE = "f63db666-b097-4c61-99c1-b778de2d4ae1";
export const LINES = [["- مرحبا يا صديقي،", "كيف حالك اليوم؟"], ["أنا بخير، شكرا. وأنت؟"], ["الجو جميل جدا هذا الصباح."], ["هل تريد أن نشرب القهوة معا؟"],
  ["نعم، أحب القهوة كثيرا."], ["[موسيقى]"], ["المقهى قريب من البيت."]];
const STEP = 2.5; // seconds a line shows

const SAMPLE = readFileSync(join(root, "tests", "js", "fixtures", "disneyplus", "player.html"), "utf8")
  .replace(/<!--[\s\S]*?-->/, "")
  .replace(/<span class="hive-subtitle-renderer-line">[^<]*<\/span>\s*/g, "") // (the lines come from the script below)
  .replace(`<video class="tk-sample-video" playsinline></video>`, `<video class="tk-sample-video" playsinline muted loop src="/sample.webm"></video>`);

const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{margin:0;background:#040714;color:#f9f9f9;font:16px system-ui}.hero{padding:40px}
.btm-media-player{position:fixed;inset:0;background:#000}disney-web-player{display:block;position:absolute;inset:0}
video{width:100%;height:100%;object-fit:contain;background:#111}
.controls__header{position:absolute;top:18px;left:0;right:0;text-align:center}.title-field{font-size:22px;font-weight:700}.subtitle-field{font-size:15px;color:#cacaca}
.TimedTextOverlay{position:absolute;left:0;right:0;bottom:14%;text-align:center;pointer-events:none}
.hive-subtitle-renderer-line{display:block;font-size:30px;line-height:1.4;text-shadow:0 0 4px #000}</style></head>
<body>${body}</body></html>`;

const home = () => page("Home | Disney+", `<div class="hero"><h1>بيت الأحلام</h1><p>S1:E3 العودة</p><a href="/play/${TITLE}">Play</a></div>`);

const player = () => page("Watch بيت الأحلام | Disney+", `${SAMPLE}
<script>
  window.__videoLog = [];
  const LINES = ${JSON.stringify(LINES)};
  const v = document.querySelector("video");
  for (const ev of ["play", "pause", "seeking", "ratechange"]) v.addEventListener(ev, () => {
    if (ev === "seeking" && v.loop && v.currentTime < 0.1) return; // (the short sample loops by itself)
    __videoLog.push(ev + "@" + v.currentTime.toFixed(1));
  });
  v.play().catch(() => {});
  setTimeout(() => { __videoLog.length = 0; }, 300); // (only what happens after it started counts)
  const cue = document.querySelector(".hive-subtitle-renderer-cue");
  window.__shown = -1;
  if (window.__subsOn === undefined) window.__subsOn = true;
  const t0 = performance.now();
  setInterval(() => {
    const t = (performance.now() - t0) / 1000;
    const i = Math.floor(t / ${STEP}) % LINES.length;
    const want = window.__subsOn && (t % ${STEP}) < ${STEP - 0.4} ? i : -1;
    if (want === window.__shown) return;
    window.__shown = want;
    cue.textContent = "";
    if (want < 0) return;
    for (const line of LINES[want]) {
      const s = document.createElement("span");
      s.className = "hive-subtitle-renderer-line";
      s.textContent = line;
      cue.append(s);
    }
  }, 100);
</script>`);

export function start() {
  const server = createServer((req, res) => {
    const u = new URL(req.url, "http://localhost");
    if (u.pathname === "/sample.webm") {
      const file = join(root, "tests", "fixtures", "chromium-recording.webm");
      if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "content-type": "video/webm" });
      res.end(readFileSync(file));
      return;
    }
    const html = /^\/play\/[\w-]+\/?$/.test(u.pathname) ? player() : u.pathname === "/" || u.pathname === "/home" ? home()
      : u.pathname.startsWith("/app/") ? page("Tamkeen", "<div id=view></div>") : null;
    if (!html) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(html);
  }).listen(PORT);
  return { close() { server.close(); } };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  start();
  console.log(`Fake Disney+ at http://localhost:${PORT}/play/${TITLE}`);
}
