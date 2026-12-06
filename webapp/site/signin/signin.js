// learntamkeen.com/signin: the short link the owner sends his students. One "Sign in with Google" button, with the
// age check before it. This page doesn't sign in by itself: it hands over to the web app (/app/#/signin), which makes
// its usual trip to Google's page and back (mobile/src/js/app.js goToGoogleSignIn / finishWebSignIn), so there is
// one sign-in, the app's own. The age answer goes with it through the site's own storage (HANDOFF_KEY), never in
// the address; the app saves it as the setting `online_from`, as its own age question does (web/js/onlineage.js).

import { onlineAge, onlineFrom, opensOn, ONLINE_MIN_AGE } from "../app/js/onlineage.js";

export const HANDOFF_KEY = "tk_site_signin"; // read once by the app (siteSignIn in mobile/src/js/app.js)

const $ = (id) => document.getElementById(id);

/** The app's saved age answer on this device ("" when there is none): its settings in IndexedDB "aps", read only.
 *  A device that never opened the app has no such database, and opening it must not create an empty one (the app
 *  would then find no tables): the upgrade a new database needs is stopped, so nothing is made. */
function savedAge() {
  return new Promise((resolve) => {
    let req;
    try { req = indexedDB.open("aps"); } catch { resolve(""); return; }
    req.onupgradeneeded = () => { try { req.transaction.abort(); } catch { /* aborting is the point */ } };
    req.onerror = () => resolve("");
    req.onblocked = () => resolve("");
    req.onsuccess = () => {
      const db = req.result;
      try {
        const get = db.transaction("kv", "readonly").objectStore("kv").get("settings");
        get.onsuccess = () => { db.close(); resolve(String((get.result && get.result.online_from) || "")); };
        get.onerror = () => { db.close(); resolve(""); };
      } catch { db.close(); resolve(""); }
    };
  });
}

function youngText(value) {
  const when = opensOn(value);
  return `Classes, Friends and chat open when you turn ${ONLINE_MIN_AGE}${when ? ` (${when})` : ""}. `
    + "You can still sign in, to keep your words in step on your devices through your own Google Drive.";
}

async function start() {
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString(undefined, { month: "long" }));
  for (const [i, name] of months.entries()) $("month").append(new Option(name, String(i + 1)));
  for (let y = now.getFullYear(); y > now.getFullYear() - 110; y--) $("year").append(new Option(String(y), String(y)));

  let age = ""; // "ok", "YYYY-MM" (the month the learner turns 16) or "" (not answered)
  const known = await savedAge();
  if (onlineAge(known) !== "ask") { // answered before in the app on this device: not asked again
    age = known;
    $("age").hidden = true;
    $("go").disabled = false;
  }
  const show = () => {
    const young = !!age && onlineAge(age) === "young";
    $("young").hidden = !young;
    if (young) $("young").textContent = youngText(age);
  };
  const pick = () => {
    age = onlineFrom($("year").value, $("month").value);
    $("go").disabled = !age;
    show();
  };
  $("month").onchange = pick;
  $("year").onchange = pick;
  show();

  $("form").onsubmit = (e) => {
    e.preventDefault();
    if (!age) return;
    $("go").disabled = true;
    try { localStorage.setItem(HANDOFF_KEY, JSON.stringify({ age, at: Date.now() })); } catch { /* storage off: the app asks */ }
    location.href = "../app/#/signin";
  };
}

start();
