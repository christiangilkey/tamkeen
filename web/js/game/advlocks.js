// Places in an Adventure area that only a mini boss's key opens (prototype "adv_minibosses"; the owner, 2026-12-23: "Maybe
// there could be like a mini boss or mini bosses that drop certain items that allow you to then enter into secret
// locations"). The mini bosses and their keys are the foes builder's (advminiboss.js: `miniboss: { id, area, drops: keyId }`,
// adventure-contracts.md "Foes and bosses" 1); the places are here. No screen code: advworld-draw.js draws them.
//
// The rules for every lock:
//   - the place stands near the way in, so it is seen, shut, before the thing that opens it is found;
//   - the two belong together at a glance, without a word: the lock has a gap the shape of the key, and beside the gap the
//     key's twin (a door with a blue lamp on the post at one side, and a bare post at the other);
//   - holding the key is enough: walk up and it opens (the fight was the price; what is inside asks its own cards);
//   - the key isn't used up, and lasts the run, so a lock may stand in a later area than its mini boss.
//
// The engine (advbattle.js) calls rowsFor as the secrets are placed; a lock is a secret of its own kind (LOCK_KINDS, by
// advsecrets.js's contract).

/** keyId -> its place: `kind` (LOCK_KINDS), `area` (where the lock stands), `boss` (the mini boss that carries the key). The
 * other seven places are designed, not built: adventure-big-world.md in the notes. */
export const LOCKS = {
  blue_lantern: { kind: "lamp_door", area: "grotto", boss: "bluecap" },
};
/** Whether the run holds a key: its mini boss has been beaten in this run (that count is saved with a run already).
 * ONE PLACE TO CHANGE WHEN THE BRANCHES MEET: this is advminiboss.js hasKey(run, keyId), not in this branch yet. */
export const holdsKey = (run, keyId) => { const l = LOCKS[keyId]; return !!(l && run && run.beaten && run.beaten[l.boss] > 0); };
/** The secrets' rows an area adds for its locks. */
export const rowsFor = (area) => Object.entries(LOCKS).filter(([, l]) => l.area === area).map(([key, l]) => ({ kind: l.kind, key }));

export const LOCK_LINES = {
  lamp_door: { near: "A stone door between two posts. A blue lamp burns on one. The other has lost its lamp.", open: "Both lamps burn blue again, and the stone door swings open." },
};
export const LOCK_KINDS = {
  /** A stone door, a post either side: a blue lamp burns on the left one, the right one is bare. Inside, a
   * word shrine: three uncommon items, one to take, for its usual three cards. */
  lamp_door: {
    place({ a, s, api }) {
      const wide = (p) => p.y > 76 && [[-24, 0], [24, 0], [-24, 16], [0, 18], [24, 16], [0, 34]].every(([dx, dy]) => api.canStand(p.x + dx, p.y + dy));
      for (let k = 0; k < 60; k++) {
        const p = api.spotAt({ min: 130, max: k < 40 ? 300 : 460, quiet: true, apart: k < 30 ? 90 : 60 });
        if (!p || !wide(p)) continue;
        const t = api.addThing({ kind: "lamp_door", key: s.key, x: Math.round(p.x), y: Math.round(p.y) });
        api.addThing({ kind: "shrine", x: t.x, y: t.y + 20, open: false, hidden: true, in: t.id, secret: false });
        return t;
      }
      return null;
    },
    near: ({ a, t }) => !holdsKey(a.run, t.key),
    touch({ a, t, api }) {
      const m = api.me;
      return holdsKey(a.run, t.key) && !!m && Math.hypot(m.x - t.x, m.y - (api.hitUp || 0) - (t.y + 8)) < 34;
    },
    open({ a, t }) { t.openAt = a.inst.time; },
  },
};
