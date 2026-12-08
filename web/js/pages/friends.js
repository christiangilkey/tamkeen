// Friends: three parts behind a segmented control at the top, so the page never turns into one
// endless scroll of different things:
//   Feed     my profile (photo, "What I'm studying") and what friends and guild-mates are studying
//   Friends  requests, adding someone, finding a friend, my friends
//   Guilds   invitations, my guilds and their members
// Every person and every guild is the same kind of row: picture or emblem, name, a status line
// (online / last seen), and the actions as line icons in the same place on the right.

import { esc, h, state, toast, showMenu } from "../app.js";
import { changeLink, onlineStatus, youngNote } from "../onlineage.js";
import * as social from "../social.js";
import { studyCard, studyEditor } from "../components/studycard.js";
import { avatar, tagChips } from "../components/avatar.js";
import { openModal } from "../components/modal.js";
import { icon } from "../icons.js";
import { gameBar } from "../game/friend-bar.js";
import { gameOn } from "../components/gameswitch.js";
import { battleFriend, homeRaids, publishNow } from "../game/friends-game.js";
import { feature } from "../prototype.js";
import { lastStreak } from "../review/flame.js";
import { streakNow } from "../review/streak.js";
import { fireHtml } from "../review/fire.js";
import { firstVisitTour } from "../components/tour.js";
import { moreButton } from "../components/safetyui.js";
import { dropZone } from "../filedrop.js";
import { classPartShown, invitesCount, noticeInvites } from "../dliclass.js";

// How long the list waits for my own game profile to be shared before it is drawn without waiting (ms).
export const PUBLISH_WAIT_MS = 3000;

// What is new in the classroom since the student last looked (prototype "class_start", decision 18 A: a dot, no
// messages). pages/class.js says how many after it loads the classroom; the dot is drawn at the next redraw.
let classNew = 0;
if (typeof window !== "undefined") window.addEventListener("tamkeen:class-seen", (e) => {
  const n = Number(e && e.detail && e.detail.count) || 0;
  if (n === classNew) return;
  classNew = n;
  for (const b of document.querySelectorAll('.seg-btn[data-seg="class"]')) {
    const dot = b.querySelector(".cls-newdot");
    if (n && !dot && !b.querySelector(".nav-count")) b.append(Object.assign(document.createElement("span"), { className: "nav-count cls-newdot" }));
    else if (!n && dot) dot.remove();
  }
});

// Remembered between sessions, per device: which part is showing, and whether my profile is folded.
const SEGMENT = "friends:segment";
const ME_COLLAPSED = "friends:me-collapsed";
const BASE_SEGMENTS = [["feed", "Activity"], ["friends", "Friends"], ["guilds", "Guilds"]];  // ("Activity", not "Feed": that word is the game's feeding a creature, and shares its translations)
const remembered = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage unavailable: it still works for now */ } };

/** "Online", "Last seen 5 min ago", ... from seconds since the person was last seen (null: never). */
export function seenText(seconds, online) {
  if (online) return "Online";
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "Not seen yet";
  const m = Math.floor(seconds / 60);
  if (m < 60) return `Last seen ${Math.max(1, m)} min ago`;
  const hrs = Math.floor(m / 60);
  if (hrs < 24) return `Last seen ${hrs} h ago`;
  const d = Math.floor(hrs / 24);
  return d < 30 ? `Last seen ${d} day${d === 1 ? "" : "s"} ago` : "Last seen over a month ago";
}

/** A sleek in-app yes/no box instead of the browser's plain one. Resolves to true or false. */
function confirmBox(title, text, { ok = "OK", danger = false } = {}) {
  return new Promise((resolve) => {
    let answer = false;
    const m = openModal({ title, onClose: () => resolve(answer) });
    const p = h(`<p class="muted"></p>`);
    p.textContent = text;
    const row = h(`<div class="confirm-buttons"><button type="button" class="ghost">Cancel</button>
      <button type="button" class="${danger ? "danger-solid" : "primary"}"></button></div>`);
    row.lastElementChild.textContent = ok;
    row.firstElementChild.onclick = () => m.close();
    row.lastElementChild.onclick = () => { answer = true; m.close(); };
    m.body.append(p, row);
    row.lastElementChild.focus();
  });
}

export async function render(view, { tab = "" } = {}) {
  // DLI students and teachers have one more part, Class (pages/class.js; prototype "class_tab"): the owner,
  // 2026-11-25, "The class tab should be a tab inside the Friends tab". Everyone else sees Friends as before.
  // The old address #/class opens Friends on it (`tab`: the app's routes).
  const withClass = classPartShown(); // (prototype "class_start": everyone signed in, to type a class code)
  const SEGMENTS = withClass ? [...BASE_SEGMENTS, ["class", "Class"]] : BASE_SEGMENTS;
  let segment = tab === "class" && withClass ? "class" : remembered(SEGMENT, "feed");
  if (!SEGMENTS.some(([id]) => id === segment)) segment = "feed";
  // The Class part is built once and kept while the page is open: the lists round it are redrawn every minute
  // and on every live update, and that must not throw away an invitation being typed.
  let classEl = null;
  let closeClass = null;
  // (Asked once here too: a device that didn't know I am a DLI student learns it and shows the Class part; an
  // invitation that is waiting gets its number on the Class button at the next redraw.)
  noticeInvites().then((n) => {
    if (disposed) return;
    if (!withClass && classPartShown()) window.dispatchEvent(new HashChangeEvent("hashchange")); // (draw the page again, with Class)
    else if (n && withClass) load();
  }).catch(() => {});
  function showClass(pane) {
    if (!classEl) {
      classEl = h(`<div class="friends-class"></div>`);
      import("./class.js").then((m) => m.render(classEl)).then((close) => { if (disposed) { if (close) close(); } else closeClass = close; })
        .catch((e) => toast(e.message, { error: true }));
    }
    pane.append(classEl);
  }
  view.append(h(`<div class="page friends-page">
    <h1 class="friends-title">Friends</h1>
    <div class="segmented" role="tablist" aria-label="Friends sections" hidden></div>
    <div id="body"><p class="muted friends-wait">Loading…</p></div>
    <input type="file" id="photo-file" accept="image/*" hidden>
  </div>`));
  const body = view.querySelector("#body");
  const segBar = view.querySelector(".segmented");
  const photoInput = view.querySelector("#photo-file");
  let disposed = false;
  let offPhotoDrop = () => {}; // (my profile's picture drop, made again each time it is drawn)
  let editing = false; // true while a form is open: live updates must not redraw over typing
  let friendQuery = ""; // what is typed in "Find a friend": kept across the list's live redraws
  const openGuilds = new Set(); // guilds whose member list is showing

  /** An action as a round line-icon button with a label for touch and screen readers. */
  function iconButton(name, label, run, { cls = "", count = 0 } = {}) {
    const b = h(`<button type="button" class="row-act ${cls}">${icon(name, 18)}${count ? `<span class="nav-count">${count}</span>` : ""}</button>`);
    b.title = label;
    b.setAttribute("aria-label", count ? `${label} (${count} new)` : label);
    b.onclick = async (e) => {
      e.stopPropagation();
      b.disabled = true;
      try { await run(b, e); } catch (err) { toast(err.message, { error: true }); }
      b.disabled = false;
    };
    return b;
  }

  /** The one row layout: lead (picture or emblem), name + tags, status line, then actions on the right. */
  function itemRow({ lead, name, tags = [], status = "", statusOn = false, game = null, actions = [], extra = null, onOpen = null, streak = false }) {
    const row = h(`<div class="item-row"><div class="item-main">
      <span class="item-lead"></span>
      <span class="item-text"><span class="item-name"><span class="n"></span></span><span class="item-status small"></span></span>
      <span class="item-game"></span><span class="item-actions"></span></div></div>`);
    row.querySelector(".item-lead").append(lead);
    row.querySelector(".n").textContent = name;
    if (tags.length) row.querySelector(".item-name").append(tagChips(tags));
    // A friend's daily streak right beside the name, the flame of Home's at the friend's own stage (review/fire.js;
    // the owner: 0 days shows too).
    if (streak) {
      const n = game ? streakNow(game) : 0;
      const chip = h(`<span class="name-streak${n ? "" : " cold"}" role="img"><b></b>${fireHtml(n)}</span>`);
      chip.querySelector("b").textContent = n.toLocaleString();
      const label = n === 1 ? "Daily streak: 1 day" : `Daily streak: ${n} days`;
      chip.title = label;
      chip.setAttribute("aria-label", label);
      row.querySelector(".item-name").append(chip);
    }
    const st = row.querySelector(".item-status");
    st.textContent = status;
    st.classList.toggle("on", statusOn);
    const bar = game ? gameBar(game, { game: gameOn(), name }) : null;
    if (bar) row.querySelector(".item-game").append(bar);
    else row.querySelector(".item-game").remove();
    row.querySelector(".item-actions").append(...actions);
    if (extra) row.append(extra);
    if (onOpen) {
      const main = row.querySelector(".item-main");
      main.classList.add("openable");
      main.onclick = (e) => { if (!e.target.closest("button, a")) onOpen(); };
    }
    return row;
  }

  function sectionCard(title, countText = "") {
    const sec = h(`<section class="card stack"><h2 class="sec-title"><span></span> <span class="muted small"></span></h2></section>`);
    sec.querySelector(".sec-title span").textContent = title;
    sec.querySelector(".sec-title .small").textContent = countText;
    return sec;
  }

  /** Show the chosen part and light its button: no network, no redrawing. */
  function showSegment() {
    segBar.querySelectorAll(".seg-btn").forEach((b) => {
      const on = b.dataset.seg === segment;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", String(on));
    });
    body.querySelectorAll(".seg-pane").forEach((pane) => { pane.hidden = pane.dataset.seg !== segment; });
  }

  /** A problem reaching the online service, with a way to try again. */
  function problem(message) {
    segBar.hidden = true;
    body.innerHTML = "";
    const p = h(`<div class="card"><p style="color:var(--danger)"></p><button type="button">Try again</button></div>`);
    p.querySelector("p").textContent = message;
    p.querySelector("button").onclick = load;
    body.append(p);
  }

  async function load() {
    if (editing) return;
    let st;
    let mine = null;
    let gs = { guilds: [], invites: [], sent: [] };
    let cards = new Map();
    let unread = new Map();
    let tags = new Map();
    let seen = new Map();
    let games = new Map();
    let blockedIds = new Set();
    // Still waiting after the online time limit (social.js ONLINE_WAIT_MS): say so, with a way to try again, instead of
    // "Loading…" with no end (the owner's phone, 2026-12-07). The answer, whenever it comes, is drawn as usual.
    const slow = setTimeout(() => {
      const wait = body.querySelector(".friends-wait");
      if (disposed || !wait) return;
      wait.textContent = "Still connecting to the online service…";
      let again = body.querySelector(".friends-again");
      if (!again) {
        again = h(`<button type="button" class="friends-again">Try again</button>`);
        again.onclick = () => { again.disabled = true; load(); };
        wait.after(again);
      }
      again.disabled = false;
    }, social.ONLINE_WAIT_MS);
    try {
      // Everything that doesn't depend on something else is asked for at the same time: on a phone
      // each request is a round trip, and waiting for them one after another made the page slow.
      // (Sharing my own game profile runs alongside; it is throttled and usually returns at once.)
      const published = publishNow().catch(() => false);
      [st, gs] = await Promise.all([social.friendsState(), social.guildsState().catch(() => null)]);
      gs = gs || { guilds: [], invites: [], sent: [] };
      if (st && st.me.username) {
        const everyone = [...new Set([st.me.id, ...st.friends.map((f) => f.user.id), ...gs.guilds.flatMap((g) => g.members.map((m) => m.id))])];
        // So my own bar (what friends see of me) is current; but only for a moment: the list never waits on it.
        await Promise.race([published, new Promise((r) => setTimeout(r, PUBLISH_WAIT_MS))]);
        let blocked;
        [mine, cards, unread, tags, seen, games, blocked] = await Promise.all([
          social.myStatus(), social.statusesOf(everyone.filter((id) => id !== st.me.id)), social.unreadCounts(),
          social.tagsOf(everyone), social.seenAgo(everyone),
          social.gameProfiles(everyone).catch(() => new Map()), // the bar is an extra: never block the list on it
          social.blockedPeople().catch(() => null), // (null: an online service that can't block yet)
        ]);
        blockedIds = new Set((blocked || []).map((b) => b.user_id));
      }
    } catch (e) {
      clearTimeout(slow);
      if (!disposed) problem(e.message);
      return;
    }
    clearTimeout(slow);
    if (disposed) return;
    // Signed in on this device, but the online service didn't answer, so there is no one to show (currentUser is null
    // then too): say that, not "Sign in with Google" (a sign-in the library keeps through a network failure).
    if (!st && social.hasSavedSession() && (await onlineStatus()) === "ok") {
      if (!disposed) problem("Couldn't reach the online service. Check your internet connection.");
      return;
    }
    // Typing in "Find a friend" when a live update redraws the list: remember, to give the cursor back.
    const findHadFocus = !!document.activeElement && document.activeElement.id === "friend-find";
    body.innerHTML = "";
    if (!st) {
      segBar.hidden = true;
      const card = h(`<div class="card stack empty-state">
        <h2>Learn together</h2>
        <p class="muted">Add friends by username, form guilds, message each other (with voice notes), send words and
          folders, and see what everyone is studying. Sign in with your Google account to start.</p>
        <div class="friends-signin"></div>
      </div>`);
      body.append(card);
      const spot = card.querySelector(".friends-signin");
      const connected = () => { toast("Signed in. Now choose a username."); load(); };
      const age = await onlineStatus();
      if (age === "young") {
        // Under 16 (onlineage.js): nothing goes online; say when Friends opens.
        card.querySelector("p").textContent = youngNote((state.status && state.status.settings || {}).online_from);
        card.append(changeLink()); // a wrong date: the same form as Settings ("tamkeen:online-age" redraws this)
        return;
      }
      const web = window.TAMKEEN_WEB === true;
      if (web && age === "ok") {
        // The web app: a "Sign in with Google" button right here; it goes to Google's page and back.
        social.connect({ host: spot }).then(connected).catch((err) => { if (!disposed && !err.age) toast(err.message, { error: true }); });
      } else {
        const b = h(`<button type="button" class="primary">Sign in with Google</button>`);
        b.onclick = async () => {
          b.disabled = true;
          b.textContent = "Signing in…";
          const back = () => { b.hidden = false; b.disabled = false; b.textContent = "Sign in with Google"; };
          // (in the web app, once the age is answered, Google's own button takes this one's place)
          try { const p = social.connect(web ? { host: spot } : {}); if (web) setTimeout(() => { if (b.disabled) b.hidden = true; }, 600); await p; connected(); }
          catch (err) {
            if (err.age) { back(); if ((await onlineStatus()) === "young") load(); return; }
            toast(err.message, { error: true }); back();
          }
        };
        spot.append(b);
      }
      return;
    }
    if (!st.me.username) {
      segBar.hidden = true;
      body.append(h(`<div class="card stack"><p>Pick a username first, so friends can find you.</p>
        <div><a class="btn primary" href="#/settings?s=account&show=friends">Choose a username</a></div></div>`));
      return;
    }

    const online = (id) => (seen.get(id) ?? Infinity) < social.ONLINE_WITHIN_SECONDS;
    const statusOf = (id) => seenText(seen.has(id) ? seen.get(id) : null, online(id));
    const friendIds = new Set(st.friends.map((f) => f.user.id));
    const pendingIds = new Set([...st.outgoing, ...st.incoming].map((r) => r.user.id));
    const messageAct = (userId) => iconButton("message", "Message", async () => { location.hash = `#/chat/${userId}`; },
      { cls: unread.get(userId) ? "has-new" : "", count: unread.get(userId) || 0 });
    // Only friends can message each other; for anyone else the row offers Add friend instead.
    const messageIfFriend = (userId) => (friendIds.has(userId) ? [messageAct(userId)] : []);
    // ⋯ : block (or unblock) and report.
    const moreAct = (user) => moreButton(user, () => ({ blocked: blockedIds.has(user.id), onChange: load }));

    // ----- the segmented control (with a count of what is waiting in each part) -----
    const waiting = { feed: 0, friends: st.incoming.length, guilds: gs.invites.length, class: withClass ? invitesCount() : 0 };
    segBar.hidden = false;
    segBar.innerHTML = "";
    for (const [id, label] of SEGMENTS) {
      const b = h(`<button type="button" role="tab" class="seg-btn${id === segment ? " on" : ""}" data-seg="${id}"><span></span></button>`);
      b.querySelector("span").textContent = label;
      b.setAttribute("aria-selected", String(id === segment));
      if (waiting[id]) b.append(h(`<span class="nav-count">${waiting[id]}</span>`));
      else if (id === "class" && classNew > 0) b.append(h(`<span class="nav-count cls-newdot" role="img" aria-label="New in the classroom"></span>`)); // (prototype class_start, 18 A)
      b.onclick = () => {
        if (segment === id) return;
        segment = id;
        remember(SEGMENT, id);
        showSegment();
        view.closest("#view")?.scrollTo?.({ top: 0 });
      };
      segBar.append(b);
    }

    // All three parts are drawn once from the data just loaded, each in its own pane, so switching
    // between them is instant; live updates and the minute's refresh redraw them quietly.
    const panes = {};
    for (const [id] of SEGMENTS) {
      panes[id] = h(`<div class="seg-pane" data-seg="${id}"></div>`);
      body.append(panes[id]);
    }
    let out = panes.feed;
    drawFeed();
    out = panes.friends;
    drawFriends();
    out = panes.guilds;
    drawGuilds();
    if (panes.class) showClass(panes.class);
    showSegment();
    firstVisitTour("friends", view.querySelector(".friends-page"), [
      { target: '.seg-btn[data-seg="feed"]', title: "Activity", text: "What your friends and guild-mates are studying right now, newest first." },
      { target: '.seg-btn[data-seg="friends"]', title: "Friends",
        text: "Add a friend by their username, answer friend requests, and message friends, with voice notes too." },
      { target: '.seg-btn[data-seg="guilds"]', title: "Guilds", text: "Study groups: make one or join one, and see what everyone in it is studying." },
      { target: ".me-photo", title: "Your picture", text: "Tap it to change the photo your friends see." },
      { target: ".me-card .game-bar", title: "What friends see", text: "Friends see this next to your name: your language, league, XP today, flashcard streak and favourite creature. Tap any part to see what it is." },
      { target: "#edit-card", title: "What I'm studying",
        text: "Show friends what you're learning from: a podcast episode, a video, a song or a film, with a short note." },
      { target: "#me-toggle", title: "Fold your profile", text: "Shrink your profile to one line, or open it again." },
      { target: ".row-act", title: "Message", text: "Opens a chat with that person. A number on it means new messages." },
    ]);

    // ======================================================== Feed
    function drawFeed() {
      // My profile: photo, name, tags, game bar, and my card. Folds to one line.
      const me = h(`<section class="card stack me-card">
        <div class="me-head"><button type="button" class="me-photo" title="Change your profile photo"></button>
          <div class="me-id"><div class="me-name"></div><div class="small muted">Tap your picture to change it</div></div>
          <span class="spacer"></span>
          ${st.me.avatar_path ? `<button type="button" class="ghost small-btn" id="photo-remove">Remove photo</button>` : ""}
          <button type="button" class="ghost" id="edit-card">Edit what I'm studying</button>
          <button type="button" class="ghost icon me-toggle" id="me-toggle">${icon("chevron", 18)}</button></div>
        <div id="my-card"></div></section>`);
      const fold = (closed) => {
        me.classList.toggle("collapsed", closed);
        const t = me.querySelector("#me-toggle");
        t.title = closed ? "Show my profile" : "Hide my profile";
        t.setAttribute("aria-label", t.title);
        t.setAttribute("aria-expanded", String(!closed));
      };
      fold(remembered(ME_COLLAPSED, "0") === "1");
      me.querySelector("#me-toggle").onclick = () => {
        const closed = !me.classList.contains("collapsed");
        remember(ME_COLLAPSED, closed ? "1" : "0");
        fold(closed);
      };
      me.querySelector(".me-photo").append(avatar(st.me, { online: true, large: true }));
      me.querySelector(".me-name").textContent = `@${st.me.username}`;
      if ((tags.get(st.me.id) || []).length) me.querySelector(".me-name").append(" ", tagChips(tags.get(st.me.id)));
      // My own streak as worked out here just now (what was sent may be a few minutes old, or not
      // stored at all by an online database older than the flame).
      const flame = lastStreak();
      const myGame = games.get(st.me.id);
      const myBar = myGame ? gameBar(flame ? { ...myGame, ...flame.row } : myGame, { game: gameOn(), me: true, today: flame && flame.result }) : null;
      if (myBar) {
        // What friends see next to my name. The favourite creature is chosen on the Creatures page of the game.
        myBar.title = "This is what friends see next to your name";
        me.querySelector(".me-head .spacer").after(myBar);
      }
      me.querySelector(".me-photo").onclick = () => photoInput.click();
      // A picture dropped on my profile (prototype drag_drop, filedrop.js) becomes my photo, as one chosen by tapping it.
      offPhotoDrop();
      offPhotoDrop = dropZone(me, {
        label: "Drop to use as your profile photo",
        hint: "Friends see it next to your name.",
        accept: "image/*",
        multiple: false,
        many: "Drop one picture.",
        wrongKind: "That isn't a picture. Drop a photo here (JPG, PNG, WebP…).",
        onFiles: ([file]) => setPhoto(file),
        say: toast,
      });
      const removeBtn = me.querySelector("#photo-remove");
      if (removeBtn) {
        removeBtn.onclick = async () => {
          try { await social.removeAvatar(); toast("Photo removed."); } catch (e) { toast(e.message, { error: true }); }
          load();
        };
      }
      const myBox = me.querySelector("#my-card");
      const card = studyCard(mine, { own: true });
      if (card) myBox.append(card);
      else myBox.append(h(`<p class="small muted">Show your friends what you're learning from: a podcast episode, a YouTube
        video, a song, a film. Add a short note too.</p>`));
      me.querySelector("#edit-card").onclick = (e) => {
        editing = true;
        e.target.hidden = true;
        myBox.innerHTML = "";
        const editor = studyEditor(mine, () => { editing = false; load(); });
        const cancel = h(`<button type="button" class="ghost">Cancel</button>`);
        cancel.onclick = () => { editing = false; load(); };
        editor.querySelector("#se-save").after(cancel);
        myBox.append(editor);
      };
      out.append(me);

      // What friends and guild-mates are studying, most recently changed first.
      const people = new Map();
      for (const f of st.friends) people.set(f.user.id, f.user);
      for (const g of gs.guilds) for (const m of g.members) if (m.id !== st.me.id && !people.has(m.id)) people.set(m.id, m);
      const feed = [...people.values()].map((u) => ({ u, c: cards.get(u.id) }))
        .filter(({ c }) => c && ((c.studying && c.studying.length) || c.message))
        .sort((a, b) => String(b.c.updated_at || "").localeCompare(String(a.c.updated_at || "")));
      const sec = sectionCard("What everyone is studying");
      if (!feed.length) {
        sec.append(h(`<p class="small muted">${people.size ? "Nobody has shared what they're studying yet." :
          "Add friends or join a guild to see what they're studying here."}</p>`));
      }
      for (const { u, c } of feed) {
        sec.append(itemRow({
          lead: avatar(u, { online: online(u.id) }), name: u.username, tags: tags.get(u.id) || [],
          status: statusOf(u.id), statusOn: online(u.id), game: games.get(u.id), actions: messageIfFriend(u.id), extra: studyCard(c),
        }));
      }
      out.append(sec);
    }

    // ======================================================== Friends
    function drawFriends() {
      if (st.incoming.length) {
        const sec = sectionCard("Friend requests", String(st.incoming.length));
        for (const r of st.incoming) {
          sec.append(itemRow({ lead: avatar(r.user, { online: null }), name: r.user.username, status: "Wants to be friends", actions: [
            iconButton("check", "Accept", async () => { await social.acceptFriend(r.id); toast(`You and ${r.user.username} are now friends.`); load(); }, { cls: "go" }),
            iconButton("close", "Decline", async () => { await social.removeFriendship(r.id); load(); }),
            moreAct(r.user),
          ] }));
        }
        out.append(sec);
      }

      const add = h(`<form class="card add-friend">
        <label for="friend-name" class="sec-title">Add a friend</label>
        <div class="add-row"><input type="text" id="friend-name" placeholder="Their username" autocomplete="off" spellcheck="false" maxlength="21">
        <button type="submit" class="primary">Send request</button></div>
      </form>`);
      add.onsubmit = async (e) => {
        e.preventDefault();
        const input = add.querySelector("input");
        const btn = add.querySelector("button");
        btn.disabled = true;
        try {
          const r = await social.addFriend(input.value);
          toast(r.accepted ? `You and ${r.username} are now friends.` : `Request sent to ${r.username}.`);
          input.value = "";
          load();
        } catch (err) {
          toast(err.message, { error: true });
        } finally {
          btn.disabled = false;
        }
      };
      out.append(add);

      const onlineCount = st.friends.filter((f) => online(f.user.id)).length;
      const list = sectionCard("Your friends", st.friends.length ? `${st.friends.length} · ${onlineCount} online` : "");
      if (!st.friends.length) {
        list.append(h(`<p class="small muted">No friends yet. Share your username, <strong>@${esc(st.me.username)}</strong>,
          or add someone above.</p>`));
      }
      // Online friends first, then the most recently seen, then by name.
      const sorted = [...st.friends].sort((a, b) => (online(b.user.id) - online(a.user.id))
        || ((seen.get(a.user.id) ?? Infinity) - (seen.get(b.user.id) ?? Infinity)) || a.user.username.localeCompare(b.user.username));
      const rows = [];
      for (const f of sorted) {
        const row = itemRow({
          lead: avatar(f.user, { online: online(f.user.id) }), name: f.user.username, tags: tags.get(f.user.id) || [],
          status: statusOf(f.user.id), statusOn: online(f.user.id), game: games.get(f.user.id), streak: true,
          // Battle: the choice of battle (their team as usual, or a folder challenge), then the battle (friends-game.js).
          actions: [messageAct(f.user.id), ...(gameOn() ? [iconButton("game", "Battle", () => battleFriend(f.user))] : []),
            iconButton("userminus", "Remove friend", async () => {
            if (!(await confirmBox(`Remove ${f.user.username}?`, `${f.user.username} will no longer be on your friends list. You can add each other again later.`,
              { ok: "Remove", danger: true }))) return;
            await social.removeFriendship(f.id);
            load();
          }, { cls: "warn" }), moreAct(f.user)],
        });
        // What "Find a friend" looks through: the name and any guild tags.
        rows.push([row, [f.user.username, ...(tags.get(f.user.id) || [])].join(" ").toLowerCase()]);
      }
      if (st.friends.length) {
        // Find a friend: narrows the list as you type. The list redraws itself when friends come
        // online or message you, so the typed text (and the cursor) is put back afterwards.
        const find = h(`<input type="search" id="friend-find" class="friend-find" placeholder="Find a friend" aria-label="Find a friend"
          autocomplete="off" spellcheck="false">`);
        const none = h(`<p class="small muted" hidden></p>`);
        const filter = () => {
          const q = friendQuery.trim().replace(/^@/, "").toLowerCase();
          let shown = 0;
          for (const [row, hay] of rows) {
            row.hidden = !!q && !hay.includes(q);
            if (!row.hidden) shown++;
          }
          none.hidden = shown > 0;
          none.textContent = shown ? "" : `No friend called “${friendQuery.trim()}”.`;
        };
        find.value = friendQuery;
        find.oninput = () => { friendQuery = find.value; filter(); };
        list.append(find);
        for (const [row] of rows) list.append(row);
        list.append(none);
        filter();
        if (findHadFocus) setTimeout(() => { find.focus(); find.setSelectionRange(find.value.length, find.value.length); }, 0);
      }
      out.append(list);

      if (st.outgoing.length) {
        const sec = sectionCard("Waiting for them to accept");
        for (const r of st.outgoing) {
          sec.append(itemRow({ lead: avatar(r.user, { online: null }), name: r.user.username, status: "Request sent", actions: [
            iconButton("close", "Cancel request", async () => { await social.removeFriendship(r.id); load(); }),
          ] }));
        }
        out.append(sec);
      }
    }

    // ======================================================== Guilds
    function drawGuilds() {
      const emblem = (tag) => { const e = h(`<span class="guild-emblem"></span>`); e.textContent = tag; return e; };

      if (gs.invites.length) {
        const sec = sectionCard("Guild invitations", String(gs.invites.length));
        for (const inv of gs.invites) {
          sec.append(itemRow({ lead: emblem(inv.guild.tag), name: inv.guild.name, status: `${inv.inviter} invited you`, actions: [
            iconButton("check", "Join", async () => { await social.acceptGuildInvite(inv.id); toast(`You joined ${inv.guild.name}.`); load(); }, { cls: "go" }),
            iconButton("close", "Decline", async () => { await social.declineGuildInvite(inv.id).catch(() => {}); load(); }),
          ] }));
        }
        out.append(sec);
      }

      const sec = sectionCard("Your guilds", gs.guilds.length ? String(gs.guilds.length) : "");
      const newBtn = h(`<button type="button" class="ghost new-guild">${icon("add", 16)} New guild</button>`);
      sec.querySelector(".sec-title").append(newBtn);
      const form = h(`<div></div>`);
      sec.append(form);
      const guildForm = (target, existing, done) => {
        editing = true;
        target.innerHTML = "";
        const f = h(`<form class="guild-form">
          <div class="add-row"><input type="text" name="name" placeholder="Guild name" maxlength="40" required autocomplete="off">
          <input type="text" name="tag" class="tag-input" placeholder="TAG" maxlength="5" required autocomplete="off" title="${esc(social.GUILD_TAG_HELP)}"></div>
          <div class="small muted">The tag appears beside members' names. ${esc(social.GUILD_TAG_HELP)}</div>
          <div class="confirm-buttons"><button type="button" class="ghost" data-cancel>Cancel</button>
            <button type="submit" class="primary">${existing ? "Save" : "Create"}</button></div>
        </form>`);
        if (existing) { f.name.value = existing.name; f.tag.value = existing.tag; }
        f.querySelector("[data-cancel]").onclick = () => { editing = false; load(); };
        f.onsubmit = async (e) => {
          e.preventDefault();
          const name = f.name.value.trim();
          const tag = f.tag.value.trim().toUpperCase();
          try {
            await done(name, tag);
            editing = false;
            load();
          } catch (err) { toast(err.message, { error: true }); }
        };
        target.append(f);
        f.name.focus();
      };
      newBtn.onclick = () => guildForm(form, null,
        async (name, tag) => { await social.createGuild(name, tag); toast(`Guild “${name}” created. Invite your friends!`); });

      if (!gs.guilds.length) {
        sec.append(h(`<p class="small muted">A guild is a group of friends with its own name and tag. Everyone in it sees
          each other here, with what they're studying, and members who are friends can message each other. Create one, or
          wait for an invitation.</p>`));
      }
      for (const g of gs.guilds) {
        const others = g.members.filter((m) => m.id !== st.me.id);
        const nOnline = others.filter((m) => online(m.id)).length;
        const actions = [];
        actions.push(iconButton("userplus", "Invite a friend", async (b) => {
          const memberIds = new Set(g.members.map((m) => m.id));
          const invited = new Set(gs.sent.filter((s) => s.guild_id === g.id).map((s) => s.invitee));
          const choices = st.friends.filter((f) => !memberIds.has(f.user.id));
          if (!choices.length) {
            toast(st.friends.length ? "All your friends are already in this guild." : "Add a friend first, then invite them.");
            return;
          }
          const r = b.getBoundingClientRect();
          showMenu(r.left, r.bottom + 4, `Invite to ${g.name}`, choices.map((f) => ({
            label: `@${f.user.username}${invited.has(f.user.id) ? " (invited)" : ""}`,
            run: async () => {
              try { await social.inviteToGuild(g.id, f.user.id); toast(`Invited ${f.user.username} to ${g.name}.`); } catch (err) { toast(err.message, { error: true }); }
              load();
            },
          })));
        }));
        if (g.mine) {
          actions.push(iconButton("edit", "Rename", async () => {
            openGuilds.add(g.id);
            const target = sec.querySelector(`[data-guild="${g.id}"] .guild-edit`);
            guildForm(target, g, (name, tag) => social.updateGuild(g.id, { name, tag }));
          }));
        }
        actions.push(iconButton("leave", "Leave guild", async () => {
          const last = g.members.length === 1;
          const ok = await confirmBox(`Leave ${g.name}?`, last ? "You're the only member, so the guild will be closed."
            : g.mine ? "The longest-standing member becomes its founder." : "You can join again if someone invites you.", { ok: "Leave", danger: true });
          if (!ok) return;
          await social.leaveGuild(g.id);
          load();
        }, { cls: "warn" }));

        const open = openGuilds.has(g.id);
        const members = h(`<div class="guild-members"><div class="guild-edit"></div></div>`);
        members.hidden = !open;
        for (const m of others) {
          const mActs = messageIfFriend(m.id);
          if (!friendIds.has(m.id) && !blockedIds.has(m.id)) {
            mActs.push(pendingIds.has(m.id)
              ? iconButton("userplus", "Request pending", async () => {}, { cls: "muted-act" })
              : iconButton("userplus", "Add friend", async () => {
                const r = await social.addFriend(m.username);
                toast(r.accepted ? `You and ${r.username} are now friends.` : `Request sent to ${r.username}.`);
                load();
              }));
          }
          if (g.mine) {
            mActs.push(iconButton("userminus", `Remove from ${g.name}`, async () => {
              if (!(await confirmBox(`Remove ${m.username}?`, `${m.username} will no longer be in ${g.name}.`, { ok: "Remove", danger: true }))) return;
              await social.removeGuildMember(g.id, m.id);
              load();
            }, { cls: "warn" }));
          }
          mActs.push(moreAct(m));
          members.append(itemRow({
            lead: avatar(m, { online: online(m.id) }), name: m.username, tags: (tags.get(m.id) || []).filter((t) => t !== g.tag),
            status: m.id === g.owner ? `Founder · ${statusOf(m.id)}` : statusOf(m.id), statusOn: online(m.id),
            game: games.get(m.id), actions: mActs, extra: studyCard(cards.get(m.id)),
          }));
        }
        if (!others.length) members.append(h(`<p class="small muted">Just you so far. Invite a friend to get it going.</p>`));

        const status = `${g.members.length} member${g.members.length === 1 ? "" : "s"}${nOnline ? ` · ${nOnline} online` : ""}${g.mine ? " · you founded it" : ""}`;
        const toggle = h(`<button type="button" class="row-act chev-act${open ? " open" : ""}">${icon("chevron", 18)}</button>`);
        toggle.title = open ? "Hide members" : "Show members";
        toggle.setAttribute("aria-label", toggle.title);
        toggle.setAttribute("aria-expanded", String(open));
        const flip = () => {
          const nowOpen = members.hidden;
          members.hidden = !nowOpen;
          toggle.classList.toggle("open", nowOpen);
          toggle.title = nowOpen ? "Hide members" : "Show members";
          toggle.setAttribute("aria-label", toggle.title);
          toggle.setAttribute("aria-expanded", String(nowOpen));
          if (nowOpen) openGuilds.add(g.id); else openGuilds.delete(g.id);
        };
        toggle.onclick = (e) => { e.stopPropagation(); flip(); };
        const row = itemRow({ lead: emblem(g.tag), name: g.name, status, statusOn: nOnline > 0, actions: [...actions, toggle], extra: members, onOpen: flip });
        row.classList.add("guild-row");
        row.dataset.guild = g.id;
        sec.append(row);
      }
      out.append(sec);

      // Under the guilds: the guild tavern (a prototype: game/tavern.js), the same one as on Home, with what is loaded here.
      if (gameOn() && gs.guilds.length && feature("guild_tavern")) {
        const tavern = h(`<div class="guild-tavern" hidden></div>`);
        out.append(tavern);
        import("../game/tavern.js").then((m) => m.tavernBlock(tavern, { me: st.me.id, guilds: gs.guilds })).catch(() => {});
      }
      // Under the guilds: each guild's raid, the same block as on Home and the Battle screen (the owner: "Guild raids
      // should show up in the guilds tab aswell"). Loaded on its own; shown once there is something in it.
      if (gameOn() && gs.guilds.length) {
        const raids = h(`<div class="guild-raids" hidden></div>`);
        out.append(raids);
        homeRaids(raids).catch(() => {});
      }
    }
  }

  photoInput.onchange = () => {
    const file = photoInput.files[0];
    photoInput.value = "";
    if (file) setPhoto(file);
  };
  /** Make `file` my profile photo (chosen by tapping my picture, or dropped on my profile). */
  async function setPhoto(file) {
    try {
      toast("Uploading your photo…", { timeout: 1500 });
      await social.uploadAvatar(file);
      toast("Profile photo updated.");
    } catch (e) {
      toast(e.message, { error: true });
    }
    load();
  }

  await load();
  // Live: requests, invitations, messages, cards and guild changes appear without reloading;
  // online dots refresh every minute.
  let timer;
  // The date of birth changed (Settings, or "Change it" here): Friends opens or closes at once. (Listening before the
  // online service answers below, which can take a while, so a change made meanwhile isn't missed.)
  const onAge = () => { if (!disposed) load(); };
  window.addEventListener("tamkeen:online-age", onAge);
  const off = await social.onActivity(() => { clearTimeout(timer); timer = setTimeout(load, 300); });
  const tick = setInterval(load, 60000);
  return () => { disposed = true; window.removeEventListener("tamkeen:online-age", onAge); offPhotoDrop(); off(); clearTimeout(timer); clearInterval(tick); if (closeClass) closeClass(); };
}
