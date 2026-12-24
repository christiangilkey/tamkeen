// Adventure's chain effects (prototype "adv_combos"). The owner, 2026-12-23: "shooting one move and then shooting another
// move can have like chain effects. Like one could drench them in oil and the other one set it on fire ... So that way
// there's a bunch of variety and things players can explore and try differently."
//
// Three rules a player can find out by playing, not a table to learn:
//   1. Your element's attack leaves its COAT on a foe (fire, wet, roots, charge, dust, oil), for COAT_S. A foe wears one
//      at a time. By itself a coat does nothing: it waits.
//   2. A plain attack (Tackle, Charge ...) SPLASHES the coat onto the foes close by, and some of it lies on the ground.
//   3. Two different coats that meet set each other off, whichever came first, on a foe or on the ground.
// Every creature has an attack of its element and a plain one, so each can do rule 2 alone. The second coat comes from
// the place (water wets, coals and lava burn, a broken barrel is full of lamp oil), another creature of the team, an
// item, or whoever else fights beside the player: they all call coatFoe / coatGround, below.
//
// What a chain effect does is wear foes down sooner, hold them or make them miss. It never pays letters or items, and
// with free attacks (adv_finishers) it can't beat a foe: hurtFoe stops at the worn line. It never harms the player's
// creature. Guardians are held half as long, as with every other hold.
//
// No screen code, and no import of advbattle.js (which hands these its own `kit`: hurt(f, dmg, events), slab of ground).

export const COAT_S = 6;       // s a coat lasts on a foe
export const PATCH_S = 5;      // s it lies on the ground
export const REST_S = 1.2;     // s after a foe's coat was set off before it can wear another (so nothing repeats by itself)
const MOST_PATCHES = 14;

/** The coats: the element whose attacks leave each, and its colours (Resurrect 64) for the drawing. */
export const COATS = {
  fire: { element: "ember", name: "Fire", colour: "#fb6b1d", hi: "#f9c22b" },
  wet: { element: "tide", name: "Water", colour: "#4d9be6", hi: "#8fd3ff" },
  roots: { element: "grove", name: "Roots", colour: "#239063", hi: "#91db69" },
  charge: { element: "spark", name: "Sparks", colour: "#f9c22b", hi: "#fbff86" },
  dust: { element: "stone", name: "Dust", colour: "#ab947a", hi: "#e4d2aa" },
  oil: { element: "dusk", name: "Oil", colour: "#45293f", hi: "#a884f3" },
};
export const COAT_IDS = Object.keys(COATS);
const OF_ELEMENT = Object.fromEntries(COAT_IDS.map((id) => [COATS[id].element, id]));
/** The coat an element's attack leaves; null for a plain one. */
export const coatOf = (element) => OF_ELEMENT[element] || null;

/** The chain effects. `of`: the two coats (rule 3), or "any" with a plain attack (rule 2). `r` px it reaches, `dmg` in
 * ordinary attacks of the creature out. `built: false`: named and designed, not made yet: nothing sets it off, and the
 * page doesn't count it. `line` is what the player reads once it is found. */
export const CHAINS = {
  splash: { name: "Splash", of: "any", r: 70, line: "A plain attack throws what is on a foe over the others close by.", built: true },
  blaze: { name: "Blaze", of: ["oil", "fire"], r: 60, dmg: 0.9, burnS: 3, burn: 0.25, line: "Oil and fire: a burst of flame, and it goes on burning.", built: true },
  shock: { name: "Shock", of: ["wet", "charge"], r: 120, dmg: 0.45, stunS: 1.2, line: "Water and sparks: stunned, and it jumps to every wet foe close by.", built: true },
  steam: { name: "Steam", of: ["wet", "fire"], r: 48, s: 3, line: "Water and fire: a cloud. Foes in it miss their next attack.", built: true },
  mud: { name: "Mud", of: ["dust", "wet"], line: "Dust and water: a pool that slows whoever walks in it.", built: false },
  glass: { name: "Glass", of: ["dust", "fire"], line: "Dust and fire: brittle. The next hit is half as hard again.", built: false },
  overgrow: { name: "Overgrowth", of: ["roots", "wet"], line: "Roots and water: roots hold every foe close by.", built: false },
  brushfire: { name: "Brush fire", of: ["roots", "fire"], line: "Roots and fire: it runs on to the two nearest foes.", built: false },
  flash: { name: "Flash", of: ["oil", "charge"], line: "Oil and sparks: foes close by are dazzled.", built: false },
  tar: { name: "Tar", of: ["oil", "dust"], line: "Oil and dust: a sticky patch that burns longest of all.", built: false },
};
export const CHAIN_IDS = Object.keys(CHAINS);
/** The ones a player can find today. */
export const inPlay = () => CHAIN_IDS.filter((id) => CHAINS[id].built);
/** The chain two coats make, in either order; null when they make none (or it isn't built). */
export function chainOf(x, y) {
  if (!x || !y || x === y) return null;
  return CHAIN_IDS.find((id) => CHAINS[id].built && Array.isArray(CHAINS[id].of) && CHAINS[id].of.includes(x) && CHAINS[id].of.includes(y)) || null;
}

const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
/** What `a` keeps for this: patches on the ground, clouds of steam, and what has been found this area. */
export const newCombos = (hurt) => ({ patches: [], mists: [], found: {}, hurt, depth: 0 });
/** A foe that can wear a coat now: standing, in sight, not worn down (nothing more happens to it), not just set off. */
const open = (a, f) => !!f && !f.leave && !f.hidden && !f.worn && a.inst.time >= (f.coatRest || 0);
export const coatNow = (a, f) => (f && f.coat && a.inst.time < f.coat.until ? f.coat.id : null);
/** An ordinary attack of the creature out, against this foe, in health (advfoes.js ROLE_HIT's sum: a plain line move). */
export function blow(a, f, k) {
  const m = a.inst.mine[a.inst.me];
  return Math.max(1, (39 * 0.36 * k * (m ? m.atk : 20)) / Math.max(1, f.def));
}

/** Leave coat `id` on foe `f` (rule 1): another coat already there meets it (rule 3). Anything may call this: a move, an
 * item, the ground, a Muffle. Does nothing with the switch off. Returns the chain it set off, or null. */
export function coatFoe(a, f, id, events) {
  if (!a.combos || !COATS[id] || !open(a, f)) return null;
  const was = coatNow(a, f), chain = chainOf(was, id);
  if (chain) { setOff(a, f, chain, events); return chain; }
  f.coat = { id, until: a.inst.time + COAT_S };
  return null;
}
/** Leave a patch of coat `id` on the ground at {x, y}, `r` px across its half, for `s` seconds. A patch of another coat it
 * touches meets it. */
export function coatGround(a, { x, y, r = 26, id, s = PATCH_S } = {}, events = []) {
  if (!a.combos || !COATS[id]) return null;
  const now = a.inst.time, P = a.combos.patches;
  const met = P.find((p) => p.id !== id && now < p.until && Math.hypot(p.x - x, p.y - y) < p.r + r && chainOf(p.id, id));
  if (met) {
    const chain = chainOf(met.id, id);
    met.until = 0;
    setOffAt(a, met, chain, events);
    return chain;
  }
  P.push({ n: ++a.seq, id, x, y, r, at: now, until: now + s });
  if (P.length > MOST_PATCHES) P.shift();
  return null;
}
/** Every foe that may be touched within `r` of a point, nearest first. */
const near = (a, p, r, not = null) => a.foes.filter((o) => o !== not && open(a, o) && dist(o, p) <= r).sort((q, w) => dist(q, p) - dist(w, p));

/** A chain set off on a foe: what it does there, and round it. */
function setOff(a, f, chain, events) {
  f.coat = null;
  f.coatRest = a.inst.time + REST_S;
  setOffAt(a, f, chain, events, f);
}
function setOffAt(a, p, chain, events, on = null) {
  const C = CHAINS[chain], S = a.combos, now = a.inst.time;
  const first = !S.found[chain];
  S.found[chain] = (S.found[chain] || 0) + 1;
  events.push({ kind: "chain", chain, x: p.x, y: p.y, r: C.r || 40, first, ...(S.depth ? { more: true } : {}), ...(on ? { foe: on.id } : {}) });
  if (S.depth > 6) return; // (a long line of foes setting each other off ends somewhere)
  S.depth++;
  try {
    if (chain === "blaze") {
      for (const o of [...(on ? [on] : []), ...near(a, p, C.r, on)]) {
        const oily = o !== on && coatNow(a, o) === "oil";
        o.burn = { until: now + C.burnS, dps: blow(a, o, C.burn) };
        S.hurt(o, blow(a, o, o === on ? C.dmg : C.dmg * 0.6), events);
        if (oily) setOff(a, o, "blaze", events); // (its own oil goes up too)
      }
      for (const q of S.patches) if (q.id === "oil" && now < q.until && Math.hypot(q.x - p.x, q.y - p.y) < C.r + q.r) { q.until = 0; setOffAt(a, q, "blaze", events); }
    } else if (chain === "shock") {
      for (const o of [...(on ? [on] : []), ...near(a, p, C.r, on).filter((x) => coatNow(a, x) === "wet" || inWater(a, x))]) {
        o.coat = null; o.coatRest = now + REST_S;
        o.dizzy = Math.max(o.dizzy || 0, C.stunS * (o.guardian ? 0.5 : 1));
        if (o !== on) events.push({ kind: "chain-arc", x0: p.x, y0: p.y, x: o.x, y: o.y });
        S.hurt(o, blow(a, o, C.dmg), events);
      }
    } else if (chain === "steam") {
      S.mists.push({ n: ++a.seq, x: p.x, y: p.y, r: C.r, at: now, until: now + C.s, met: [] });
      if (S.mists.length > 5) S.mists.shift();
    }
  } finally { S.depth--; }
}

/** One of the player's attacks has hit `f` (`element` "plain" for a plain one): rule 1, or rule 2. */
export function onHit(a, f, element, events) {
  if (!a.combos || !open(a, f)) return;
  const own = coatOf(element);
  if (own) { coatFoe(a, f, own, events); return; }
  const id = coatNow(a, f);
  if (!id) return;
  const C = CHAINS.splash;
  f.coat = null; f.coatRest = a.inst.time + REST_S;
  setOffAt(a, f, "splash", events);
  events[events.length - 1].coat = id;
  for (const o of near(a, f, C.r, f)) coatFoe(a, o, id, events);
  coatGround(a, { x: f.x, y: f.y, id }, events);
}
/** A prop broken in the fight: a barrel is full of lamp oil. */
export function onBreak(a, e, events) { if (a.combos && /barrel/.test(String(e.prop || ""))) coatGround(a, { x: e.x, y: e.y - 4, r: 30, id: "oil", s: PATCH_S * 2 }, events); }

const terrain = (a, f) => (!f.fly && a.ground.terrainAt ? a.ground.terrainAt(a.map, f.x, f.y) : null);
/** Whether the foe stands in water. */
export const inWater = (a, f) => { const t = terrain(a, f); return !!t && t.status === "wet"; };
const inFire = (a, f) => { const t = terrain(a, f); return !!t && t.burn > 0; };
/** Each step: patches and clouds wear off, foes walking in are coated; a few times a second, the ground itself. */
export function tick(a, h, events) {
  const S = a.combos;
  if (!S) return;
  const now = a.inst.time;
  S.patches = S.patches.filter((p) => now < p.until);
  S.mists = S.mists.filter((m) => now < m.until);
  S.beat = (S.beat || 0) + h;
  if (S.beat < 0.2) return;
  S.beat = 0;
  for (const f of a.foes) {
    if (f.coat && now >= f.coat.until) f.coat = null;
    if (f.leave || f.hidden || f.worn) continue;
    for (const m of S.mists) if (!f.guardian && !m.met.includes(f.id) && dist(f, m) < m.r) { m.met.push(f.id); f.dazed = true; events.push({ kind: "dazzled", foe: f.id, x: f.x, y: f.y, steam: true }); }
    if (f.fly || !open(a, f)) continue; // (just set off; or over the ground: neither water nor a patch touches it)
    const p = S.patches.find((q) => now < q.until && Math.hypot(f.x - q.x, (f.y - q.y) / 0.7) < q.r);
    const id = p ? p.id : inFire(a, f) || a.patches.some((q) => Math.hypot(f.x - q.x, f.y - q.y) < q.r) ? "fire" : inWater(a, f) ? "wet" : null;
    if (!id) continue;
    if (coatNow(a, f) === id) f.coat.until = now + COAT_S;
    else if (!coatNow(a, f) || chainOf(coatNow(a, f), id)) coatFoe(a, f, id, events); // (the ground never wipes a coat the player left for later)
  }
}
/** What the screen draws: the patches and the steam. */
export function comboView(a) {
  const S = a.combos, now = a.inst.time;
  const fade = (o) => Math.min(1, (o.until - now) / 0.5, (now - o.at) / 0.12);
  return { patches: S.patches.map((p) => ({ n: p.n, id: p.id, x: p.x, y: p.y, r: p.r, k: Math.max(0, fade(p)) })), mists: S.mists.map((m) => ({ n: m.n, x: m.x, y: m.y, r: m.r, k: Math.max(0, fade(m)) })) };
}

// ---------- the page of the ones found (in the Item book's save, advbook.js `chains`) ----------
/** {id: times} with anything unknown dropped. */
export function cleanChains(v) {
  const out = {};
  if (v && typeof v === "object" && !Array.isArray(v)) for (const id of CHAIN_IDS) { const n = Math.max(0, Math.min(1e6, Math.floor(Number(v[id]) || 0))); if (n) out[id] = n; }
  return out;
}
