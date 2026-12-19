# How to put Tamkeen for Netflix & Prime Video in the Chrome Web Store

For Chris. Short steps; under each, a plain-English note. Claude has prepared everything up to the
upload. You do the parts that need your Google account: signing in, paying, and pressing Submit.

You'll need, from this folder (`extension/store/`):

- `listing.md`: every text to copy and paste, field by field.
- `images/`: the pictures to upload.
- The zip to upload: `extension/store/upload/tamkeen-chrome-web-store.zip`.
  *Note: it's made by each release build. If it isn't there, ask Claude to "build the Chrome Web Store
  zip" (it runs `node webapp/build-web.mjs`).*

---

## The short version: what only you can do

1. Try the extension on real Netflix and Prime Video (`TEST-ON-NETFLIX-AND-PRIME.md`, same folder).
2. Make the decisions below.
3. Sign in to the dashboard, accept Google's terms and pay the one-time fee (Part 1).
4. Upload the zip, paste the texts and pictures (Part 2, steps 5 to 10).
5. Press "Submit for review" (step 11).

## Decide first

- **Go ahead without the D-U-N-S number?** You put this on hold on 2026-12-03 to wait for it. Google's Chrome Web Store
  pages (read 2026-12-18) don't ask for one; they ask for a fee, a checked email address and 2-Step Verification.
- **Which Google account?** The account's email address can't be changed later. (An extension can be moved to another
  developer account, but that is extra work.)
- **Publisher name**: shown to everyone under the extension, e.g. `Tamkeen`.
- **Contact email**: also shown to everyone, so choose one you don't mind being public.
- **Trader or not?** See step 4. This one is yours to decide; it isn't legal advice.
- **Movies/TV in the web app** is switched off, so someone coming from the store finds nothing about Netflix inside
  Tamkeen, though their saved words do arrive. Switch it back on before or around the launch, or leave it off?
- **Disney+** is left out of the store version (`listing.md`, last section, says why).

---

## Before you start

**0. Check that the privacy page is online.**
Open https://christiangilkey.github.io/tamkeen/extension/privacy.html in your browser.
It must say "Last updated December 18, 2026" or later.
*Note: the store asks for this link, and it must match the extension. The new text goes online with the next
release. If the page shows an older date, ask Claude to release first.*

**0b. Turn on 2-Step Verification on your Google account, if it isn't already.**
https://myaccount.google.com/signinoptions/two-step-verification
*Note: Google requires it for anyone publishing extensions.*

---

## Part 1: the developer account (once only)

**1. Open the developer dashboard.**
https://chrome.google.com/webstore/devconsole, signed in with the Google account you want to publish
under.
*Note: choose with care; the account's email address can't be changed later.*

**2. Accept the developer agreement.**
*Note: Google's terms for publishing. Read and tick the box.*

**3. Pay the one-time registration fee.**
*Note: it was US$5 when this was written; the page shows the current amount. You pay once, ever, for
all your extensions. Google's payment page asks for the card; type it yourself.*

**4. Fill in your account details (Account tab).**
- Publisher name: e.g. `Tamkeen` or your own name. *Shown on the store under the extension.*
- Contact email: an address you check. *Google sends review results and warnings there, and shows
  it on the store page. You'll get a confirmation email: click its link.*
- If asked whether you are a "trader": *this is an EU rule about people who offer things as part of
  a business. Tamkeen is free today, which points to "non-trader". But you plan a paid monthly Pro version, which
  points to "trader", at the latest when it starts. A trader's checked contact details are shown publicly on the store.
  Read Google's explanation on the page, and ask an adviser if unsure. You can change the answer later.*
- A postal address is asked for only if the extension itself sells something. *It doesn't now.*

---

## Part 2: the extension

**5. Click "New item" and upload the zip.**
Choose `extension/store/upload/tamkeen-chrome-web-store.zip`.
*Note: the store reads the name, short description, version and icons from inside the zip, so those
fields fill themselves.*

**6. Store listing tab: paste the texts.**
From `listing.md`, section "Store listing tab": Description, Category (Education), Language (English),
Homepage URL, Support URL. Mature content: No.
*Note: copy only the text inside each grey box.*

**7. Store listing tab: upload the images.**
From `images/`:
- Store icon: `store-icon-128.png`
- Screenshots: `screenshot-1.png` to `screenshot-5.png`, in that order
- Small promo tile: `promo-small-440x280.png`
- Leave the marquee tile and the video empty.
*Note: the screenshots are real pictures of the extension. The video in them is an original sample,
so no Netflix pictures or logo appear (that would risk a rejection).*

**8. Privacy practices tab: paste and tick.**
From `listing.md`, section "Privacy practices tab":
- the single purpose;
- one justification for each permission (storage, unlimitedStorage, webRequest, host permissions);
- Remote code: "No, I am not using remote code";
- tick the four data types listed (Authentication information, Web history, User activity, Website
  content) and nothing else;
- tick all three certifications;
- privacy policy URL: `https://christiangilkey.github.io/tamkeen/extension/privacy.html`.
*Note: these must match what the extension really does and what the privacy page says; they do.
Ticking honestly is safer than ticking nothing.*

**9. Distribution tab: choose who can see it.**
- Free of charge.
- Visibility: **Public** (anyone can find it by searching) or **Unlisted** (only people with the link).
- Regions: all.
*Note: you wanted it findable, so Public. Unlisted is a cautious first step if you'd rather try it
quietly; you can change this later in the same tab.*

**10. If there's a "Test instructions" box, paste the reviewer notes** from `listing.md`.
*Note: reviewers may not have Netflix; this tells them how to check it anyway.*

**11. Press "Submit for review".**
*Note: most reviews take a few days; a new developer with this kind of permission can take a few
weeks. If you've heard nothing after three weeks, contact Google's support from the dashboard. You get an email either way. After approval it goes live by itself, unless you choose
in the submit box to publish it yourself after approval.*

**12. If it's rejected:** forward the email to Claude.
*Note: the email names the rule. Usually it's a wording or a justification to fix; you then upload
a new zip and submit again.*

---

## Part 3: once it is live

**13. Copy the listing's address** from the store (it looks like
`https://chromewebstore.google.com/detail/tamkeen-for-netflix-prime-video/abc…`) **and give it to Claude.**
*Note: Claude puts it in one place (`CHROME_WEB_STORE_URL` in `web/js/netflix.js`). From the next
release, the web app's Netflix section shows "Add to Chrome" (and "Add to Edge" in Edge), and the
install page puts the same button first, instead of the by-hand steps.*

---

## Every release after that (Claude does the build; you do the upload)

**14. Build the release as usual.**
*Note: the extension's version is the release's version (from the git tag, e.g. v0.36.0 → 0.36.0),
so it goes up by itself. The store refuses a zip whose version isn't higher than the last one.*

**15. In the dashboard, open Tamkeen for Netflix & Prime Video → Package → "Upload new package"** and choose the new
`extension/store/upload/tamkeen-chrome-web-store.zip`. Then **Submit for review**.
*Note: updates are reviewed like the first time (usually quicker). People who installed it get the
update automatically within a few hours of approval.*

**16. Only if the extension starts doing something new with people's data** (a new permission, a new
website, a new kind of data): update `listing.md`, the privacy page and the Privacy practices tab in
the same release.
*Note: Claude will tell you when a release needs this; most releases don't.*

---

## Other stores (optional, later)

- **Microsoft Edge Add-ons**: free account at https://partner.microsoft.com/dashboard/microsoftedge;
  the same zip and texts work. *Edge users can also install from the Chrome Web Store, so this is
  optional.*
- **Firefox**: needs its own review at https://addons.mozilla.org/developers/ and the Firefox zip
  (`docs/extension/tamkeen-netflix.zip`); not tested in Firefox yet.
