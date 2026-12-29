// The phone test's side of the lag recorder (lag.js): `if (await lagLine(req, res, url, here)) return;` first in its server's
// answer. One line a report into <here>/lag-log.jsonl on this PC, with the PC's own time; the file never grows past 5 MB.
import { appendFileSync, statSync } from "node:fs";
import { join } from "node:path";
const MOST = 6000, FULL = 5e6;
export async function lagLine(req, res, url, here) {
  if (url.pathname !== "/lag") return false;
  if (req.method !== "POST") { res.writeHead(405); res.end(); return true; }
  let s = ""; for await (const c of req) { s += c; if (s.length > MOST) { res.writeHead(413); res.end(); return true; } }
  const file = join(here, "lag-log.jsonl"); let size = 0; try { size = statSync(file).size; } catch { /* the first line */ }
  try { const o = JSON.parse(s); if (size < FULL) appendFileSync(file, `${JSON.stringify({ time: new Date().toLocaleString("sv-SE"), ...o })}\n`); res.writeHead(204); } catch { res.writeHead(400); }
  res.end(); return true;
}
