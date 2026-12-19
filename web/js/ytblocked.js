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
// What is allowed: YouTube's own embedded player, which shows the video with YouTube's captions (it asks from the
// learner's own browser); the learner copying YouTube's transcript from its page; Google's Gemini watching the video
// from its link (Google offers that to anyone with a key); or the installed Tamkeen app, which asks YouTube from the learner's own connection like YouTube's own apps do.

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
 * who has one already).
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
