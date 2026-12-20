# The store package with YouTube: the first submission

Chris decided on 2026-12-20 that YouTube goes into the first Chrome Web Store submission, as long as the tests on the
real YouTube go well. Nothing here is online yet, and nothing here goes out before Chris says so.

| | With YouTube (meant for the first submission) | Without YouTube (the fallback) |
|---|---|---|
| Package, in `../upload/` | `tamkeen-chrome-web-store-with-youtube.zip` | `tamkeen-chrome-web-store.zip` |
| Texts | `listing.md` here | `../listing.md` |
| Privacy page | `privacy.html` here | `extension/privacy.html` |
| Screenshots | `../images/` 1 to 4, then `images/screenshot-5.png` here | `../images/` 1 to 5 |

Package, texts and privacy page must always come from the same column.

Make the package again after any change to the extension, from `podcast-studio/`:

    node extension/scripts/build.mjs --store-youtube --out TEMP_FOLDER --store-zip extension/store/upload/tamkeen-chrome-web-store-with-youtube.zip

## What must be live before it is sent in

The extension adds nothing on YouTube until the web app says YouTube is on. Without these a learner sees nothing, and a
store reviewer can't try it.

1. A web app release with `extension_youtube` at `released: true` in `web/js/prototype.js` (its CHANGELOG line and
   `whatis-special.md` bullet come with it). It carries `web/js/extbridge.js`, `web/js/youtube.js`,
   `web/js/components/extcaptions.js`, `mobile/src/js/web-extension.js` and `mobile/src/js/backend.js`.
   It must be on https://learntamkeen.com/app/, not only on GitHub.
2. The new privacy page at https://christiangilkey.github.io/tamkeen/extension/privacy.html: `privacy.html` here takes
   the place of `extension/privacy.html`, with the day in place of `RELEASE_DATE`. The web app build copies it to
   `docs/extension/`.
3. The extension's own page, https://christiangilkey.github.io/tamkeen/extension/ (the listing's homepage link, made by
   `extension/scripts/build.mjs`), should say one thing about YouTube too: "On YouTube, if you allow it, a button adds
   the video and its own captions to your Tamkeen library."

In the same release: `STORE_YOUTUBE` in `build.mjs` becomes true by default, the store test in
`tests/js/extbridge.test.mjs` is turned round, the package is made again with the release's version number, and these
files move into `extension/store/`.

## Sending it in (Chris)

`../HOW-TO-PUBLISH.md`, with these differences:

- Step 0: the privacy page must mention YouTube.
- Step 5: choose `tamkeen-chrome-web-store-with-youtube.zip`.
- Steps 6, 8 and 10: copy from `listing.md` here. Step 8 has one more permission, `scripting`.
- Step 7: the fifth screenshot is `images/screenshot-5.png` here.
- Step 10: put the item's ID in place of `EXTENSION_ID`.

After the store accepts it, `CHROME_WEB_STORE_URL` in `web/js/netflix.js` gets its address, and the next web app release
offers "Add to Chrome".

## Choices left for Chris

- The name and short description come from the package and name Netflix and Prime Video only. They are still true.
  Adding YouTube to them would help people find it. If wanted, change both before the package is made again.
