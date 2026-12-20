# Drafts: the store package with YouTube

Nothing here is in use. The store package that counts is still the one without YouTube (`STORE_YOUTUBE` is false in
`extension/scripts/build.mjs`), with `../listing.md` as its texts and `../privacy.html` as its privacy page.

- `listing.md`: the whole store listing, with the parts that differ marked "(changed for YouTube)".
- `privacy.html`: the privacy page, dated "Draft, not in force".

Build the package to look at it, from `podcast-studio/`:

    node extension/scripts/build.mjs --store-youtube --out TEMP_FOLDER --store-zip extension/store/upload/tamkeen-chrome-web-store-with-youtube.zip

When Chris decides to release it:

1. `released: true` for `extension_youtube` in `web/js/prototype.js`, with its CHANGELOG line and its
   `whatis-special.md` bullet. While it is a prototype, the extension's YouTube page only says "Open Tamkeen first",
   so a store reviewer could not try it.
2. The default in `build.mjs` becomes `const STORE_YOUTUBE = true;`, and the store test in
   `tests/js/extbridge.test.mjs` is turned round.
3. These two files replace `../listing.md` and `../privacy.html`, with the release date and without the marks.
4. A new version number, and a screenshot of "Add to Tamkeen" on a YouTube page.
5. Chris uploads the package and submits it. If the version without YouTube is already in the store, learners get the
   new one by itself: YouTube is an optional permission, asked for only when they press Allow.
