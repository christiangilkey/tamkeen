// Filling in the grammar notes of many cards (prototype "grammar_notes"), from the Vocab page's ⋯ menu: which cards, what the
// dictionary on this device has for them (free), what is left for the AI and about what that costs, before anything starts;
// then how it is going, with Pause and Stop. The work itself is grammarfill.js. Shared by every version.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { langInfo, studyLanguage } from "../languages.js";
import { downloadMeanings, meaningsStatus } from "../meanings.js";
import { formatCents } from "../tokenuse.js";
import { cardsFor, currentRun, doneOf, goOn, onRun, pauseRun, planRun, retryFailed, startRun, stopRun } from "../grammarfill.js";
import { lacksNotes } from "../grammarwiki.js";
import { openModal } from "./modal.js";

const cards = (n) => (n === 1 ? t("1 card") : t("{0} cards", n.toLocaleString()));

/** Open the sheet. `all` the cards, `folders` [{uid, name}], `folder` the one on show ("" all, "none"); `changed()` when it closes. */
export function openGrammarSheet({ all, folders = [], folder = "", changed = () => {} }) {
  const lang = studyLanguage();
  let stop = () => {}, asked = 0, gone = false;
  const box = openModal({ title: t("Fill in grammar notes"), cls: "gfill-back", onClose: () => { gone = true; asked++; stop(); changed(); } });
  const { body } = box;
  const row = (label, value, small = "") => {
    const el = h(`<div class="gfill-row"><span></span><strong></strong></div>`);
    el.firstElementChild.textContent = label;
    el.lastElementChild.textContent = value;
    if (small) el.append(Object.assign(document.createElement("small"), { textContent: small }));
    return el;
  };

  function choose() {
    body.innerHTML = `<div class="gfill">
      <div class="gfill-row"><span>Language</span><strong class="gfill-lang"></strong></div>
      <label class="gfill-row"><span>Folder</span><select class="gfill-folder"></select></label>
      <label class="gfill-row gfill-which" hidden><span>Cards</span><select><option value="">Without grammar notes</option><option value="more">Also those AI can add to</option></select></label>
      <div class="gfill-plan" role="status"></div>
      <label class="lvh-key gfill-ai" hidden><span>Use AI for what's missing</span><input type="checkbox" role="switch"></label>
      <p class="gfill-hint">Your own notes stay as they are.</p>
      <button type="button" class="primary gfill-go" disabled></button></div>`;
    body.querySelector(".gfill-lang").textContent = t(langInfo(lang).name);
    const pick = body.querySelector(".gfill-folder"), plan = body.querySelector(".gfill-plan"), ai = body.querySelector(".gfill-ai"), go = body.querySelector(".gfill-go");
    const add = (value, name, own = false) => { const o = new Option(name, value); if (own) o.translate = false; pick.append(o); };
    add("", t("All folders"));
    add("none", t("Not in a folder"));
    for (const f of folders) add(f.uid, f.name, true);
    pick.value = [...pick.options].some((o) => o.value === folder) ? folder : "";
    const use = ai.querySelector("input"), which = body.querySelector(".gfill-which select");
    // (new cards are filled in from the dictionary by themselves; what only AI knows, such as the preposition a verb takes, may still be missing)
    body.querySelector(".gfill-which").hidden = !cardsFor(all(), [], { more: true }).some((v) => !lacksNotes(v));
    which.onchange = () => work();
    let list = [], got = null;
    const label = () => {
      const n = !got ? 0 : use.checked && !ai.hidden ? got.any : got.wiki;
      go.textContent = n ? t("Fill in {0}", cards(n)) : t("Nothing to fill in");
      go.disabled = !n;
    };
    const work = async () => {
      const mine = ++asked;
      got = null;
      list = cardsFor(all(), pick.value ? [pick.value] : [], { more: !!which.value });
      ai.hidden = true;
      plan.replaceChildren(row(which.value ? t("Cards") : t("Without grammar notes"), cards(list.length)));
      go.disabled = true;
      go.textContent = t("Fill in");
      if (!list.length) { label(); return; }
      const wait = Object.assign(document.createElement("p"), { className: "gfill-hint", textContent: t("Checking what the dictionary has…") });
      plan.append(wait);
      let p;
      try { p = await planRun(list, lang, { stopped: () => mine !== asked, onProgress: (n) => { wait.textContent = `${t("Checking what the dictionary has…")} ${n.toLocaleString()} / ${list.length.toLocaleString()}`; } }); }
      catch (e) { if (mine === asked) wait.textContent = e.message; return; }
      if (!p || mine !== asked) return;
      got = p;
      wait.remove();
      if (p.noFile) await offerFile(plan, work);
      else plan.append(row(t("From Wiktionary"), cards(p.wiki), t("Free")));
      if (gone || mine !== asked) return;
      if (p.ai) {
        const cost = p.plan ? t("From your plan's allowance") : p.cents === null ? t("About {0} tokens", p.tokens.toLocaleString()) : p.cents < 0.1 ? t("Less than 0.1¢ on your key") : t("About {0} on your key", formatCents(p.cents));
        plan.append(row(t("Something left for AI"), cards(p.ai), p.ready ? cost : t("Needs an AI key (Settings)")));
        ai.hidden = !p.ready;
        use.checked = p.ready && (p.noFile || !!which.value);
      }
      label();
    };
    use.onchange = label;
    pick.onchange = work;
    go.onclick = async () => {
      go.disabled = true;
      // (without AI only the cards the dictionary has; the others stay as they are, to be filled in later)
      await startRun(list, lang, { ai: use.checked && !ai.hidden });
      show();
    };
    work();
  }

  async function offerFile(plan, again) {
    const st = await meaningsStatus(lang).catch(() => null);
    if (!st || !st.bytes) return;
    const p = Object.assign(document.createElement("p"), { className: "gfill-hint", textContent: t("The {0} dictionary isn't on this device yet. With it, most of this is free.", t(langInfo(lang).name)) });
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: t("Download ({0} MB)", Math.max(1, Math.round(st.bytes / 1e6))) });
    b.onclick = async () => {
      b.disabled = true;
      b.textContent = t("Downloading…");
      try { await downloadMeanings(lang); again(); } catch (e) { p.textContent = e.message; b.disabled = false; b.textContent = t("Try again"); }
    };
    plan.append(p, b);
  }

  function show() {
    body.innerHTML = `<div class="gfill">
      <p class="gfill-count" role="status"></p>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <div class="gfill-plan"></div><p class="gfill-hint"></p>
      <div class="gfill-acts"></div></div>`;
    const $ = (s) => body.querySelector(s);
    const act = (label, run, cls = "") => { const b = Object.assign(document.createElement("button"), { type: "button", className: cls, textContent: label }); b.onclick = run; return b; };
    stop();
    stop = onRun((r) => {
      if (gone) return;
      if (!r) { box.close(); return; }
      const done = doneOf(r);
      $(".gfill-count").textContent = r.done ? t("Done") : t("{0} of {1}", done.toLocaleString(), r.total.toLocaleString());
      const pc = r.total ? Math.round(100 * done / r.total) : 100;
      $(".progress > i").style.width = `${pc}%`;
      $(".progress").setAttribute("aria-valuenow", String(pc));
      const list = [row(t("From Wiktionary"), cards(r.n.wiki))];
      if (r.useAi) list.push(row(t("From AI"), cards(r.n.ai)));
      if (r.n.choose) list.push(row(t("Could be two words"), cards(r.n.choose), t("Open the card to choose")));
      if (r.n.none) list.push(row(t("Not found"), cards(r.n.none)));
      if (r.failed.length) list.push(row(t("Didn't work"), cards(r.failed.length)));
      $(".gfill-plan").replaceChildren(...list);
      const why = { key: r.why || t("Your AI key doesn't work or has no credit left. Check it in Settings, then go on."), offline: t("No connection. It waits here."), language: t("It goes on when {0} is the language you're learning.", t(langInfo(r.lang).name)), error: t("Something went wrong. Try again.") }[r.stop];
      $(".gfill-hint").textContent = r.done ? "" : why || (r.paused ? t("Paused.") : t("Close the app and it carries on next time."));
      const acts = r.done
        ? [...(r.failed.length ? [act(t("Try those again"), retryFailed)] : []), act(t("Close"), () => { stop(); stopRun(); box.close(); }, "primary")]
        : [r.paused || r.stop ? act(t("Go on"), goOn, "primary") : act(t("Pause"), pauseRun), act(t("Stop"), () => { stop(); stopRun(); box.close(); })];
      $(".gfill-acts").replaceChildren(...acts);
    });
  }

  if (currentRun()) show(); else choose();
  return box;
}
