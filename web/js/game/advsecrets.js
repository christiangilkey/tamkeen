// Adventure mode's secrets and hazards (prototype "adventure"; game/ADVENTURE-PLAN.md 7.1 and 6.6). Owned by the areas
// team; the engine (advbattle.js) calls these by an area's `secrets` and `hazards` rows (advareas.js). The contract:
// adventure-engine-hooks.md in the main chat's notes. In short:
//
//   SECRET_KINDS[kind] = {
//     place(ctx)   -> the secret's thing (made with api.addThing) or null; place its guards with api.guards()
//     near(ctx)    optional: true to tell the player once, when close and still closed (the screen's hint line)
//     touch(ctx)   optional: true when the player has found it by walking (else it opens when its guards are beaten)
//     open(ctx)    optional: what happens as it opens (what it hides shows by itself: things with `in: t.id`)
//     tick(ctx, h) optional: every step
//   }
//   ctx: { a, s (the area's row for it), t (its thing), api }
// (An area's hazard, the tide, vents, lightning...: advhazards.js, which the engine runs by the area's id.)
//   api: spotAt({near, min, max, type, quiet}) addThing(t) hideThing(t) showThing(t) guards(t, kind, n) props(id)
//        setProp(p, patch) heal(frac) hurtMe(frac, {from}) hurtFoe(f, frac) drop("letters", n, at) drop("item", id, at)
//        terrainAt(x, y) canStand(x, y) nearMe(r) me rand() time fog tile event(e)
// A thing with `art: {file, w, h, frames, fps}` is drawn by the engine; anything else: advsecrets-draw.js (DRAW[kind]).
// No screen code here, and nothing imported from advbattle.js.

export const SECRET_KINDS = {
  /** A bramble tunnel hiding a satchel: its Thornhogs beaten, the brambles wither and the satchel is there to open. */
  tunnel: {
    place(ctx) {
      const at = ctx.api.spotAt({ min: 320, quiet: true, apart: 200 });
      if (!at) return null;
      const t = ctx.api.addThing({ kind: "tunnel", x: at.x, y: at.y, r: 0 });
      ctx.api.addThing({ kind: "satchel", x: at.x, y: at.y + 1, open: false, hidden: true, in: t.id, secret: false });
      ctx.api.guards(t, ctx.s.guard, ctx.s.guards);
      return t;
    },
    near: () => true,
  },
  /** A moss ring kept by a Puffcap: once it is beaten the ring heals the player's creature standing in it. */
  fairy: {
    place(ctx) {
      const at = ctx.api.spotAt({ min: 320, quiet: true, apart: 200 });
      if (!at) return null;
      const t = ctx.api.addThing({ kind: "fairy", x: at.x, y: at.y, r: ctx.s.r, heal: ctx.s.heal || 0 });
      ctx.api.guards(t, ctx.s.guard, ctx.s.guards);
      return t;
    },
    near: () => true,
    tick(ctx, h) {
      const m = ctx.api.me;
      if (ctx.t.open && m && Math.hypot(m.x - ctx.t.x, m.y - ctx.api.hitUp - ctx.t.y) < ctx.t.r) ctx.api.heal(ctx.t.heal * h);
    },
  },
  /** The cave behind the great falls (battlemap's great_falls landmark; no guards): walking into the curtain finds it,
   * the water parts on the cave mouth (the prop's second picture) and a satchel waits there. */
  falls: {
    place(ctx) {
      const p = ctx.api.props("great_falls")[0];
      if (!p) return null;
      const T = ctx.api.tile;
      const t = ctx.api.addThing({ kind: "falls", x: (p.x + 3) * T, y: p.y * T - 6, at: [p.x, p.y] });
      ctx.api.addThing({ kind: "satchel", x: (p.x + 3) * T, y: p.y * T + 13, open: false, hidden: true, in: t.id, secret: false });
      return t;
    },
    near: () => true,
    touch(ctx) { const m = ctx.api.me; return !!m && Math.abs(m.x - ctx.t.x) <= ctx.api.tile && m.y < ctx.t.y + 6; },
    open(ctx) { const p = ctx.api.props("great_falls").find((q) => q.x === ctx.t.at[0] && q.y === ctx.t.at[1]); if (p) ctx.api.setProp(p, { alt: true }); },
  },
};
