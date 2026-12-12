// Settings → About (prototype "about_page"; the owner, 2026-12-08): the "What is Tamkeen" pages, moved out of
// Data & updates onto a page of their own, and a new "Best practices" part. In this order (his words: "I want the
// supporting studies to be at the top"):
//   1. Supporting studies (web/whatis-studies.md), every topic a fold that starts closed;
//   2. Best practices: short, research-backed tips for raising DLPT reading and listening scores and OPI speaking
//      scores, each with the part of Tamkeen to use. Written for a short attention span at about a middle-school
//      reading level ("very succinct and short and to the point and actionable"). Translated like the rest of the app.
//      Under each tip, the study that backs it (English): tapping it opens that study's topic in Supporting studies
//      (the owner, 2026-12-09: proof after each claim, so students know it isn't made up);
//   3. How to use Tamkeen (whatis-howto.md) and 4. What makes Tamkeen special (whatis-special.md), folded the same way.
// The Markdown pages are English only (translate="no"), drawn by the changelog's little reader as before (whatis.js).
// DLI students (dli.js dliState) get a popup once per device that takes them to Best practices (offerBestPractices,
// started by dlicontent.js startDli and by ticking "I'm a DLI student").
// Shared by the computer, Android, iPhone and the web app (web/js/pages/settings.js, mobile/src/js/pages/settings.js).

import { esc, h, state } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { changelogHtml } from "./changelog.js";
import { foldSections } from "./whatis.js";

/** Where Best practices is, for the popup and for links. */
export const BEST_PRACTICES = "#/settings?s=about&show=bestpractices";

/** The tips. Each one's `cite` is the proof shown under it (the owner, 2026-12-09: "cited underneath it ... by clicking
 * on the study, it will bring them to the supporting studies explanation page for that study"): `who` is the short
 * citation (English, not translated) and `sec` the "###" topic of web/whatis-studies.md that explains it. Only a study
 * that backs that very tip is cited (tests/js/aboutpage.test.mjs checks every topic exists and names the study).
 * Reading and listening are the DLPT's two parts, speaking is the OPI. */
const DLPT = "What the DLPT and OPI test";
export const BEST = [
  { id: "reading", title: "Reading scores (DLPT)", tips: [
    // The owner (2026-12-10): "stress the uploading your material PDFs to files ... and state that you can follow it
    // during class with your actual textbook files to save words for later". First in Reading, marked "Start here" like
    // Listening's first tip. "Save" is the word popup's own button (wordbubble.js). Its study backs the tapping (a
    // meaning one tap away while reading); no study is cited for using it in class, and the "why" claims only the tapping.
    { star: true, do: "Put your textbook in My files and follow it in class.", why: "Seeing a word's meaning while you read helps you understand it and learn the word.",
      how: "Add your course PDFs and textbook files in Content → My files. Open them in class to follow along with your real textbook. Tap a word you don't know and press Save to keep it for later.",
      cite: [{ who: "Abraham, 2008", sec: "Tap a word for its meaning" }] },
    { do: "Learn the most common words first.", why: "Common words show up in almost everything you read.",
      how: "Go to Content → Words. Save the ones you don't know.",
      cite: [{ who: "Nation, 2006", sec: "The most common words first" }] },
    { do: "Do your flashcards every day.", why: "A little every day beats a lot at once.",
      how: "Go to Vocab → Review. Finish what's due.",
      cite: [{ who: "Cepeda et al., 2006", sec: "Reviews spaced out over time" }] },
    { do: "Guess the meaning before you turn the card.", why: "Pulling a word out of your memory makes it stick.",
      how: "Say the meaning in your head first. Then turn the card.",
      cite: [{ who: "Karpicke & Roediger, 2008", sec: "Recall before you see the answer" }] },
    // The owner (2026-12-10): "explain how you can get vocabulary definitions in context by adding a free Gemini key".
    // Settings → Word definitions (aisetup.js): the default, Dictionary first, asks the AI only about words the
    // dictionary lacks, so the tip says to pick AI explanations. "Free" only as the app puts it (keyhelp.js: "Gemini has
    // a free allowance, so you can start without a payment card"). Its study: a meaning written for that very passage,
    // beside it (a marginal gloss), against looking the word up in a dictionary.
    // The owner (2026-12-10) added the data warning. Google's Gemini API terms (effective 2026-03-23), Unpaid Services:
    // Google "uses the content you submit ... to provide, improve, and develop Google products", and "Do not submit
    // sensitive, confidential, or personal information", and "human reviewers may read, annotate, and process your API
    // input and output" (the owner said yes to that part 2026-12-11). "May": in the EEA, Switzerland and the UK the
    // paid terms apply.
    { do: "Get each word's meaning in its own sentence.", why: "A meaning that fits the sentence, right beside it, helps you learn the word.",
      how: "Go to Settings → Word definitions. Pick AI explanations and Gemini (Google). Press Get your Gemini API key and paste it in. Gemini has a free allowance, so you don't need a payment card. On Google's free plan, Google may use what you send to improve its products, and people at Google may read it, so don't send anything private.",
      cite: [{ who: "Hulstijn et al., 1996", sec: "Tap a word for its meaning" }] },
    { do: "Read lots of easy things.", why: "Reading a lot of easy text makes you a better reader.",
      how: "Open a book or web page where you know most words. Read for 10 minutes.",
      cite: [{ who: "Nakanishi, 2015", sec: "Material you choose yourself" }] },
    { do: "Read real news.", why: "The DLPT uses real texts, like news and signs.",
      how: "Add a news site in Content → My webpages. Tap the words you don't know and save them.",
      cite: [{ who: "DLIFLC", sec: DLPT }, { who: "Abraham, 2008", sec: "Tap a word for its meaning" }] },
  ] },
  { id: "listening", title: "Listening scores (DLPT)", tips: [
    // The owner (2026-12-09, the emergency update): Tamkeen's own listening training, highlighted at the top. Its study
    // is about dictation (writing down what was said), which is Sentence and Word; Gist has no study of its own, so the
    // "why" claims only the writing down.
    { star: true, do: "Train your ear with Type what you hear.", why: "Writing down what you hear, line by line, trains your ear.",
      how: "In any player, press the keyboard button. Pick Sentence to write each line, or Gist to write what a few sentences said.",
      cite: [{ who: "Kiany & Shiramiry, 2002", sec: "Type what you hear" }] },
    { do: "Read along while you listen.", why: "Reading along while you listen makes you a better listener.",
      how: "Play a podcast. Follow the words as they light up.",
      cite: [{ who: "Chang & Millett, 2014", sec: "Read along while you listen" }] },
    { do: "Slow down the hard parts.", why: "Slower speech is easier to understand.",
      how: "Lower the speed or loop the sentence. Then go back to normal speed.",
      cite: [{ who: "Griffiths, 1992", sec: "Slower speech" }] },
    { do: "Say it right after the speaker.", why: "Copying the speaker out loud helps you catch the sounds.",
      how: "Play one sentence. Pause. Say it just like they did.",
      cite: [{ who: "Hamada, 2016", sec: "Saying it right after the speaker" }] },
    { do: "Watch real news and shows with captions on.", why: "The DLPT uses real broadcasts. Captions in the language help you understand them.",
      how: "Turn on captions in the language you're learning. Watch for 15 minutes.",
      cite: [{ who: "DLIFLC", sec: DLPT }, { who: "Montero Perez et al., 2013", sec: "Learning from real podcasts, videos and books" }] },
  ] },
  { id: "speaking", title: "Speaking scores (OPI)", tips: [
    { do: "Practise the OPI out loud.", why: "Real talk, with feedback, helps you learn.",
      how: "Go to Content → Conversation → Mock OPI. Answer out loud.",
      cite: [{ who: "Mackey & Goo, 2007", sec: "Speaking with feedback" }] },
    { do: "Practise the past, present and future.", why: "Getting time right is part of what moves you up the OPI scale.",
      how: "In practice, say what you did, what you do and what you will do.",
      cite: [{ who: "ILR speaking levels", sec: DLPT }] },
    { do: "Fix your mistakes right away.", why: "Feedback on your speaking helps you get better.",
      how: "Read the better version the AI gives you. Then say it again the right way.",
      cite: [{ who: "Lyster & Saito, 2010", sec: "Speaking with feedback" }] },
    { do: "Tell the same story three times, faster each time.", why: "Saying a talk again makes you speak more smoothly.",
      how: "Talk for 2 minutes. Then tell it again in 1½ minutes. Then in 1 minute.",
      cite: [{ who: "de Jong & Perfetti, 2011", sec: "Telling the same story again" }] },
    { do: "Learn whole phrases, not just words.", why: "Ready-made phrases make you sound more fluent.",
      how: "Press and drag across a phrase to look it up. Save it as a card.",
      cite: [{ who: "Boers et al., 2006", sec: "Learning whole phrases" }] },
  ] },
];

/** A part of a drawn page whose "##" heading has no folds under it (Supporting studies' list of every study) as
 * one fold of its own, so the page opens as a list of closed topics. */
export function foldBareParts(html) {
  return String(html).replace(/<h3>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3>|$)/g,
    (all, head, rest) => (rest.includes("<details") || !rest.trim() ? all
      : `<details class="whatis-fold"><summary>${head}</summary><div class="whatis-fold-body">${rest}</div></details>`));
}

/** The Best practices part: one fold per score. Under each tip, the study behind it: a link that opens that study's
 * topic in Supporting studies above (openStudy). */
function bestPracticesHtml() {
  const cite = (c) => `<a class="bp-src" href="#/settings?s=about&amp;show=studies" data-sec="${esc(c.sec)}" translate="no" dir="ltr">${esc(c.who)}</a>`;
  // (`star`: the one tip to start with, marked so it stands out; the owner, 2026-12-09)
  const tip = (x) => `<li class="bp-tip${x.star ? " bp-star" : ""}">${x.star ? `<span class="badge bp-badge">Start here</span>` : ""}<strong class="bp-do">${esc(x.do)}</strong>
      <span class="bp-how">${esc(x.how)}</span>
      <span class="bp-why">${esc(x.why)}</span>
      <span class="bp-cite">${x.cite.length > 1 ? "Sources:" : "Source:"} ${x.cite.map(cite).join(" · ")}</span></li>`;
  return BEST.map((part) => `<details class="whatis-fold bp-fold" data-bp="${part.id}"><summary>${esc(part.title)}</summary>
      <div class="whatis-fold-body"><ol class="bp-tips">${part.tips.map(tip).join("")}</ol></div></details>`).join("");
}

/** Open the Supporting studies topic called `sec` (its "###" heading), scroll to it and ring it, with a way back to
 * the tip (`from`) at its top. */
function openStudy(page, sec, from) {
  const fold = [...page.querySelectorAll('[data-md="whatis-studies.md"] details.whatis-fold')]
    .find((d) => d.querySelector("summary")?.textContent.trim() === sec);
  if (!fold) return false;
  for (const old of page.querySelectorAll(".bp-back")) old.remove();
  fold.open = true;
  if (from) {
    const back = h(`<button type="button" class="ghost bp-back">Back to the tip</button>`);
    back.onclick = () => {
      back.remove();
      from.scrollIntoView({ block: "center" });
      from.classList.remove("set-found"); void from.offsetWidth; from.classList.add("set-found");
    };
    fold.querySelector(".whatis-fold-body")?.prepend(back);
  }
  fold.scrollIntoView({ block: "start" });
  fold.classList.remove("set-found"); void fold.offsetWidth; fold.classList.add("set-found");
  return true;
}

/** Fill the About section's page (`body`). `show`: the setting asked for (#/settings?s=about&show=…). */
export function aboutSection(body, { show = new URLSearchParams(location.hash.split("?")[1] || "").get("show") || "" } = {}) {
  body.append(h(`<div class="about-page">
    <section class="about-part">
      <h2 data-find="studies">Supporting studies</h2>
      <p class="set-hint">The research behind how Tamkeen works. Tap a topic to open it (in English).</p>
      <div class="changelog whatis about-md" translate="no" data-md="whatis-studies.md" data-skip-intro="1">…</div>
    </section>
    <section class="about-part">
      <h2 data-find="bestpractices">Best practices</h2>
      <p class="set-hint">Short tips to raise your DLPT and OPI scores. Each one uses a part of Tamkeen. Tap a source to read the study behind it.</p>
      <div class="bp-parts">${bestPracticesHtml()}</div>
    </section>
    <section class="about-part">
      <h2 data-find="howto">How to use Tamkeen</h2>
      <div class="changelog whatis about-md" translate="no" data-md="whatis-howto.md">…</div>
    </section>
    <section class="about-part">
      <h2 data-find="special">What makes Tamkeen special</h2>
      <div class="changelog whatis about-md" translate="no" data-md="whatis-special.md">…</div>
    </section>
  </div>`));
  // Sent here by the popup or a link: the three scores open, ready to read, with Best practices at the top of the
  // screen (the owner, 2026-12-09: "directly opening up the best practices part, not the top of supporting studies").
  // Supporting studies sits above it and fills in after the page opens, pushing it down, so it is brought back to the
  // top once that has arrived, unless the reader has started scrolling or tapping by then.
  if (show === "bestpractices") for (const d of body.querySelectorAll(".bp-fold")) d.open = true;
  const loaded = [];
  for (const box of body.querySelectorAll("[data-md]")) {
    loaded.push(fetch(box.dataset.md, { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((md) => {
        let html = changelogHtml(md);
        // (Supporting studies' own opening paragraph says what the line above it says: left out here)
        if (box.dataset.skipIntro) html = html.replace(/^(<p>[\s\S]*?<\/p>)+(?=<h3>)/, "");
        box.innerHTML = foldBareParts(foldSections(html));
      })
      .catch(() => { box.textContent = t("Couldn't open this page."); }));
  }
  if (show === "bestpractices") {
    let moved = false;
    const stop = () => { moved = true; };
    const opts = { passive: true, once: true };
    for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(ev, stop, opts);
    const top = () => {
      const head = body.querySelector('[data-find="bestpractices"]');
      if (!moved && head && head.isConnected) head.scrollIntoView({ block: "start" });
    };
    // (after Settings' own reveal, which centres it, and again once everything above it has arrived)
    setTimeout(top, 600);
    Promise.allSettled(loaded).then(() => requestAnimationFrame(() => { top(); setTimeout(top, 400); }));
    setTimeout(() => { for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(ev, stop, opts); }, 8000);
  }
  // A tip's source: its study, opened where it is (once the studies have arrived). If the topic can't be found,
  // the link's own address opens Supporting studies.
  body.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a.bp-src[data-sec]");
    if (!a) return;
    e.preventDefault();
    Promise.all(loaded).then(() => {
      if (!openStudy(body, a.dataset.sec, a.closest(".bp-tip") || a)) location.hash = a.getAttribute("href");
    });
  });
  return [];
}

// ---------- the popup for DLI students ----------

const SHOWN = "tamkeenBestPracticesShown"; // (this device has shown it: once per device)
let asking = false;

const shown = () => { try { return localStorage.getItem(SHOWN) === "1"; } catch { return true; } };
/** Another box is open (a popup, a first-run offer such as the word dictionaries'). */
const boxOpen = () => !!document.querySelector('.modal-back, [role="dialog"], dialog[open]');
let retry = 0;
const markShown = () => { try { localStorage.setItem(SHOWN, "1"); } catch { /* private window: it may ask again */ } };

/** A DLI student who hasn't had it on this device: once, a box that takes them to Best practices. Waits while the
 * first-run screens or another box are open, and quietly does nothing for everyone else. */
export async function offerBestPractices() {
  if (asking || !feature("about_page") || shown()) return;
  const { dliState } = await import("../dli.js");
  if (!dliState((state.status && state.status.settings) || {}).student) return;
  // Not over the first-run screens or another box, nor while the DLI password is being typed: asked again in a while.
  const notNow = () => /^#\/(welcome|setup)/.test(location.hash) || boxOpen()
    || (/^#\/settings\?s=dli/.test(location.hash) && !dliState((state.status && state.status.settings) || {}).unlocked);
  if (notNow()) {
    clearTimeout(retry);
    retry = setTimeout(() => { offerBestPractices().catch(() => {}); }, 20000);
    return;
  }
  asking = true;
  const { openModal } = await import("./modal.js");
  if (notNow()) { asking = false; retry = setTimeout(() => { offerBestPractices().catch(() => {}); }, 20000); return; }
  markShown();
  const m = openModal({ title: t("Raise your DLPT and OPI scores"), onClose: () => { asking = false; } });
  m.body.append(h(`<div class="stack bp-ask">
    <p>Short tips for reading, listening and speaking. Each one shows the part of Tamkeen to use.</p>
    <div class="confirm-buttons"><button type="button" class="ghost bp-later">Not now</button>
      <button type="button" class="primary bp-go">Show me</button></div>
    <p class="small muted">You can find them any time in Settings → About.</p>
  </div>`));
  m.body.querySelector(".bp-later").onclick = () => m.close();
  m.body.querySelector(".bp-go").onclick = () => { m.close(); location.hash = BEST_PRACTICES; };
  m.body.querySelector(".bp-go").focus();
}

/** Ask a little after the app opens, and again after each sync (the DLI box may have been ticked on another device). */
export function watchBestPractices(on) {
  setTimeout(() => { offerBestPractices().catch(() => {}); }, 6000);
  if (on) on("sync", (st) => { if (!st || !st.state || st.state === "idle") offerBestPractices().catch(() => {}); });
}
