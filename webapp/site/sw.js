// learntamkeen.com/sw.js: retires the service worker the web app had at the top of the site before it moved to /app/
// (2026-11-27; webapp/publish-site.mjs). A browser that had the app here still has that worker; it checks this
// address for a newer one (when a page of the site is opened, or once a day on an open page's own requests) and finds
// this, which takes over and removes itself, so the front page and the sign-in page are never answered from the old
// app's copies. The app's own worker is /app/sw.js. The saved copies themselves are left alone: the app's worker clears
// old builds' copies, and keeps the learner's downloads ("tamkeen-keep-…").
//
// A page of that old app still open (a phone's home-screen app brought back from memory, a tab left open for days) kept
// running the old build after this worker took over (the owner, 2026-12-04: learntamkeen.com showed "the old habitat,
// the old vocab tab and everything" while the site had 0.88.0), and its files were no longer on the site. So each such
// page is loaded again: the old app lived at the top address ("/", its screens after the "#", which a worker isn't
// told), so a page there opens the current app at /app/ (the people it reaches are the old app's own users); any other
// page (the sign-in page, privacy…) loads again at its own address.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const pages = await self.clients.matchAll({ type: "window" }); // the old app's pages (this registration's own)
  await self.registration.unregister();
  for (const page of pages) {
    const url = new URL(page.url);
    const to = /^\/(index\.html)?$/.test(url.pathname) ? new URL("app/" + url.search, url) : url;
    try { await page.navigate(to.href); } catch { /* closed meanwhile, or not ours to load */ }
  }
})()));
