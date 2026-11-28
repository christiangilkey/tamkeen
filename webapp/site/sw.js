// learntamkeen.com/sw.js: retires the service worker the web app had at the top of the site before it moved to /app/
// (2026-11-27; webapp/publish-site.mjs). A browser that had the app here still has that worker; it checks this
// address for a newer one and finds this, which takes over and removes itself, so the front page and the sign-in
// page are never answered from the old app's copies. The app's own worker is /app/sw.js. The saved copies themselves
// are left alone: the app's worker clears old builds' copies, and keeps the learner's downloads ("tamkeen-keep-…").
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.registration.unregister()));
