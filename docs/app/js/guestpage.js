// The class guest page (web app only; prototype "class_start"; the owner's Class answers 20-33 and 42 B).
// learntamkeen.com/join/CODE (webapp/site/404.html sends it to app/#/join/CODE) opens here from boot() in app.js,
// before any first-run screen: no sign-in, no language picker, no age question (21 B, the owner's own exception
// to 16+), no popups. The browser becomes a guest of that class (classguest.js) and sees its classroom as a student
// does (components/classroomview.js): what is open for study, saving words for later, and at review the words saved
// with their meanings and "Add to vocab" (kept in this browser's own Tamkeen, 24 A). A guest can roll a new random
// name (22 B), battle classmates (components/classbattle.js) and leave. The tabs and the top bar stay hidden: this page is the whole app for a guest.

import { h, toast } from "./app.js";
import { t } from "./i18n.js";
import { codeFromHash, guestCard, guestClassroom, guestFile, guestProblem, guestRename, joinAsGuest, leaveAsGuest } from "./classguest.js";
import { classroomView } from "./components/classroomview.js";
import { confirmBox } from "./components/modal.js";
import { classBattles } from "./components/classbattle.js";
import { battleWords } from "./classwords.js";
import { guestSb } from "./social.js";

export async function bootGuest() {
  document.body.classList.add("guest-mode");
  const view = document.getElementById("view");
  const code = codeFromHash(location.hash);
  const page = h(`<div class="page gst"><header class="gst-head"><div><h1 translate="no"></h1><p class="small muted gst-who"></p></div>
    <div class="gst-acts"></div></header><div class="gst-body"><p class="muted gst-say">Opening the class…</p></div>
    <p class="small muted gst-keep"></p></div>`);
  view.innerHTML = "";
  view.append(page);
  const body = page.querySelector(".gst-body");
  const say = (words) => { body.innerHTML = ""; const p = h(`<p class="gst-say"></p>`); p.textContent = words; body.append(p); };
  page.querySelector("h1").textContent = t("Class");
  if (!code) { say(t("That class link doesn't work. Check it with your teacher.")); return; }

  let r;
  try { r = await joinAsGuest(code); } catch (e) { say(e.message); return; }
  if (r.status !== "joined") { say(guestProblem(r.status) || t("That class link doesn't work. Check it with your teacher.")); return; }

  const paint = () => {
    const card = guestCard();
    if (!card) return;
    page.querySelector("h1").textContent = card.class.name;
    page.querySelector(".gst-who").textContent = t("You're a guest here, as {0}.", card.guest.name);
  };
  paint();
  const acts = page.querySelector(".gst-acts");
  const rename = h(`<button type="button" class="ghost">New name</button>`);
  rename.onclick = async () => {
    rename.disabled = true;
    try { await guestRename(); paint(); } catch (e) { toast(e.message, { error: true }); }
    rename.disabled = false;
  };
  const leave = h(`<button type="button" class="ghost danger">Leave the class</button>`);
  leave.onclick = async () => {
    if (!(await confirmBox(t("Leave this class?"), t("You can come back with the class link while your teacher lets guests join."), { ok: t("Leave"), danger: true }))) return;
    await leaveAsGuest();
    say(t("You've left the class."));
    acts.innerHTML = "";
  };
  acts.append(rename, leave);
  page.querySelector(".gst-keep").textContent = t("What you save and add here stays in this browser. To keep it on your other devices, open Tamkeen in this browser and sign in.");

  const card = guestCard();
  // Class battles (6: guests battle too, with three of the six first creatures, 32 A, 33 B), on the guest's own
  // never-signed-in client; the room opens once the classroom says which words the teacher picked.
  const battles = h(`<div class="gst-battles"></div>`);
  page.querySelector(".gst-keep").before(battles);
  let battleId, stopBattles = () => {};
  const loaded = async (data) => {
    if (data.battle === battleId) return;
    battleId = data.battle;
    stopBattles();
    const folder = data.items.find((x) => x.id === data.battle);
    const now = guestCard();
    stopBattles = classBattles(battles, { classId: now ? now.class.id : "", words: folder ? battleWords(folder.notes) : [], client: await guestSb(),
      me: { name: now ? now.guest.name : t("Guest"), guest: true } });
  };
  classroomView(body, { load: guestClassroom, file: guestFile, language: card ? card.class.language : "" }, { canAdd: true, onLoaded: loaded });
}

if (typeof document !== "undefined" && !document.getElementById("gst-css")) {
  const style = document.createElement("style");
  style.id = "gst-css";
  style.textContent = `
    body.guest-mode .topbar, body.guest-mode .tabbar { display: none; }
    .gst { max-width: 860px; margin: 0 auto; display: flex; flex-direction: column; gap: var(--s-16); padding: var(--s-16) var(--s-16) var(--s-48); }
    .gst-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--s-12); flex-wrap: wrap; }
    .gst-head h1 { margin: 0 0 var(--s-4); }
    .gst-head p { margin: 0; }
    .gst-acts { display: flex; gap: var(--s-8); flex-wrap: wrap; }
    .gst-say { text-align: center; margin: var(--s-32) 0; }
    .gst-keep { text-align: center; margin: 0; }
    .gst-battles:empty { display: none; }
  `;
  document.head.append(style);
}
