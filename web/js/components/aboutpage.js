// Settings → About (prototype "about_page"; the owner, 2026-12-08): the "What is Tamkeen" pages, moved out of
// Data & updates onto a page of their own, and a new "Best practices" part. In this order (his words: "I want the
// supporting studies to be at the top"):
//   1. Supporting studies (web/whatis-studies.md), every topic a fold that starts closed;
//   2. Best practices: short, research-backed tips for raising DLPT reading and listening scores and OPI speaking
//      scores, each with the part of Tamkeen to use. Written for a short attention span at about a middle-school
//      reading level ("very succinct and short and to the point and actionable"). Translated like the rest of the app;
//      the sources stay in English;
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

/** The tips. `src` is the short citation shown after each tip (English, not translated); the full references are
 * in SOURCES. Reading and listening are the DLPT's two parts, speaking is the OPI. */
export const BEST = [
  { id: "reading", title: "Reading scores (DLPT)", tips: [
    { do: "Learn the most common words first.", why: "If you know almost every word on a page, you can read it.",
      how: "Go to Content → Words. Save the ones you don't know.", src: "Nation, 2006" },
    { do: "Do your flashcards every day.", why: "A little every day beats a lot at once.",
      how: "Go to Vocab → Review. Finish what's due.", src: "Cepeda et al., 2006" },
    { do: "Guess the meaning before you turn the card.", why: "Pulling a word out of your memory makes it stick.",
      how: "Say the meaning in your head first. Then turn the card.", src: "Karpicke & Roediger, 2008" },
    { do: "Read lots of easy things.", why: "Reading a lot of easy text makes you a better reader.",
      how: "Open a book or web page where you know most words. Read for 10 minutes.", src: "Nakanishi, 2015" },
    { do: "Read real news.", why: "The DLPT uses real texts, like news and signs.",
      how: "Add a news site in Content → My webpages. Tap the words you don't know and save them.", src: "DLIFLC; Abraham, 2008" },
  ] },
  { id: "listening", title: "Listening scores (DLPT)", tips: [
    { do: "Read along while you listen.", why: "Seeing the words while you hear them helps you understand more.",
      how: "Play a podcast. Follow the words as they light up.", src: "Chang, 2009" },
    { do: "Type what you hear.", why: "Writing down what you hear trains your ear.",
      how: "In the player, press the keyboard button. Type each line, then check it.", src: "Kiany & Shiramiry, 2002" },
    { do: "Slow down the hard parts, then play them again.", why: "Slower speech and a second listen help you catch more.",
      how: "Lower the speed or loop the sentence. Then go back to normal speed.", src: "Griffiths, 1992; Chang & Read, 2006" },
    { do: "Say it right after the speaker.", why: "Copying the speaker out loud makes your listening better.",
      how: "Play one sentence. Pause. Say it just like they did.", src: "Hamada, 2016" },
    { do: "Listen to real news and shows every day.", why: "The DLPT uses real broadcasts. Lots of listening builds your skill.",
      how: "Listen for 15 minutes to a podcast or video you like.", src: "DLIFLC; Renandya & Farrell, 2011" },
  ] },
  { id: "speaking", title: "Speaking scores (OPI)", tips: [
    { do: "Practise the OPI out loud.", why: "Real talk, with feedback, helps you learn.",
      how: "Go to Content → Conversation → OPI practice. Copy the prompt into an AI chat and talk.", src: "Mackey & Goo, 2007" },
    { do: "Tell stories in the past, present and future.", why: "Higher OPI levels need you to describe things and tell stories in all three.",
      how: "In practice, say what you did, what you do and what you will do.", src: "ILR speaking levels" },
    { do: "Fix your mistakes right away.", why: "Feedback on your speaking helps you get better.",
      how: "Read the better version the AI gives you. Then say it again the right way.", src: "Lyster & Saito, 2010" },
    { do: "Tell the same story three times, faster each time.", why: "Saying a talk again makes you speak more smoothly.",
      how: "Talk for 2 minutes. Then tell it again in 1½ minutes. Then in 1 minute.", src: "de Jong & Perfetti, 2011" },
    { do: "Learn whole phrases, not just words.", why: "Ready-made phrases make you sound more fluent.",
      how: "Press and drag across a phrase to look it up. Save it as a card.", src: "Boers et al., 2006" },
  ] },
];

/** The full references behind the tips (English, like the Supporting studies page). */
export const SOURCES = [
  "Abraham, L. B. (2008). Computer-mediated glosses in second language reading comprehension and vocabulary learning: A meta-analysis. *Computer Assisted Language Learning, 21*(3), 199–226. [https://doi.org/10.1080/09588220802090246](https://doi.org/10.1080/09588220802090246)",
  "Boers, F., Eyckmans, J., Kappel, J., Stengers, H., & Demecheleer, M. (2006). Formulaic sequences and perceived oral proficiency: Putting a Lexical Approach to the test. *Language Teaching Research, 10*(3), 245–261. [https://doi.org/10.1191/1362168806lr195oa](https://doi.org/10.1191/1362168806lr195oa)",
  "Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380. [https://doi.org/10.1037/0033-2909.132.3.354](https://doi.org/10.1037/0033-2909.132.3.354)",
  "Chang, A. C.-S. (2009). Gains to L2 listeners from reading while listening vs. listening only in comprehending short stories. *System, 37*(4), 652–663. [https://doi.org/10.1016/j.system.2009.09.009](https://doi.org/10.1016/j.system.2009.09.009)",
  "Chang, A. C.-S., & Read, J. (2006). The effects of listening support on the listening performance of EFL learners. *TESOL Quarterly, 40*(2), 375–397. [https://doi.org/10.2307/40264527](https://doi.org/10.2307/40264527)",
  "de Jong, N., & Perfetti, C. A. (2011). Fluency training in the ESL classroom: An experimental study of fluency development and proceduralization. *Language Learning, 61*(2), 533–568. [https://doi.org/10.1111/j.1467-9922.2010.00620.x](https://doi.org/10.1111/j.1467-9922.2010.00620.x)",
  "Defense Language Institute Foreign Language Center. *DLPT5 familiarization guides* (the passages are taken from real sources: news, broadcasts, signs). [https://www.dliflc.edu/resources/dlpt-guides/generic-fam-guide-mc-cbt](https://www.dliflc.edu/resources/dlpt-guides/generic-fam-guide-mc-cbt)",
  "Griffiths, R. (1992). Speech rate and listening comprehension: Further evidence of the relationship. *TESOL Quarterly, 26*(2), 385–390. [https://doi.org/10.2307/3587015](https://doi.org/10.2307/3587015)",
  "Hamada, Y. (2016). Shadowing: Who benefits and how? Uncovering a booming EFL teaching technique for listening comprehension. *Language Teaching Research, 20*(1), 35–52. [https://doi.org/10.1177/1362168815597504](https://doi.org/10.1177/1362168815597504)",
  "Interagency Language Roundtable. *ILR skill level descriptions: Speaking.* [https://www.govtilr.org/Skills/ILRscale2.htm](https://www.govtilr.org/Skills/ILRscale2.htm)",
  "Karpicke, J. D., & Roediger, H. L., III. (2008). The critical importance of retrieval for learning. *Science, 319*(5865), 966–968. [https://doi.org/10.1126/science.1152408](https://doi.org/10.1126/science.1152408)",
  "Kiany, G. R., & Shiramiry, E. (2002). The effect of frequent dictation on the listening comprehension ability of elementary EFL learners. *TESL Canada Journal, 20*(1), 57–63. [https://doi.org/10.18806/tesl.v20i1.938](https://doi.org/10.18806/tesl.v20i1.938)",
  "Lyster, R., & Saito, K. (2010). Oral feedback in classroom SLA: A meta-analysis. *Studies in Second Language Acquisition, 32*(2), 265–302. [https://doi.org/10.1017/S0272263109990520](https://doi.org/10.1017/S0272263109990520)",
  "Mackey, A., & Goo, J. (2007). Interaction research in SLA: A meta-analysis and research synthesis. In A. Mackey (Ed.), *Conversational interaction in second language acquisition* (pp. 407–452). Oxford University Press.",
  "Nakanishi, T. (2015). A meta-analysis of extensive reading research. *TESOL Quarterly, 49*(1), 6–37. [https://doi.org/10.1002/tesq.157](https://doi.org/10.1002/tesq.157)",
  "Nation, I. S. P. (2006). How large a vocabulary is needed for reading and listening? *Canadian Modern Language Review, 63*(1), 59–82. [https://doi.org/10.3138/cmlr.63.1.59](https://doi.org/10.3138/cmlr.63.1.59)",
  "Renandya, W. A., & Farrell, T. S. C. (2011). 'Teacher, the tape is too fast!' Extensive listening in ELT. *ELT Journal, 65*(1), 52–59. [https://doi.org/10.1093/elt/ccq015](https://doi.org/10.1093/elt/ccq015)",
];

/** A part of a drawn page whose "##" heading has no folds under it (Supporting studies' list of every study) as
 * one fold of its own, so the page opens as a list of closed topics. */
export function foldBareParts(html) {
  return String(html).replace(/<h3>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3>|$)/g,
    (all, head, rest) => (rest.includes("<details") || !rest.trim() ? all
      : `<details class="whatis-fold"><summary>${head}</summary><div class="whatis-fold-body">${rest}</div></details>`));
}

/** The Best practices part: one fold per score, then where the tips come from. */
function bestPracticesHtml() {
  const tip = (x) => `<li class="bp-tip"><strong class="bp-do">${esc(x.do)}</strong>
      <span class="bp-how">${esc(x.how)}</span>
      <span class="bp-why">${esc(x.why)} <span class="bp-src" translate="no" dir="ltr">(${esc(x.src)})</span></span></li>`;
  return `${BEST.map((part) => `<details class="whatis-fold bp-fold" data-bp="${part.id}"><summary>${esc(part.title)}</summary>
      <div class="whatis-fold-body"><ol class="bp-tips">${part.tips.map(tip).join("")}</ol></div></details>`).join("")}
    <details class="whatis-fold bp-sources"><summary>Where these tips come from</summary>
      <div class="whatis-fold-body changelog whatis" translate="no">${changelogHtml(SOURCES.map((s) => `- ${s}`).join("\n"))}</div></details>`;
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
      <p class="set-hint">Short tips to raise your DLPT and OPI scores. Each one uses a part of Tamkeen. Pick one and do it today.</p>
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
  // Sent here by the popup or a link: the three scores open, ready to read.
  if (show === "bestpractices") for (const d of body.querySelectorAll(".bp-fold")) d.open = true;
  for (const box of body.querySelectorAll("[data-md]")) {
    fetch(box.dataset.md, { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((md) => {
        let html = changelogHtml(md);
        // (Supporting studies' own opening paragraph says what the line above it says: left out here)
        if (box.dataset.skipIntro) html = html.replace(/^(<p>[\s\S]*?<\/p>)+(?=<h3>)/, "");
        box.innerHTML = foldBareParts(foldSections(html));
      })
      .catch(() => { box.textContent = t("Couldn't open this page."); });
  }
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
