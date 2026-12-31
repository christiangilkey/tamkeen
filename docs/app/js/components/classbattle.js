// Class battles (prototype "class_start"; the owner's Class answers 4 A, 6, 16 A, 17 A, 27 A, 28 A, 32 A, 33 B).
// A student (or a guest) enters the class's battle room, sees who else is in it, and challenges one of them: a live
// 1v1 battle on the two devices, the same as a ranked one (game/rankedlive.js) but in mode "class": the questions are
// the class's battle words (the shared word list the teacher picked, classwords.battleWords), no rating changes
// (rules.js), and the usual battle XP (17 A).
// Who is in the room: Realtime presence on the channel `class-<class id>`; only those who pressed "Enter the battle
// room" are in it, and only their username (a guest's guest name) and how grown their team is are shown. Challenges go
// over the same channel; the battle itself on its own channel `ranked-class-<match id>`.
// A guest, or a student with no hatched creature, battles with three of the six first creatures (one per element,
// 32 A, 33 B), grown to match the team they meet (28 A). Nothing about them is kept.

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { loreCover } from "../game/loreload.js";
import { GUEST_PICKS, PICKS_KEY, STARTERS, cleanCall, cleanPicks, roomPlayers, seedOf, teamGrowth } from "../classwords.js";

const ASK_S = 30; // a challenge nobody answers is called off

const readPicks = () => { try { return cleanPicks(JSON.parse(localStorage.getItem(PICKS_KEY) || "[]")); } catch { return cleanPicks([]); } };
const keepPicks = (p) => { try { localStorage.setItem(PICKS_KEY, JSON.stringify(cleanPicks(p))); } catch { /* storage off */ } };

/** The starters picked, as a team the other device accepts (as a friend's), grown to `growth`. */
async function startersTeam(picks, growth, cards) {
  const [{ leaderGenome }, { loadout }] = await Promise.all([import("../game/gyms.js"), import("../game/battle.js")]);
  return cleanPicks(picks).map((id, i) => {
    const g = leaderGenome(id, growth, [], i);
    delete g.loadout;
    return { seed: g.seed, type: g.type, growth: Math.round(growth * 1000) / 1000, variant: null, name: "", equipped: {},
      loadout: loadout({ attacks: [], tags: [] }, g, null, { v2: feature("battle_moves_v2") }), known: 0, cards };
  });
}

/** My own team (signed in with a hatched creature), or [] (then the starters are used). */
async function ownTeam() {
  try {
    const [{ getGame }, { publicProfile }] = await Promise.all([import("../game/game.js"), import("../game/battle.js")]);
    return publicProfile(getGame(), null).team;
  } catch { return []; }
}

/**
 * The class battles card. `words`: the class's battle words (classwords.battleWords; [] when the teacher hasn't picked
 * any, 16 A). `client`: the Supabase client to use (social.sb(), or a guest's guestSb()). `me`: { name, guest }.
 * Returns stop(), which leaves the room.
 */
export function classBattles(el, { classId, words = [], client, me, teacher = false }) {
  el.innerHTML = "";
  const card = h(`<section class="cbt"><h3>Class battles</h3><div class="cbt-body"></div></section>`);
  el.append(card);
  const body = card.querySelector(".cbt-body");
  if (!words.length) {
    body.append(h(`<p class="muted"></p>`));
    body.firstChild.textContent = teacher ? t("Pick a shared word list for class battles: open one in the editor and tick “Use for class battles”.")
      : t("Your teacher hasn't picked the battle words yet.");
    return () => {};
  }
  const myKey = crypto.randomUUID();
  let ch = null, team = [], picks = readPicks(), players = [], busy = false, out = false;
  const asks = new Map(); // match -> { from, name, timer }: challenges to me waiting for an answer
  let mine = null;        // { match, to, name, timer }: my challenge waiting for an answer

  const intro = h(`<div class="cbt-intro"><p class="small muted">Battle a classmate with this class's words. Ratings don't change; you get the usual battle XP. In the room, the others in it see your name.</p>
    <div class="set-actions"><button type="button" class="primary">Enter the battle room</button></div></div>`);
  body.append(intro);
  intro.querySelector("button").onclick = enter;

  async function enter() {
    intro.querySelector("button").disabled = true;
    team = me.guest ? [] : await ownTeam();
    body.innerHTML = "";
    const room = h(`<div class="cbt-room"><div class="cbt-picks" hidden><p class="small muted">Your creatures for class battles: pick ${GUEST_PICKS}. They grow to match the team you meet.</p><div class="cbt-chips"></div></div>
      <div class="cbt-calls"></div><div class="cbt-list"><p class="small muted">Looking for classmates…</p></div>
      <div class="set-actions"><button type="button" class="ghost">Leave the battle room</button></div></div>`);
    body.append(room);
    room.querySelector(".set-actions button").onclick = () => { stop(); classBattles(el, { classId, words, client, me, teacher }); };
    if (!team.length) paintPicks(room.querySelector(".cbt-picks"));
    ch = client.channel(`class-${classId}`, { config: { presence: { key: myKey }, broadcast: { self: false, ack: false } } });
    ch.on("presence", { event: "sync" }, () => { players = roomPlayers(ch.presenceState(), myKey); paintList(); });
    ch.on("broadcast", { event: "call" }, ({ payload }) => heard(cleanCall(payload)));
    ch.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        if (out) return;
        await ch.track({ key: myKey, name: me.name, guest: !!me.guest, growth: team.length ? teamGrowth(team) : 0.3, cards: team.length ? Number(team[0].cards) || 0 : 0 });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        const list = card.querySelector(".cbt-list");
        if (list) list.textContent = t("Couldn't reach the battle room. Check your connection and try again.");
      }
    });
  }

  function paintPicks(box) {
    box.hidden = false;
    const chips = box.querySelector(".cbt-chips");
    Promise.all([import("../game/beasts.js"), import("../game/beastnames.js")]).then(([{ BEASTS }, { kindNameSaid }]) => { // (prototype "creature_names_new")
      const paint = () => {
        chips.innerHTML = "";
        for (const id of STARTERS) {
          const b = h(`<button type="button" class="cbt-chip"></button>`);
          b.textContent = BEASTS.some((x) => x.id === id) ? kindNameSaid(id) : t(id);
          b.setAttribute("aria-pressed", picks.includes(id) ? "true" : "false");
          b.onclick = () => {
            if (picks.includes(id)) { if (picks.length > 1) picks = picks.filter((x) => x !== id); } else picks = [...picks, id].slice(-GUEST_PICKS);
            keepPicks(picks);
            paint();
          };
          chips.append(b);
        }
      };
      paint();
    });
  }

  function paintList() {
    const list = card.querySelector(".cbt-list");
    if (!list) return;
    list.innerHTML = "";
    if (!players.length) { list.append(h(`<p class="small muted">Nobody else is in the battle room yet. Stay here: they show up when they come in.</p>`)); return; }
    for (const p of players) {
      const row = h(`<div class="cbt-row"><span class="cbt-name" translate="no"></span><button type="button">Challenge</button></div>`);
      row.querySelector(".cbt-name").textContent = p.guest ? `${p.name} · ${t("guest")}` : p.name;
      const b = row.querySelector("button");
      b.disabled = busy || !!mine;
      if (mine && mine.to === p.key) b.textContent = t("Waiting…");
      b.onclick = () => challenge(p);
      list.append(row);
    }
  }

  const call = (msg) => { try { ch.send({ type: "broadcast", event: "call", payload: { ...msg, name: me.name } }); } catch { /* the room is down */ } };

  function challenge(p) {
    if (busy || mine) return;
    const match = crypto.randomUUID();
    mine = { match, to: p.key, name: p.name, timer: setTimeout(() => { if (mine && mine.match === match) { call({ t: "off", from: myKey, to: p.key, match }); mine = null; paintList(); toast(t("{0} didn't answer.", p.name)); } }, ASK_S * 1000) };
    call({ t: "ask", from: myKey, to: p.key, match });
    paintList();
  }

  function heard(m) {
    if (!m || m.to !== myKey || out) return;
    const p = players.find((x) => x.key === m.from);
    if (!p) return; // (only someone in the room)
    if (m.t === "ask") {
      if (busy) { call({ t: "no", from: myKey, to: m.from, match: m.match }); return; }
      showAsk(m, p);
    } else if (m.t === "off") {
      const a = asks.get(m.match);
      if (a) { clearTimeout(a.timer); a.row.remove(); asks.delete(m.match); }
    } else if (mine && mine.match === m.match && mine.to === m.from) {
      clearTimeout(mine.timer);
      const was = mine;
      mine = null;
      if (m.t === "no") { toast(t("{0} can't battle right now.", p.name)); paintList(); return; }
      play({ match: was.match, host: true, rival: p });
    }
  }

  function showAsk(m, p) {
    const calls = card.querySelector(".cbt-calls");
    const row = h(`<div class="cbt-ask"><p><strong translate="no"></strong> <span></span></p><div class="set-actions"><button type="button" class="primary">Battle</button><button type="button" class="ghost">Not now</button></div></div>`);
    row.querySelector("strong").textContent = p.name;
    row.querySelector("span").textContent = t("challenges you to a class battle.");
    const [yes, no] = row.querySelectorAll("button");
    const drop = () => { const a = asks.get(m.match); if (a) clearTimeout(a.timer); asks.delete(m.match); row.remove(); };
    yes.onclick = () => { drop(); if (busy) return; call({ t: "yes", from: myKey, to: m.from, match: m.match }); play({ match: m.match, host: false, rival: p }); };
    no.onclick = () => { drop(); call({ t: "no", from: myKey, to: m.from, match: m.match }); };
    asks.set(m.match, { row, timer: setTimeout(drop, ASK_S * 1000) });
    calls.append(row);
  }

  async function play({ match, host, rival }) {
    busy = true;
    paintList();
    for (const [, a] of asks) { clearTimeout(a.timer); a.row.remove(); }
    asks.clear();
    let link = null, cancelled = false;
    const wait = h(`<div class="cbt-ask"><p></p><div class="set-actions"><button type="button" class="ghost">Cancel</button></div></div>`);
    wait.querySelector("p").textContent = t("Connecting to {0}…", rival.name);
    wait.querySelector("button").onclick = () => { cancelled = true; if (link) link.stop(); done(); };
    card.querySelector(".cbt-calls").append(wait);
    const done = () => { wait.remove(); busy = false; paintList(); };
    try {
      const { rankedLink, realtimeLink } = await import("../game/rankedlive.js");
      const mineTeam = team.length ? team : await startersTeam(picks, rival.growth, rival.cards);
      const transport = await realtimeLink(client, `class-${match}`);
      if (cancelled) { transport.close(); return; }
      link = rankedLink({
        host, seed: seedOf(match), team: mineTeam, cards: team.length ? Number(team[0].cards) || 0 : rival.cards, rival: { name: rival.name },
        transport, mode: "class", v2: feature("battle_moves_v2"),
        report: async () => {}, // (nothing to settle: no rating)
        finish: async (_said, lines) => {
          if (!lines) return;
          const d = document.createElement("div");
          d.textContent = t("A class battle: ratings don't change.");
          lines.append(d);
        },
      });
      await link.connect();
    } catch (e) {
      if (link) link.stop();
      if (!cancelled) toast(String(e && e.message) === "version" ? t("{0} has a different version of Tamkeen. Both of you need the newest one.", rival.name)
        : t("Couldn't connect to {0}.", rival.name), { error: true });
      done();
      return;
    }
    if (cancelled) return;
    loreCover(); // (so the page doesn't flash between the dialog and the battle screen: prototype lore_loading)
    done();
    busy = true;
    const { runLiveBattle } = await import("../game/livebattle-ui.js");
    runLiveBattle({ mode: "class", rival: { id: null, name: rival.name }, net: link, words, again: () => {} }, words);
    // (back in the room once the battle screen closes: the battle screen is a layer over this page)
    const free = setInterval(() => { if (!document.querySelector(".lb-stage")) { clearInterval(free); busy = false; paintList(); } }, 1500);
  }

  function stop() {
    out = true;
    if (mine) clearTimeout(mine.timer);
    for (const [, a] of asks) clearTimeout(a.timer);
    if (ch) { try { ch.untrack(); } catch { /* gone */ } try { client.removeChannel(ch); } catch { /* gone */ } }
    ch = null;
  }
  return stop;
}

if (typeof document !== "undefined" && !document.getElementById("cbt-css")) {
  const style = document.createElement("style");
  style.id = "cbt-css";
  style.textContent = `
    .cbt { display: flex; flex-direction: column; gap: var(--s-12); }
    .cbt h3 { margin: 0; font-size: var(--fs-20); }
    .cbt-body, .cbt-room, .cbt-intro, .cbt-calls, .cbt-picks { display: flex; flex-direction: column; gap: var(--s-12); }
    .cbt-intro p, .cbt-picks p, .cbt-ask p { margin: 0; }
    .cbt-chips { display: flex; flex-wrap: wrap; gap: var(--s-8); }
    .cbt-chip { min-height: 44px; border-radius: var(--r-pill); corner-shape: round; }
    .cbt-chip[aria-pressed="true"] { background: var(--teal); color: var(--teal-ink); }
    .cbt-list { display: flex; flex-direction: column; }
    .cbt-row { display: flex; align-items: center; justify-content: space-between; gap: var(--s-12); padding: var(--s-8) 0; min-height: 56px; }
    .cbt-row + .cbt-row { border-top: 1px solid var(--line); }
    .cbt-name { overflow-wrap: anywhere; }
    .cbt-row button { min-height: 44px; }
    .cbt-ask { display: flex; flex-direction: column; gap: var(--s-8); padding: var(--s-12) 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
  `;
  document.head.append(style);
}
