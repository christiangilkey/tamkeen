// Live raid bosses on the page (prototype "raid_live"; the owner, 2026-12-03: raid bosses fought in a real battle,
// several people joining at the same time; "the huge battles will replace the current raid battles"). The raid block
// on Home and on the Battle screen's Friends side (in place of the old guild raid's health bar), gathering a raid,
// joining one a friend or guild-mate is gathering, the box while it gathers, then the battle (raidlive.js on the
// battle screen). The rules are raid.js's, the server's supabase/v23-raid-live.sql (raidsync.js).

import { api, h, toast } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { eggLocked } from "./firstegg-ui.js";
import { onlineStatus } from "../onlineage.js";
import { icon as lineIcon } from "../icons.js";
import { problemLink } from "../components/problemlink.js";
import * as raids from "../raidsync.js";
import { BOSSES, BATTLE_UNLOCK_WORDS, TYPES, defenceOf } from "./data.js";
import { elementOfVersion } from "./raidelements.js";
import { GATHER_S, RAID_MAX, RAID_MIN, RAID_WORDS_MIN, STUN_S, raidBossFor, raidBossName, raidBossOfDay, raidVersion, raidWords, scriptOf } from "./raid.js";
import { RAID_TUNE } from "./battleform.js";
import { claimRaid, pickQuestion, weekNumber } from "./rules.js";
import { fighters, publicProfile, rentalPool } from "./battle.js";
import { announce, getGame, saveGame, sfx, tellColouring } from "./game.js";
import { icon, iconEl, warmArt } from "./render.js";
import { block, details } from "./screenparts.js";
import { loreCover } from "./loreload.js";
import { TRICK_TEXT, raidSheets, versionsOf } from "./raidvariants.js";
import { bossPicture } from "./raidpic.js";

const bossOf = (id) => BOSSES.find((b) => b.id === id) || { id, name: raidBossName(id), text: "" };
/** The boss's name, as every screen gives it: never with its version, which only the picture shows (the owner, 2026-12-19). */
export const bossName = (id) => t(raidBossName(id) || bossOf(id).name);
/** The boss on `date`: the day's with the prototype "raid_daily" (raid.js raidBossOfDay), else the week's. */
const daily = () => feature("raid_daily");
const bossOn = (date) => (daily() ? raidBossOfDay(date) : raidBossFor(date));

/** Why this player can't raid yet (a sentence), or "": enough words with meanings, a hatched creature. */
function notReady(game, vocab) {
  if (eggLocked()) return t("Hatch your egg first"); // (prototype first_egg)
  if (vocab.length < BATTLE_UNLOCK_WORDS) return t("Battles unlock at {0} saved words. You have {1}.", BATTLE_UNLOCK_WORDS, vocab.length);
  if (!pickQuestion(game, raidWords(vocab))) return t("Your words need meanings before they can be asked. Fill some in on the Vocab page.");
  if (!publicProfile(game, null).team.length) return t("You need a hatched creature in your team to battle.");
  return "";
}
/** Who may raid here: "ok", or why not ("young": under 16 or not asked; "out": not signed in). */
async function whoCan() {
  if ((await onlineStatus()) !== "ok") return "young";
  const social = await import("../social.js");
  return (await social.currentUser().catch(() => null)) ? "ok" : "out";
}

/**
 * The raid block: this week's boss, who has beaten it, raids friends and guild-mates are gathering now (Join), and
 * "Gather a raid". Null without the prototype. `me` is the signed-in user ({id}), or null.
 */
export function raidLiveBlock(me, changed = () => {}) {
  if (!feature("raid_live")) return null;
  const now = new Date();
  const week = weekNumber(now);
  const boss = bossOf(bossOn(now)), version = raidVersion(boss.id, +now); // (the one you will fight)
  const ask = h(`<button type="button" class="ghost icon fr-raid-help">${lineIcon("question", 18)}</button>`);
  ask.title = t("How raids work");
  ask.setAttribute("aria-label", ask.title);
  ask.onclick = () => raidLiveHelp();
  const b = block(t("Raid: {0}", bossName(boss.id)), ask);
  b.classList.add("rd-block");
  b.querySelector(".gs-label").after(experimental()); // (the owner, picture 46 A: raids are new, marked "Experimental")
  const stage = h(`<button type="button" class="fr-boss"><span class="boss"></span><span class="fr-boss-text"><strong></strong></span></button>`);
  bossPicture(stage.querySelector(".boss"), boss.id, version);
  stage.querySelector("strong").textContent = bossName(boss.id);
  stage.onclick = () => raidLiveHelp();
  if (feature("raid_elements")) stage.querySelector(".fr-boss-text").append(elementLine(elementOfVersion(boss.id, version)));
  const body = h(`<div class="rd-body"><p class="gs-state muted">${t("Loading…")}</p></div>`);
  b.append(stage, body, problemLine());
  fill();
  return b;

  async function fill() {
    const who = await whoCan();
    if (who === "young") { say(t("Raids are online: they open with Friends.")); return; }
    if (who === "out" || !me) { say(t("Sign in to Friends first to join raids.")); return; }
    let wk, open;
    try { [wk, open] = await Promise.all([raids.week(week), raids.invites()]); } catch (e) { say(e.message); return; }
    if (!b.isConnected) return;
    body.replaceChildren();
    const game = getGame();
    if (wk.mine && game.raid !== week) { // beaten on another device, or the reward not taken yet
      const btn = h(`<button type="button" class="primary gs-wide">${icon("trophy")}<span></span></button>`);
      btn.querySelector("span").textContent = t("Claim the raid reward");
      btn.onclick = () => { payWeek(); changed(); fill(); };
      body.append(btn);
    } else if (wk.mine && daily()) body.append(line(t("You have this week's raid reward. Fight {0} any time: right answers still earn battle XP.", bossName(boss.id))));
    else if (wk.mine) body.append(line(t("You beat {0} this week. Fight it again any time: right answers still earn battle XP.", bossName(boss.id))));
    if (wk.beaten.length) body.append(line(t("Beaten this week by: {0}", wk.beaten.join(", ")), true));
    for (const inv of open) {
      if (!versionsOf(inv.boss).length) continue; // (an older app's raid on a boss that has no version yet)
      const row = h(`<div class="rd-invite"><span class="rd-invite-text"></span><button type="button" class="primary small"></button></div>`);
      row.querySelector(".rd-invite-text").textContent = t("{0} is gathering a raid on {1} ({2} of {3} in)", inv.opener, bossName(inv.boss), inv.members.length, RAID_MAX);
      row.querySelector(".rd-invite-text").setAttribute("translate", "no");
      row.querySelector("button").textContent = t("Join");
      row.querySelector("button").onclick = () => gather(() => raids.join(inv.raid), changed);
      body.append(row);
    }
    const go = h(`<button type="button" class="gs-wide">${icon("battle")}<span></span></button>`);
    go.querySelector("span").textContent = t("Gather a raid");
    if (!open.length) go.classList.add("primary");
    go.onclick = () => gather(() => raids.open(boss.id, week), changed);
    body.append(go, line(t("Your friends and guild-mates who are online now can join: {0} to {1} players.", RAID_MIN, RAID_MAX), true));
    const noon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12), next = bossOn(noon);
    if (daily() && next !== boss.id) body.append(line(t("Tomorrow's boss: {0}", bossName(next)), true));
    body.append(practiceButton(boss.id));
  }
  function say(text) { body.replaceChildren(line(text), practiceButton(boss.id)); }
}
/** The boss's element this time, and which of your creatures' elements hit it hard (prototype raid_elements). */
function elementLine(el) {
  const p = h(`<span class="rd-element small"><span class="rd-el"></span><span class="rd-el"></span></span>`), [a, b] = p.children;
  const names = (ids) => ids.map((id) => t(TYPES[id].name)).join(", ");
  a.append(iconEl(`type_${el}`, 16), document.createTextNode(t("{0} this time", t(TYPES[el].name))));
  b.textContent = t("Hits it hard: {0}", names(defenceOf(el).weakTo));
  return p;
}
/** The small "Experimental" tag beside a raid's name (picture 46 A). */
export function experimental() {
  const tag = h(`<span class="pill rd-exp"></span>`);
  tag.textContent = t("Experimental");
  tag.title = t("Raids are new. Found a problem?");
  return tag;
}
/** "Raids are new. Found a problem? Report a problem": the email of Settings → Contact (components/contact.js). */
export function problemLine() {
  const p = h(`<p class="gs-state small muted rd-problem"><span></span> </p>`);
  p.firstChild.textContent = t("Raids are new. Found a problem?");
  p.append(problemLink("raids"));
  return p;
}
const line = (text, small = false) => { const p = h(`<p class="gs-state${small ? " small" : ""} muted"></p>`); p.textContent = text; return p; };

/** "Practice with helpers": the raid on this device, with three computer-played helpers (no reward but battle XP). */
function practiceButton(bossId) {
  const btn = h(`<button type="button" class="ghost gs-wide">${icon("battle")}<span></span></button>`);
  btn.querySelector("span").textContent = t("Practice with helpers");
  btn.title = t("Try the raid on this device with three computer-played helpers. Battle XP only: the week's reward needs a real raid.");
  btn.onclick = () => practice(bossId);
  return btn;
}
async function practice(bossId) {
  let vocab = [];
  try { vocab = await api("/vocab"); } catch { /* none */ }
  const game = getGame();
  const why = notReady(game, vocab);
  if (why) { toast(why); return; }
  const { practiceNet } = await import("./raidlive.js");
  const { teamFrom } = await import("./partylive.js"); // (the team as a real raid takes it: as friends see it)
  const pool = rentalPool(weekNumber(new Date()));
  const allies = [0, 1, 2].map((i) => ({ username: t("Helper {0}", i + 1), team: fighters(null, pool.slice(i * 2, i * 2 + 2)), cards: vocab.length }));
  const net = practiceNet({ boss: bossId, team: teamFrom(publicProfile(game, null).team), cards: vocab.length, v2: feature("battle_moves_v2"), lang: scriptOf(raidWords(vocab)), allies, variants: feature("raid_variants"), look: raidVersion(bossId), focus: feature("pve_focus"), elements: feature("raid_elements"), fair: feature("raid_fair"),
    cardMode: feature("battle_same"), tune: feature("battle_same") ? RAID_TUNE : {} });
  saveGame();
  const { runLiveBattle } = await import("./livebattle-ui.js");
  runLiveBattle({ mode: "raid", rival: { id: null, name: bossName(bossId) }, net, words: raidWords(vocab) }, vocab);
}

/** The week's reward, once a week (rules.claimRaid): shown as any reward is. */
function payWeek() {
  const game = getGame();
  const pay = claimRaid(game, new Date());
  if (!pay) return null;
  saveGame();
  sfx("jackpot");
  announce({ type: "raid", xp: pay.xp, tier: "jackpot", badges: pay.badges });
  toast(t("Raid won: +{0} XP and {1} coins.", pay.xp, pay.coins));
  if (pay.colouring) tellColouring(pay.colouring);
  return pay;
}

/**
 * The gathering as a scene (prototype "game_menus", gamemenus.js raidGathering). Each player stands there with the first
 * creature they show: mine from my own game, a friend's or guild-mate's from the game profile their app already shares
 * with them (social.gameProfiles, checked by remote.js as everywhere). Anyone else's profile isn't given out by the
 * server, so they stand as a shadow with their name; nothing new is asked of it or sent.
 */
async function gatherScene({ read, left, start, versionOf }) {
  const [{ raidGathering }, { portrait }, { showcaseGenome }] = await Promise.all([import("./gamemenus.js"), import("./battle-ui.js"), import("./battle.js")]);
  const shown = new Map(); // member id → genome, or null while it isn't known
  const mine = publicProfile(getGame(), null);
  const look = async (id) => {
    try {
      const [social, { cleanProfiles }] = await Promise.all([import("../social.js"), import("./remote.js")]);
      const p = cleanProfiles(await social.gameProfiles([id])).get(id);
      const genome = p && (showcaseGenome(p) || (p.team || [])[0]);
      if (genome) { shown.set(id, genome); scene.redraw(); }
    } catch { /* (a shadow then) */ }
  };
  const creature = (m) => {
    if (m.me) return mine.team[0] ? portrait(mine.team[0], 72) : null;
    if (!m.id) return null;
    if (!shown.has(m.id)) { shown.set(m.id, null); look(m.id); }
    return shown.get(m.id) ? portrait(shown.get(m.id), 72) : null;
  };
  const bossNow = (id) => ({ name: bossName(id), version: versionOf(id) });
  const scene = raidGathering({ read, left, start, creature, bossOf: bossNow, gatherS: GATHER_S, max: RAID_MAX, min: RAID_MIN });
  return scene;
}
/**
 * The box while a raid gathers: who is in, the time left, Start (the opener, from RAID_MIN players) and Leave. It
 * keeps the place by asking the server every few seconds; once the raid starts, the battle opens on every device.
 * `begin` opens or joins the raid (raidsync.open / join).
 */
export async function gather(begin, changed = () => {}) {
  let vocab = [];
  try { vocab = await api("/vocab"); } catch { /* none */ }
  const why = notReady(getGame(), vocab);
  if (why) { toast(why); return; }
  let raid = null, problem = "", stop = false, timer = 0, starting = false;
  const versions = new Map(); // (the version shown here is the one fought, whatever midnight passes while it gathers)
  const versionOf = (id) => { if (!versions.has(id)) versions.set(id, raidVersion(id)); return versions.get(id); };
  const scene = feature("game_menus") ? await gatherScene({ versionOf, read: () => ({ raid, problem }), left: () => close(), start: () => startNow() }) : null;
  const d = scene || details(() => {
    if (problem) return { title: t("Raid"), text: problem, buttons: [{ word: "Close", primary: true, run: () => close() }] };
    if (!raid) return { title: t("Raid"), text: t("Loading…"), buttons: [{ word: "Cancel", run: () => close() }] };
    const left = Math.max(0, Math.round(GATHER_S - raid.age));
    const list = h(`<ol class="rd-members"></ol>`);
    for (const m of raid.members) {
      const li = h(`<li><span translate="no"></span></li>`);
      li.firstChild.textContent = m.me ? t("You") : m.username;
      if (m.me) li.firstChild.removeAttribute("translate");
      list.append(li);
    }
    const pic = h(`<span class="boss rd-boss"></span>`);
    bossPicture(pic, raid.boss, versionOf(raid.boss));
    const mineToStart = raid.host;
    const enough = raid.members.length >= RAID_MIN;
    return {
      title: t("Raid on {0}", bossName(raid.boss)),
      pic,
      text: mineToStart ? (enough ? t("Start when everyone is in, or wait: at {0} players it starts by itself.", RAID_MAX) : t("Waiting for friends and guild-mates to join…"))
        : t("Waiting for the one who gathered it to start…"),
      more: list,
      note: t("{0} of {1} players · {2} s left to gather", raid.members.length, RAID_MAX, left),
      buttons: [
        { word: "Leave", run: () => close() },
        ...(mineToStart ? [{ word: "Start", primary: true, run: () => startNow() }] : []),
      ],
    };
  });
  const closeBox = d.close;
  d.close = () => close();
  try { raid = await begin(); } catch (e) { problem = e.message; d.redraw(); return; }
  if (scene && stop) { if (raid && raid.raid) raids.leave(raid.raid).catch(() => {}); return; } // (closed while it was opening)
  d.redraw();
  timer = setTimeout(poll, raids.POLL_MS);

  async function poll() {
    if (stop) return;
    try { raid = await raids.poll(raid.raid); } catch (e) { problem = e.message; d.redraw(); return; }
    if (stop) return;
    if (raid.state === "started") { stop = true; closeBox(); changed(); battle(raid, vocab, versionOf(raid.boss)); return; }
    if (raid.state !== "open") { problem = t("This raid was called off."); d.redraw(); return; }
    d.redraw();
    timer = setTimeout(poll, raids.POLL_MS);
  }
  async function startNow() {
    if (starting || !raid) return;
    if (raid.members.length < RAID_MIN) { toast(t("At least two players are needed to start.")); return; }
    starting = true;
    try { raid = await raids.start(raid.raid); } catch (e) { toast(e.message); starting = false; return; }
    clearTimeout(timer);
    poll();
  }
  function close() {
    stop = true;
    clearTimeout(timer);
    closeBox();
    if (raid && raid.raid && raid.state === "open") raids.leave(raid.raid).catch(() => {});
    changed();
  }
}

/** The raid's battle: the devices meet on the raid's channel, then the battle screen opens with a raid link. */
async function battle(raid, vocab, look) {
  const game = getGame();
  const social = await import("../social.js");
  const me = await social.currentUser().catch(() => null);
  if (!me) return;
  const { raidNet } = await import("./raidlive.js");
  const { realtimeLink } = await import("./partylive.js");
  let link = null, cancelled = false;
  warmArt(raidSheets(raid.boss, look)); // (its pictures come in while the players meet)
  const d = details(() => ({ title: t("Getting ready"), text: t("Meeting the other players…"), buttons: [{ word: "Cancel", run: () => { cancelled = true; if (link) link.stop(); d.close(); raids.report(raid.raid, "broken").catch(() => {}); } }] }));
  try {
    const transport = await realtimeLink(await social.sb(), raid.raid);
    if (cancelled) { transport.close(); return; }
    link = raidNet({ raid, me: me.id, team: publicProfile(game, null).team, cards: vocab.length, v2: feature("battle_moves_v2"), lang: scriptOf(raidWords(vocab)), transport, variants: feature("raid_variants"), look, focus: feature("pve_focus"), elements: feature("raid_elements"), fair: feature("raid_fair"), ownCards: feature("battle_same") && feature("raid_cards"),
      report: (said) => raids.report(raid.raid, said).then((r) => { if (said === "won") afterWin(raid); return r; }, () => null) });
    await link.connect();
  } catch (e) {
    if (link) link.stop();
    d.close();
    if (!cancelled) toast(String(e && e.message) === "version" ? t("Someone in the raid has a different version of Tamkeen. Everyone needs the newest one.") : t("Couldn't meet the other players. Nothing counts."));
    raids.report(raid.raid, "broken").catch(() => {});
    return;
  }
  if (cancelled) return;
  loreCover(); // (so the page doesn't flash between the dialog and the battle screen: prototype lore_loading)
  d.close();
  saveGame();
  const { runLiveBattle } = await import("./livebattle-ui.js");
  runLiveBattle({ mode: "raid", rival: { id: null, name: bossName(raid.boss) }, net: link, words: raidWords(vocab) }, vocab);
}

/** A raid won: the week's reward once the server agrees (or after a short wait, if the others haven't reported). */
async function afterWin(raid) {
  const week = weekNumber(new Date());
  if (getGame().raid === week) return;
  for (let i = 0; i < 8; i++) {
    let r = null;
    try { r = await raids.poll(raid.raid); } catch { break; }
    if (r.outcome === "won") break;
    if (r.outcome === "lost" || r.outcome === "void") return;
    await new Promise((ok) => setTimeout(ok, 2500));
  }
  payWeek();
}

/** How raids work, in plain words, with the real numbers. */
export function raidLiveHelp() {
  const ul = h(`<ul class="info-list"></ul>`);
  const add = (text) => { const li = h(`<li></li>`); li.textContent = text; ul.append(li); };
  if (feature("raid_daily")) add(t("A raid is a live battle: {0} to {1} friends and guild-mates fight today's boss together, each with their own creatures and their own words.", RAID_MIN, RAID_MAX));
  else add(t("A raid is a live battle: {0} to {1} friends and guild-mates fight this week's boss together, each with their own creatures and their own words.", RAID_MIN, RAID_MAX));
  add(t("Gather a raid and your friends and guild-mates who are online can join for {0} minutes. Start it once two or more are in; at {1} it starts by itself.", GATHER_S / 60, RAID_MAX));
  add(t("Every right answer powers a move at the boss. The boss's health grows with every player, so it lasts about as long for two as for eight."));
  add(t("A question takes the place of your moves, and nothing stops while you answer: keep walking."));
  add(t("The boss marks where its attack will land in red first: step out of it. If it catches you, it hits you: there is no question to soften it."));
  add(t("Below half its health the boss gets angry: faster, with one more move of its own. Its moves are its own: no creature can ever learn them."));
  add(t("The questions are the words you learned this week. With fewer than {0} this week, your newest other words fill in.", RAID_WORDS_MIN));
  add(t("Now and then the fog rolls in: four patches appear round your creature with meanings on them. Stand on the right meaning of your word before the fog lands, or it hits you."));
  add(t("At half its health the fog shields the boss: nothing hurts it. Follow the gold arrow to the word stones round it and answer a word at each. When all four are lit, the shield breaks and the boss is stunned for {0} seconds, taking extra damage.", STUN_S));
  if (feature("raid_variants")) { // each boss's own trick at half health, and its mood (the owner's raid decisions, 2026-12-13)
    for (const k of ["lanterns", "bottle", "copies", "halves"]) add(t(TRICK_TEXT[k].help));
    add(t("Each raid the boss comes in a mood, shown beside its name: Enraged, Frostbound, Swarming, Echoing, Shrouded or Restless. Now and then it is calm. Every raid boss also comes in its own colours, a different version each time."));
  }
  add(t("If someone's connection drops, the boss loses their share of its health; back within 30 seconds, they rejoin."));
  if (feature("raid_daily")) add(t("A new boss comes each day. Beat any of them to earn the week's raid reward, once a week. Every raid gives battle XP for your right answers, as any battle does."));
  else add(t("Beat the boss to earn the week's raid reward, once a week. Every raid gives battle XP for your right answers, as any battle does."));
  const box = details(() => ({ title: t("How raids work"), more: ul, buttons: [{ word: "OK", primary: true, run: () => box.close() }] }));
  return box;
}
