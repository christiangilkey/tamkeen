// What Tamkeen offers when YouTube answers "Sign in to confirm you're not a bot" about a video (ytcaptions.js
// CaptionError code "blocked"). Pure (no page), so it is unit-tested (tests/js/ytblocked.test.mjs);
// components/geminicaptions.js draws it.
//
// Why there is no way around it (the owner's rule: never break a site's terms; checked 2026-12-08):
// YouTube puts that question to requests it takes for automated ones. The web app can't ask YouTube itself (browsers
// don't let a page read another site), so it asks through Tamkeen's go-between server, which runs in a data centre,
// and YouTube asks it for most videos. Asking again as another kind of YouTube app, or from the Tamkeen browser
// extension (YouTube refuses requests marked as coming from an extension, and its caption files then need YouTube's
// "proof of origin" token, made by its anti-bot code), would all be getting around that check, so Tamkeen doesn't.
// What is allowed: Google's Gemini watching the video from its link (Google offers that to anyone with a key), or the
// installed Tamkeen app, which asks YouTube from the learner's own connection like YouTube's own apps do.

/**
 * The popup's words and buttons. `web`: the web app (else an installed app, whose own connection was asked);
 * `hasKey`: a Gemini key is set; `seconds`: the video's length when known (0 unknown); `maxSeconds`: the longest
 * video Gemini captions in one go (ytgemini.js MAX_SECONDS).
 * `primary`: "gemini" (make captions with the key), "key" (add a Gemini key first), "app" (get the Tamkeen app) or
 * "paste" (copy YouTube's own transcript and paste it, ytpaste.js); `secondary`: "app", "gemini" or null. `long`: too
 * long for Gemini.
 * Prototype yt_paste (the owner, 2026-12-09; most learners use the web app, on phones or on locked-down computers that
 * allow no downloads): `paste` (the web app on a computer) puts pasting first, with Gemini second for a learner with a
 * key; `phone` (the web app on a phone, where YouTube's transcript can't be copied) keeps the message short.
 */
export function blockedOffer({ web = false, hasKey = false, seconds = 0, maxSeconds = 3600, paste = false, phone = false } = {}) {
  const long = Number(seconds) > maxSeconds;
  const title = web ? "YouTube won't share these captions with the web app" : "YouTube won't share these captions right now";
  if (web && paste) {
    const text = "YouTube asks the web app's online helper to prove it's a person, and Tamkeen doesn't try to get around that. YouTube shows the same captions on its own page: copy its transcript and paste it here. It takes about a minute.";
    return { title, text, long, primary: "paste", secondary: hasKey && !long ? "gemini" : null };
  }
  if (web && phone) {
    // (the title already says what happened: the words only say what to do)
    const text = "This happens with some videos. Try another one, or have Google's Gemini write the captions.";
    if (long) return { title, text, long, primary: "app", secondary: null };
    return { title, text, long, primary: hasKey ? "gemini" : "key", secondary: "app" };
  }
  const text = web
    ? "YouTube asks the web app's online helper to prove it's a person before it shares a video's captions, and the helper can't. Tamkeen doesn't try to get around that. Google's Gemini can watch the video itself and write the captions, or the Tamkeen app can read them from your own connection."
    : "YouTube asked this connection to prove it's a person before it shares this video's captions. That usually passes after a while. Google's Gemini can watch the video itself and write the captions now.";
  if (long) return { title, text, long, primary: web ? "app" : null, secondary: null };
  return { title, text, long, primary: hasKey ? "gemini" : "key", secondary: web ? "app" : null };
}
