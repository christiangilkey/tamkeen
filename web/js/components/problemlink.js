// "Report a problem" for one part of the app (the owner, 2026-12-04, raids marked Experimental: "Message me regarding
// problems"): the same email as Settings → Contact's "Report a problem" (contact.js), with the part in its subject.
// Nothing is sent by Tamkeen itself: the link opens the learner's own email.

import { h, state } from "../app.js";
import { t } from "../i18n.js";
import { mailBody, mailto } from "./contact.js";

/** Which Tamkeen this is: {version, device, outside}. The computer's page has its version in state.status (and hands
 * links to the system: `outside`); a phone's or the web app's comes from its build's version.js. */
async function thisApp() {
  const status = (state && state.status) || {};
  if (status.version) {
    const ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
    const device = /Windows/i.test(ua) ? "a Windows computer" : /Mac/i.test(ua) ? "a Mac" : /Linux/i.test(ua) ? "a Linux computer" : "a computer";
    return { version: status.version, device, outside: true };
  }
  const w = typeof window !== "undefined" ? window : {};
  const platform = w.Capacitor && typeof w.Capacitor.getPlatform === "function" ? w.Capacitor.getPlatform() : "";
  const device = platform === "ios" ? "iPhone" : platform === "android" ? "Android" : w.TAMKEEN_WEB ? "the web app" : "";
  let version = "";
  try { version = (await import("../version.js")).APP_VERSION || ""; } catch { /* (not a phone build) */ }
  return { version, device, outside: false };
}

/** The link: `topic` (English, for the subject: "raids"), `label` (shown). */
export function problemLink(topic, label = t("Report a problem")) {
  const a = h(`<a class="problem-link"></a>`);
  a.textContent = label;
  const subject = `Tamkeen: a problem with ${topic}`;
  a.href = mailto(subject, mailBody("problem"));
  thisApp().then((app) => {
    a.href = mailto(subject, mailBody("problem", app));
    if (app.outside) { a.target = "_blank"; a.rel = "noopener"; }
  }).catch(() => {});
  return a;
}
