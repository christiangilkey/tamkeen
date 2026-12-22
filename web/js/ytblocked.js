// What Tamkeen offers when YouTube answers "Sign in to confirm you're not a bot" about a video (ytcaptions.js
// CaptionError code "blocked"). Pure (no page), so it is unit-tested (tests/js/ytblocked.test.mjs);
// components/geminicaptions.js draws it.
//
// Why there is no way around it (the owner's rule: never break a site's terms; checked 2026-12-08):
// YouTube puts that question to requests it takes for automated ones. The web app can't ask YouTube itself (browsers
// don't let a page read another site), so it asks through Tamkeen's go-between server, which runs in a data centre,
// and YouTube asks it for some requests and not others, with no pattern seen (2026-12-19: 3 of 4 refused videos opened
// later). Asking again as another kind of YouTube app, or from the Tamkeen browser
// extension (YouTube refuses requests marked as coming from an extension, and its caption files then need YouTube's
// "proof of origin" token, made by its anti-bot code), would all be getting around that check, so Tamkeen doesn't.
// Prototype yt_key_or_extension (the owner, 2026-12-20): for DLI students the web app doesn't ask the go-between for
// captions at all. A video opens by the browser extension or the learner's own Gemini key (`neededOffer`), and this popup
// is then not seen.
// What is allowed: YouTube's own embedded player, which shows the video with YouTube's captions (it asks from the
// learner's own browser); the learner copying YouTube's transcript from its page; Google's Gemini watching the video
// from its link (Google offers that to anyone with a key); or the installed Tamkeen app, which asks YouTube from the learner's own connection like YouTube's own apps do.

import { dliState } from "./dli.js";
import { feature } from "./prototype.js";
import { cleanKey, keyProvider } from "./definer.js";
import { MAX_SECONDS } from "./ytgemini.js";

/**
 * Where this learner's YouTube captions come from in the web app: the one place that decides it. `s`: their settings.
 * "own": the browser extension or their own Gemini key (DLI students: the owner, 2026-12-20).
 * "shared": YouTube asked through the go-between, as always (everyone else; the owner hasn't decided about them).
 * Later, a paying learner's captions come out of their monthly allowance (the owner, 2026-12-20): a third answer here,
 * asked before the DLI one. There is no paid plan yet, so nothing of it is built or shown.
 */
export const captionsFrom = (s) => (dliState(s || {}).student ? "own" : "shared");

/** Prototype yt_key_or_extension, in the web app, for a learner whose captionsFrom is "own": captions come from
 *  the browser extension or the learner's own Gemini key, and nothing that needs YouTube's "player" answer (captions,
 *  the lists' tags, the dubbed soundtrack) is asked for through the go-between. Never true in the installed apps: they ask from the learner's own connection. */
export const ownCaptionsOnly = (s) => typeof window !== "undefined" && window.TAMKEEN_WEB === true
  && feature("yt_key_or_extension") && captionsFrom(s) === "own";

/**
 * The words and buttons of the popup under ownCaptionsOnly, for a learner without the extension. `hasKey`, `seconds`,
 * `maxSeconds`, `paste`: as blockedOffer's; `phone`: Chrome's extensions don't run there, so the Tamkeen app takes the
 * extension's place.
 * `primary`: "gemini" (the key is set), "key" (add one) or null (too long for Gemini). `alt`, the way without a key:
 * "extension" or "app". `showAlt`: shown at once (with a key set, only after Gemini couldn't). `others`: for the paste
 * screen, as blockedOffer's. Never call the key free: what Google charges is between it and the learner.
 */
export function neededOffer({ hasKey = false, phone = false, seconds = 0, maxSeconds = 3600, paste = false } = {}) {
  const long = Number(seconds) > maxSeconds;
  const alt = phone ? "app" : "extension";
  const base = { long, alt, paste, others: hasKey && !long ? ["gemini"] : [] };
  const without = phone ? "the Tamkeen app can usually open it." : "the Chrome extension can open it.";
  if (long) {
    return { ...base, title: "Too long for Gemini", primary: null, showAlt: true, more: "",
      text: `Gemini takes videos up to an hour. For a longer one, ${without}` };
  }
  if (hasKey) {
    return { ...base, title: "Make captions with Gemini", primary: "gemini", showAlt: false,
      text: "Gemini watches the video and writes its captions, with words you can tap.",
      more: "" }; // (its line says what the video costs)
  }
  return { ...base, title: "YouTube videos need a Gemini key", primary: "key", showAlt: true,
    text: phone ? "Add your own key once, in Settings. If you don't want one, get the Tamkeen app instead: it can usually open YouTube videos without a key."
      : "Add your own key once, in Settings. If you don't want one, get the Chrome extension instead.",
    more: "With a key, most videos cost a few US cents." };
}

/**
 * The popup's words and buttons. `web`: the web app (else an installed app, whose own connection was asked);
 * `hasKey`: a Gemini key is set; `seconds`: the video's length when known (0 unknown); `maxSeconds`: the longest
 * video Gemini captions in one go (ytgemini.js MAX_SECONDS); `paste`: pasting YouTube's own transcript is possible
 * (the web app on a computer, ytpaste.js).
 * `primary`, the one main button: "watch" (the video in YouTube's own player inside Tamkeen, with YouTube's own
 * captions), "paste", "gemini" (make captions with the key), "key" (an installed app: add a Gemini key first) or null.
 * `others`: the quieter buttons, in order ("watch", "app": get the Tamkeen app, "gemini"). `long`: too long for Gemini.
 * The web app (2026-12-19): the refusal isn't about this one video but about the go-between's address
 * (measured that day: 4 of 6 videos refused, all 18 the week before), so the words never say to try another one, the
 * main button is something that works at once, and nobody is sent off to get an AI key (Gemini shows only to a learner
 * who has one already; not so in prototype yt_key_or_extension, neededOffer above).
 */
export function blockedOffer({ web = false, hasKey = false, seconds = 0, maxSeconds = 3600, paste = false } = {}) {
  const long = Number(seconds) > maxSeconds;
  const gemini = hasKey && !long ? ["gemini"] : [];
  if (web) {
    const title = "YouTube won't share this video's captions right now";
    if (paste) {
      const text = "YouTube won't share these captions now, and Tamkeen doesn't try to get around it. Some videos open and some don't; this one may open if you try later. Or copy them and paste them here.";
      return { title, text, more: "", long, primary: "paste", others: ["watch", ...gemini] };
    }
    return { title, long, primary: "watch", others: ["app", ...gemini],
      text: "Some videos open and some don't. This one may open if you try again later. You can watch it here now, but you can't tap the words.",
      more: "The free Tamkeen app can usually open these videos with words you can tap." };
  }
  const text = "YouTube asked this connection to prove it's a person before it shares this video's captions. That usually passes after a while. Google's Gemini can watch the video itself and write the captions now.";
  return { title: "YouTube won't share these captions right now", text, more: "", long, primary: long ? null : hasKey ? "gemini" : "key", others: [] };
}

/** The quiet line over the web app's list of videos once YouTube has refused one (mobile/src/js/web-youtube.js), so
 *  nobody taps through the whole list to find out. */
export const REFUSED_LINE = "Some videos open with words you can tap and some don't: YouTube decides each time. One that didn't may open later, and you can still watch it here.";

/** Whether the popup offers a box for a Gemini key (prototype yt_gemini_key_web): the web app, no key yet, and a video
 *  Gemini can take (an hour at most). Every web-app learner, not only DLI students. */
export function offersKeyBox({ web, hasKey, seconds, maxSeconds = MAX_SECONDS, on = feature("yt_gemini_key_web") }) {
  return !!(on && web && !hasKey && !(Number(seconds) > maxSeconds));
}

/** What is clearly wrong with a pasted Gemini key, or "" when it may be right. Only the plainly wrong is turned away
 *  (nothing, a web address, another service's key, far too short): Google has changed how its keys start before
 *  ("AIza", then "AQ." from May 2026), so the rest is Google's to answer when the key is used. */
export function keyProblem(text) {
  const key = cleanKey(text);
  if (!key) return "Paste your Gemini key first.";
  if (/^[a-z][\w+.-]*:\/\/|^www\.|\//i.test(key)) return "That's a web address, not a key. Copy the key itself from Google AI Studio.";
  const other = keyProvider(key);
  if ((other && other !== "gemini") || key.startsWith("gsk_")) return "That key is for another AI service, not Gemini. Make a Gemini key in Google AI Studio.";
  if (key.length < 20) return "That key looks cut short. Copy it again from Google AI Studio.";
  return "";
}
