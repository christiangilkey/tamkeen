// A hidden Edge for the Content tab mock-ups: opens one page at a time and photographs it. Every request for ORIGIN is
// answered from the folders in `roots` (no server is started) and nothing else gets out: any other address answers 404. Always end with close(): it shuts the browser itself.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { tmpdir } from "node:os";

export const ORIGIN = "http://localhost:47123";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff",
  ".md": "text/markdown", ".wasm": "application/wasm", ".txt": "text/plain" };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** `through`: an address let through as it is (the computer app's own server, desk.mjs). */
export async function openBrowser(roots, through = "") {
  const port = 9300 + Math.floor(Math.random() * 500);
  const profile = mkdtempSync(join(tmpdir(), "tk-content-"));
  const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run",
    "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  let target = null;
  for (let k = 0; k < 60 && !target; k++) {
    await sleep(200);
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page"); } catch { /* starting */ }
  }
  if (!target) { edge.kill(); throw new Error("no browser"); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const waiting = new Map(), logs = [];
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.addEventListener("message", async (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (w) m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); return; }
    if (m.method === "Runtime.exceptionThrown") logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method !== "Fetch.requestPaused") return;
    const url = new URL(m.params.request.url);
    if (through && url.origin === through) { send("Fetch.continueRequest", { requestId: m.params.requestId }).catch(() => {}); return; }
    let path = decodeURIComponent(url.pathname);
    const ours = url.origin === ORIGIN || url.hostname === "i.ytimg.com" || /^(christiangilkey\.github\.io|learntamkeen\.com)$/.test(url.hostname);
    if (url.hostname === "i.ytimg.com") path = `/test-art/${path.split("/")[2]}.svg`; // (a video's picture: ours, by its made-up id)
    const site = url.origin !== ORIGIN && /(?:^|\/)(course|grammar|lexicon|books|audiobooks)\/.*$/.exec(path); // (the app's own downloads: ours, from docs/)
    if (site) path = `/${site[0].replace(/^\//, "")}`;
    if (path.endsWith("/")) path += "index.html";
    const file = !ours ? null : roots.map((r) => join(r, path)).find((f) => existsSync(f) && statSync(f).isFile());
    const headers = [{ name: "Cache-Control", value: "no-store" }, { name: "Access-Control-Allow-Origin", value: "*" }];
    if (file) headers.push({ name: "Content-Type", value: TYPES[extname(file)] || "application/octet-stream" });
    send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: file ? 200 : 404, responseHeaders: headers,
      body: file ? readFileSync(file).toString("base64") : "" }).catch(() => {});
  });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "http://*" }, { urlPattern: "https://*" }] });
  return {
    send, logs,
    size: (width, height, mobile = true, scale = 2) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile }),
    js: async (code) => {
      const r = await send("Runtime.evaluate", { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    go: (path) => send("Page.navigate", { url: `${ORIGIN}/${path}` }),
    shot: async (file, clip) => {
      const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) });
      writeFileSync(file, Buffer.from(r.data, "base64"));
    },
    close: async () => {
      try { await Promise.race([send("Browser.close"), sleep(3000)]); } catch { /* closed */ }
      ws.close(); edge.kill();
      await sleep(800);
      try { rmSync(profile, { recursive: true, force: true }); } catch { /* still letting go of it */ }
    },
  };
}
