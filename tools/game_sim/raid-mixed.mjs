// Two or three apps in one raid, not all the same version: does the host's idea of an attack ever differ from what a
// guest's own screen showed? (The raid_fair switch changes how long a raid boss warns; the host decides, raidfair.js.)
//
//   node tools/game_sim/raid-mixed.mjs [--old C:/path/to/an/older/app] [--seconds 90]
//
// --old: an older app's files (`git archive v0.99.6 web/js | tar -x -C folder`, with a package.json {"type":"module"}
// beside web): its REAL code then plays with this one, both ways round. Without it, this app plays with itself, the
// switch on at one end and off at the other.
//
// Every strike on a guest is held against that guest's own screen: was this attack drawn there, how long before it
// struck, and did what was drawn cover the creature? The guests stand still, so everything aimed at them lands. The
// network is slow and uneven (0.05 to 0.2 s each way), as real ones are.
import { pathToFileURL } from "node:url";

const TILE = 16, U = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333"];
/** One app's files: this one's (null), or an older one's from its folder. */
export async function appAt(root = null) {
  const from = (f) => import(root ? pathToFileURL(`${root}/web/js/game/${f}`).href : `../../web/js/game/${f}`);
  const [raidlive, cb, lb, genome] = await Promise.all(["raidlive.js", "crowdbattle.js", "livebattle.js", "genome.js"].map(from));
  return { raidNet: raidlive.raidNet, inside: cb.inside, current: lb.current, newGenome: genome.newGenome, rng: genome.rng };
}
const field = () => { const cols = 44, rows = 30; return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"), props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 14 * TILE, y: 15 * TILE }, foe: { x: 26 * TILE, y: 15 * TILE } } }; };

/** A raid of these `apps` ([{ app, fair }], the first hosts), `seconds` long. `quit`: seconds in, the host goes silent, so the next
 * one takes over. Returns the strikes on everyone who wasn't hosting: { move, seen: s it had been drawn, still: s it
 * had stood still on that screen, covered: what was drawn covered the creature }, and the warnings by attack. */
export async function mixed(apps, { boss = "ifrit", seconds = 60, seed = 5, quit = null } = {}) {
  const ids = U.slice(0, apps.length), clock = { t: 100 }, wire = [], ears = {}, dead = new Set(), rand = apps[0].app.rng(seed), lag = apps[0].app.rng(seed + 1);
  const raid = { raid: U[0], boss, seed, opener: U[0], members: ids.map((id, i) => ({ id, username: `p${i}` })) };
  const last = {}; // (messages from one sender arrive in the order they were sent)
  const tp = (me) => ({ send: (m) => { if (dead.has(me)) return; for (const to of ids) if (to !== me) { const k = me + to; last[k] = Math.max(last[k] || 0, clock.t + 0.05 + lag() * 0.15); wire.push({ at: last[k], to, m: JSON.parse(JSON.stringify(m)) }); } }, onMessage: (f) => { ears[me] = f; }, joined: () => true, close: () => {} });
  const nets = apps.map(({ app, fair }, i) => app.raidNet({ raid, me: ids[i], team: [1, 2, 3].map((n) => ({ ...app.newGenome(i * 10 + n, "ember"), growth: 0.9, loadout: ["tackle"] })), transport: tp(ids[i]), now: () => clock.t, makeMap: field, rand, focus: true, variants: true, fair: !!fair }));
  const deliver = () => { for (let i = 0; i < wire.length;) { if (wire[i].at <= clock.t) { const { to, m } = wire.splice(i, 1)[0]; if (!dead.has(to)) ears[to](m); } else i++; } };
  let met = false; const all = Promise.all(nets.map((n) => n.connect())).then(() => { met = true; });
  for (let i = 0; i < 400 && !met; i++) { clock.t += 0.1; deliver(); await new Promise((r) => setTimeout(r, i < 20 ? 0 : 20)); }
  if (!met) throw new Error("the raid never started"); await all;
  const faces = nets.map((n) => n.start({ ask: () => null }));
  const shown = nets.map(() => new Map()), strikes = [], warns = {}, counted = new Set(), had = new WeakMap(), dt = 1 / 30;
  for (let s = 0; s < seconds; s += dt) {
    clock.t += dt; deliver();
    if (quit != null && s >= quit && !dead.has(ids[0])) dead.add(ids[0]);
    const h = nets.findIndex((n, i) => !dead.has(ids[i]) && !n.guest), host = h >= 0 ? nets[h].battle : null;
    if (host) for (const p of host.players) for (const f of p.inst.mine) if (!f.fainted) f.hp = f.max; // (nobody falls: more to measure)
    if (host) host.boss.hp = host.boss.max;
    nets.forEach((n, i) => {
      if (dead.has(ids[i])) return;
      n.engine.step(faces[i], dt);
      for (const z of n.battle.zones) { // (what this screen draws; a second part waits unseen until its time comes)
        if (!(z.t >= 0)) continue;
        const was = shown[i].get(z.id), size = [z.x, z.y, z.r, z.r0, z.r1, z.gap, z.w, z.len, z.half].map((v) => Math.round(v || 0)).join();
        shown[i].set(z.id, { z: { ...z }, from: was ? was.from : clock.t, since: was && was.size === size ? was.since : clock.t, size });
      }
    });
    if (!host) continue;
    for (const z of host.zones) {
      const key = `${h}/${z.id}`;
      if (z.t >= z.warn && !counted.has(key)) { counted.add(key); (warns[z.move] = warns[z.move] || new Set()).add(Number(z.warn.toFixed(2))); }
    }
    for (const hit of new Set(host.zones.map((z) => z.hit))) { // (the shapes of one attack share one list: a creature is caught by one of them)
      if (!had.has(hit)) had.set(hit, new Set());
      for (const id of hit) {
        if (had.get(hit).has(id)) continue; had.get(hit).add(id);
        const g = ids.indexOf(id); if (g === h || g < 0 || dead.has(id)) continue;
        const f = apps[h].app.current(host.byId.get(id).inst, "me"), mine = host.zones.filter((x) => x.hit === hit && x.t >= x.warn && (x.kind === "ring" || x.kind === "sweep" || x.t <= x.warn + 0.09 + (x.stay || 0))); // (only what strikes at this moment)
        const z = mine.find((x) => [0, -4, 4].some((ox) => [0, -4, 4].some((oy) => apps[h].app.inside(x, { x: f.x + ox, y: f.y + oy }, host)))) || mine[0], q = shown[g].get(z.id);
        const near = (s1) => [0, -3, 3].some((ox) => [0, -3, 3].some((oy) => apps[g].app.inside({ ...q.z, t: s1 }, { x: f.x + ox, y: f.y + oy }, nets[g].battle))); // (3 px: a creature moves a step between two pictures)
        strikes.push({ move: z.move, by: h, to: g, seen: q ? clock.t - q.from : 0, still: q ? clock.t - q.since : 0, covered: !!q && [z.t, z.t - 0.04, z.t + 0.04].some(near) });
      }
    }
  }
  nets.forEach((n) => n.stop());
  return { strikes, warns, hosts: nets.map((n) => !n.guest) };
}

/** The strikes in a line. */
export const told = (list) => {
  const unseen = list.filter((s) => !s.seen), off = list.filter((s) => s.seen && !s.covered), low = list.reduce((a, s) => (s.seen < a.seen ? s : a), { seen: 99 }), quick = list.reduce((a, s) => (s.still < a.still ? s : a), { still: 99 });
  return { strikes: list.length, neverShown: unseen.length, outsideWhatWasDrawn: off.length, shortest: list.length ? `${low.seen.toFixed(2)} s (${low.move})` : "-", shortestStandingStill: list.length ? `${quick.still.toFixed(2)} s (${quick.move})` : "-", off: [...new Set(off.map((s) => s.move))].join() };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const now = await appAt(), old = arg("--old") ? await appAt(arg("--old")) : null, seconds = Number(arg("--seconds")) || 90;
  const N = { app: now, fair: true }, O = old ? { app: old } : { app: now, fair: false }, name = old ? "older app" : "switch off";
  for (const [title, apps, quit] of [[`${name} hosts, new app joins`, [O, N], null], [`new app hosts, ${name} joins`, [N, O], null], ["both new", [N, N], null], [`both ${name}`, [O, O], null],
    [`new app hosts and drops out, ${name} takes over, new app follows`, [N, O, N], 30], [`${name} hosts and drops out, new app takes over, ${name} follows`, [O, N, O], 30]]) {
    const all = [];
    for (const boss of ["forgetting", "marid", "ifrit", "silat", "nasnas"]) all.push(...(await mixed(apps, { boss, seconds, quit })).strikes);
    console.log(title, JSON.stringify(told(all)));
  }
}
