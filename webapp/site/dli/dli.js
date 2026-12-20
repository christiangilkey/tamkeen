// learntamkeen.com/dli: the link for DLI students (prototype "dli_link"; the owner, 2026-12-20: "one for students which
// activates once they put in the im a dli student check mark, and we may need a new link for this"). It opens the app with
// "I'm a DLI student" already ticked, on to choosing the language studied at DLI. Nobody has to sign in, and nothing is
// unlocked: the DLI material still needs its password. As on the sign-in page (../signin/signin.js), the answer goes to
// the app through the site's own storage (HANDOFF_KEY); the app reads it once (siteDli in mobile/src/js/app.js).
// Until the prototype is released this address does what any unknown one does (../404.html): on to the front page.

import { feature } from "../app/js/prototype.js";

export const HANDOFF_KEY = "tk_site_dli";

if (feature("dli_link")) {
  try { localStorage.setItem(HANDOFF_KEY, JSON.stringify({ at: Date.now() })); } catch { /* storage off: the app opens unticked */ }
  location.replace("../app/#/dli"); // (replace: the back button doesn't land here and open the app again)
} else {
  location.replace("../");
}
