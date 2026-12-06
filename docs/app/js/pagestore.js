// The pages of an added file (prototype file_pages), kept on this device only: the browser's IndexedDB, which every
// version has (the computer's window, the phones, the web app). One record per file (by its lesson id):
// {v, made, pages: [{n, w, h, img: Blob, kind: "pdf" | "scan" | "photo", lines: [...pagelayout.js lines]}]}, in the
// order the files were added; a Word or text file among them as {kind: "text", name, text: [{t, para, heading}]}.
// Nothing here is synced or sent anywhere: another device shows the file's text as before.

const DB_NAME = "tamkeen-pages";
const STORE = "files";
let opening = null;

function open() {
  if (opening) return opening;
  opening = new Promise((ok, bad) => {
    if (typeof indexedDB === "undefined") { bad(new Error("no IndexedDB")); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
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

/** Keep `pages` for the file `id` (replacing any kept before). */
export async function savePages(id, pages) {
  if (!id || !Array.isArray(pages) || !pages.length) return;
  await run("readwrite", (s) => s.put({ v: 1, made: Date.now(), pages }, String(id)));
}

/** The kept pages of `id`, or null (none, or no IndexedDB here). */
export async function readPages(id) {
  try {
    const rec = await run("readonly", (s) => s.get(String(id)));
    return rec && Array.isArray(rec.pages) && rec.pages.length ? rec.pages : null;
  } catch { return null; }
}

/** Whether `id` has pages here (counted, so the pictures aren't read). */
export async function hasPages(id) {
  try { return (await run("readonly", (s) => s.count(String(id)))) > 0; } catch { return false; }
}

/** Forget the pages of `id` (the file was removed). */
export async function forgetPages(id) {
  try { await run("readwrite", (s) => s.delete(String(id))); } catch { /* nothing kept */ }
}
