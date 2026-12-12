// Adventure mode's foe behaviours (prototype "adventure"; game/ADVENTURE-PLAN.md 6.5-6.6). Owned by the foes team; the
// engine (advbattle.js) looks these up by name. The contract: adventure-engine-hooks.md in the main chat's notes. In
// short, a FOES row (advfoes.js) names what it uses:
//   role: "<name>"     ROLES[name].think(ctx, h) moves it while it chases (built in, no entry needed: chase, kite,
//                      plant, leap)
//   choose: "<name>"   CHOOSE[name](ctx) -> the move to use now (or null for the engine's own pick); without the
//                      field, CHOOSE[<the foe's id>] if there is one
//   beaten: "<name>"   BEATEN[name](ctx): what it leaves behind; without the field, BEATEN[<the foe's id>]
//   a move's after: "<name>"  AFTER[name].landed(ctx) as it lands (built in: hop, roll, fan, heal; puddle: n)
//   tick: "<name>"     TICK[name](ctx, h) every moment, chasing or not (sleep, auras); return true and it does nothing
//                      else this moment. Without the field, TICK[<the foe's id>] (a guardian: its guardian id)
//   hurt: "<name>"     HURT[name](ctx) as it is hit: ctx.dmg may be changed (0 blocks), ctx.from {x, y} is where the
//                      blow came from. Without the field, HURT[<the foe's id>] (a guardian: its guardian id)
//   ELITES[name]       multipliers for an elite ("Fog-crowned") foe: hp, atk, letters; look.tint; and its own tick and
//                      hurt, run after the foe's
// A move (FOE_MOVES) may have: zone kinds row {n, r, step, wave}, orb {r, speed, life}, safe {r}, circle at "sides"
// {r, off}; repeat {n, gap} (aimed again each time); track (a line follows the creature for 3/4 of its warning);
// push (px); then: "burn" or burn {s, dps}; selfHurt (a share of its own health).
// ctx: { a, f (the foe), info (its FOES row), me (the player's creature: read only), d (how far), z and mv (AFTER),
//        plain and sig (CHOOSE: its two moves), friendsNear(r) (CHOOSE), api }
// ctx.api: walkTo(pt, share) follow(pt, share) backOff(share) canAttack() attack(moveId) puddle(x, y, r, s)
//          ring(x, y, r, s, heal) bramble(x0, y0, x1, y1, s) moveTo(x, y, {slide}) dizzy(s) spawn(kind, at, {n, elite})
//          foes() own(kind) clear(kind) (its own "brambles", "rings", "puddles") shielded() blocked(x0, y0, x1, y1)
//          canStand(x, y) rand() time event(e) hide(on) teleport(x, y) cloud(x, y, r, s, {cdSlow}) fire(x, y, r, s, dps)
//          hurtMe(dmg, {element}) heal(n) mark(tag) (drawn: "sleeping", "shield", "banner"...) lastMove (the player's:
//          {id, power, element, at, time}) hazard (the area's, advhazards.js) hz (advhazards.js itself)
// The engine keeps the rules: every attack warns first, nothing lands through the shield, at most 8 foes awake.
// No screen code, and nothing imported from advbattle.js.

export const ROLES = {};

export const AFTER = {};

export const CHOOSE = {
  /** The Puffcap grows its ring where friends are near (or now and then), else puffs spores at you. */
  puffcap(ctx) { return ctx.friendsNear(90) || ctx.api.rand() < 0.3 ? ctx.sig : ctx.plain; },
  /** The Lily leaper flicks its tongue when you are close, and leaps when you are not. */
  lily_leaper(ctx) { return ctx.d < 70 ? ctx.plain : ctx.sig; },
};

export const BEATEN = {
  /** Its brambles wither, opening the path. */
  thornhog(ctx) { ctx.api.clear("brambles"); },
  /** Its moss ring stays, and now heals you. */
  puffcap(ctx) { for (const r of ctx.api.own("rings")) { r.mine = true; r.until = Infinity; } },
};

export const ELITES = {};

export const TICK = {};

export const HURT = {};
