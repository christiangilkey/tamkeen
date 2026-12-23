// The word counts of the texts looked at (coverage.js countText), kept so each text is read once (prototype
// know_about): the browser's IndexedDB, which every version of the app has. Only on this device, never synced: another
// device counts for itself. At most KEEP texts; those counted longest ago go first. A count holds the words of
// a text and how often each comes, about 10-20 KB for a long one, and is thrown away when the text, the word lists or
// the way of counting change (`sig`).

const DB_NAME = "tamkeen-counts";
const STORE = "texts";
/** How many texts are kept. */
export const KEEP = 400;
let opening = null;

function open() {
  if (opening) return opening;
  opening = new Promise((ok, bad) => {
    if (typeof indexedDB === "undefined") { bad(new Error("no IndexedDB")); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE).createIndex("used", "used");
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => bad(req.error);
  }).catch((e) => { opening = null; throw e; });
  return opening;
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((ok, bad) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => ok(req && req.result);
    tx.onerror = () => bad(tx.error);
    tx.onabort = () => bad(tx.error);
  });
}

/** The kept count of text `id`, or null: none, or one made from another version of the text or the word lists. */
export async function readCount(id, sig) {
  try {
    const rec = await run("readonly", (s) => s.get(String(id)));
    return rec && rec.sig === sig && rec.count ? rec.count : null;
  } catch { return null; }
}

/** Keep the count of text `id`. Now and then the oldest beyond KEEP go. Never rejects: without room it is counted again. */
export async function keepCount(id, sig, count) {
  try {
    await run("readwrite", (s) => s.put({ sig, count, used: Date.now() }, String(id)));
    if (Math.random() < 0.05) await tidy();
  } catch { /* no room, or no IndexedDB here */ }
}

async function tidy() {
  const extra = (await run("readonly", (s) => s.count())) - KEEP;
  if (extra <= 0) return;
  await run("readwrite", (s) => {
    let left = extra;
    const req = s.index("used").openCursor();
    req.onsuccess = () => { const at = req.result; if (at && left-- > 0) { at.delete(); at.continue(); } };
    return null;
  });
}
