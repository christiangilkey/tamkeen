"""Two copies of the creature game made into one, so that progress is never lost when they meet.

The same rules as web/js/game/merge.js (read its notes first); tests/fixtures/game-merge.json is run through both.
Until v0.68.0 the copy saved last replaced the other, so a copy that was behind (a phone not synced for days, a web
app whose browser had wiped its storage and started a new egg) wiped out the garden and the gym leaders beaten as
soon as it earned anything. Now each save counts up its device's number in `clock`: a copy that has seen everything
the other has replaces it; two copies played apart are combined (what only grows kept at its best; XP, coins and
gems added up per device from `tally`, so nothing is counted twice).
"""

from __future__ import annotations

import copy
import json
import re
from typing import Any

COUNTERS = ("xp", "coins", "gems", "spoolsSpent")  # (spoolsSpent: spools spent at the spool shelf, chests.js)
UNCLAIMED = "_"


def _num(v: Any) -> float:
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) and v == v and abs(v) != float("inf") else 0


def _obj(v: Any) -> dict[str, Any] | None:
    return v if isinstance(v, dict) else None


def _clean(n: float) -> int | float:
    """Numbers as JSON has them on the page: 3.0 is 3."""
    return int(n) if float(n).is_integer() else n


_GIFT_ID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")


def clean_gifts(v: Any) -> dict[str, Any]:
    """The game's record of the creator's gifts it has had (web/js/game/gifts.js): gift id -> the glow it added."""
    out: dict[str, Any] = {}
    for gift, glow in list((_obj(v) or {}).items())[:2000]:
        if isinstance(gift, str) and _GIFT_ID.match(gift):
            out[gift] = _clean(_num(glow))
    return out


def is_game(s: Any) -> bool:
    return isinstance(s, dict) and (isinstance(s.get("roster"), list) or isinstance(s.get("creature"), dict))


def order(a: Any, b: Any) -> str:
    """How clock `a` stands to clock `b`: "same", "after", "before" or "apart"."""
    a, b = _obj(a) or {}, _obj(b) or {}
    ahead = behind = False
    for k in set(a) | set(b):
        x, y = _num(a.get(k)), _num(b.get(k))
        if x > y:
            ahead = True
        elif x < y:
            behind = True
    return "apart" if ahead and behind else "after" if ahead else "before" if behind else "same"


def _total(t: Any) -> float:
    return sum(_num(e[0]) - _num(e[1]) for e in (_obj(t) or {}).values() if isinstance(e, list) and len(e) == 2)


def settle(state: dict[str, Any]) -> dict[str, Any]:
    """Make the tally account for every counter's value; what nobody has claimed goes under UNCLAIMED."""
    tally = state["tally"] = _obj(state.get("tally")) or {}
    for k in COUNTERS:
        t = tally[k] = _obj(tally.get(k)) or {}
        for d in [d for d, e in t.items() if not (isinstance(e, list) and len(e) == 2)]:
            del t[d]
        diff = _num(state.get(k)) - _total(t)
        if abs(diff) < 1e-9:
            continue
        e = t[UNCLAIMED] = t[UNCLAIMED] if isinstance(t.get(UNCLAIMED), list) else [0, 0]
        if diff > 0:
            e[0] = _clean(_num(e[0]) + diff)
        else:
            e[1] = _clean(_num(e[1]) - diff)
    return state


def resolve(mine: Any, theirs: Any) -> tuple[str, Any]:
    """("mine" | "theirs" | "merged", the state to keep). Neither input is changed."""
    if not is_game(theirs):
        return "mine", mine
    if not is_game(mine):
        return "theirs", theirs

    def played(s: dict[str, Any]) -> bool:
        # (a game that has had a gift from the creator counts as played: see merge.js)
        return _num(s.get("xp")) > 0 or bool(clean_gifts(s.get("gifts")))

    # An egg nobody has played (a fresh install) never replaces a game with progress, and never joins it.
    if played(theirs) != played(mine):
        return ("theirs", theirs) if played(theirs) else ("mine", mine)
    o = order(theirs.get("clock"), mine.get("clock"))

    # (A copy saved before the clocks has a history nobody knows: no other copy can be shown to have seen it all,
    # so it is combined, never replaced. A web app whose storage was wiped starts a new egg with a clock of its own.)
    def known(s: dict[str, Any]) -> bool:
        return bool(_obj(s.get("clock")))

    if o == "after" and known(mine):
        return _newer(theirs, mine, "theirs")
    if o == "before" and known(theirs):
        return _newer(mine, theirs, "mine")
    if o == "same" and _num(theirs.get("updated_at")) == _num(mine.get("updated_at")):
        return "mine", mine
    return "merged", combine(mine, theirs)


def _newer(kept: dict[str, Any], other: dict[str, Any], which: str) -> tuple[str, Any]:
    """The copy that has seen everything replaces the other, with what a version from before v1.0.0 leaves out put back
    from the other copy (web/js/game/merge.js newer, read its note)."""
    extra = _missing(kept, other)
    if not extra:
        return which, kept
    state = {**copy.deepcopy(kept), **copy.deepcopy(extra)}
    clock = _obj(state.get("clock")) or {}
    state["clock"] = {**clock, UNCLAIMED: _clean(_num(clock.get(UNCLAIMED)) + 1)}
    state["updated_at"] = max(_num(kept.get("updated_at")), _num(other.get("updated_at")))
    return "merged", state


def _missing(kept: dict[str, Any], other: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    had = {_seed(c): c for c in _roster(other)}
    changed = False
    roster = []
    for c in _roster(kept):
        o = had.get(_seed(c)) if _seed(c) is not None else None
        add: dict[str, Any] = {}
        if o is not None:
            if _num(o.get("cw")) > 0 and not _num(c.get("cw")) > 0:
                add["cw"] = o["cw"]
            if isinstance(o.get("halo"), str) and not isinstance(c.get("halo"), str):
                add["halo"] = o["halo"]
        changed = changed or bool(add)
        roster.append({**c, **add} if add else c)
    if changed and isinstance(kept.get("roster"), list):
        out["roster"] = roster
    if _obj(other.get("cardBack")) is not None and _obj(kept.get("cardBack")) is None:
        out["cardBack"] = other["cardBack"]
    theirs = _obj(other.get("adventure"))
    if theirs is not None:
        book = dict(_obj(kept.get("adventure")) or {})
        more = False
        for k in ("items", "relics", "chains"):
            mine_k = _obj(book.get(k)) or {}
            lost = {i: n for i, n in (_obj(theirs.get(k)) or {}).items() if _num(n) > 0 and not _num(mine_k.get(i)) > 0}
            if lost:
                book[k] = {**mine_k, **lost}
                more = True
        if more:
            out["adventure"] = book
    return out


def _roster(s: dict[str, Any]) -> list[dict[str, Any]]:
    r = s.get("roster") if isinstance(s.get("roster"), list) else [s["creature"]] if isinstance(s.get("creature"), dict) else []
    return [c for c in r if isinstance(c, dict)]


def _seed(c: Any) -> Any:
    v = c.get("seed") if isinstance(c, dict) else None
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) else None


def _union(a: Any, b: Any) -> list[Any]:
    out = list(a) if isinstance(a, list) else []
    seen = {json.dumps(x, sort_keys=True) for x in out}
    for x in b if isinstance(b, list) else []:
        key = json.dumps(x, sort_keys=True)
        if key not in seen:
            seen.add(key)
            out.append(x)
    return out


def _each(a: Any, b: Any, better) -> dict[str, Any]:
    out = dict(_obj(a) or {})
    for k, v in (_obj(b) or {}).items():
        out[k] = better(out[k], v) if k in out else v
    return out


def _max_numbers(a: Any, b: Any) -> dict[str, Any]:
    def better(x: Any, y: Any) -> Any:
        both = all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in (x, y))
        return max(x, y) if both else x
    return _each(a, b, better)


def _join_rounds(x: Any, y: Any) -> Any:
    """Fishing's round (today's turns in the pond) from two copies: the later day's; the same day's are joined, so
    a word answered right on either has had its turn, and one missed on either still waits (as merge.js joinRounds)."""
    if x is None or y is None:
        return x if x is not None else y
    dx = x.get("day") if isinstance(x.get("day"), str) else ""
    dy = y.get("day") if isinstance(y.get("day"), str) else ""
    if dx != dy:
        return y if dy > dx else x
    miss: dict[str, dict[str, Any]] = {}
    for m in (x.get("miss") if isinstance(x.get("miss"), list) else []) + (y.get("miss") if isinstance(y.get("miss"), list) else []):
        if not isinstance(m, dict) or not isinstance(m.get("u"), str):
            continue
        had = miss.get(m["u"]) or {}
        miss[m["u"]] = {"u": m["u"], "c": _clean(max(_num(had.get("c")), _num(m.get("c")))),
                        "at": _clean(max(_num(had.get("at")), _num(m.get("at"))))}
    done = [u for u in _union(x.get("done"), y.get("done")) if isinstance(u, str) and u not in miss]
    return {"day": dx, "n": _clean(max(_num(x.get("n")), _num(y.get("n")))), "done": done, "miss": list(miss.values())}


def _join_quests(x: Any, y: Any) -> Any:
    """The Muffles' quests (quests.js): of each arc, the copy further along (more steps collected; the same, the later
    day), and a quest on the go only if it is that arc's next step (said yes on both: the one said yes to first), as
    merge.js joinQuests."""
    x, y = _obj(x), _obj(y)
    if x is None or y is None:
        return x if x is not None else y

    def further(p: Any, q: Any) -> Any:
        if not isinstance(p, list):
            return q
        if not isinstance(q, list):
            return p
        p0, q0 = _num(p[0]) if p else 0, _num(q[0]) if q else 0
        p1, q1 = _num(p[1]) if len(p) > 1 else 0, _num(q[1]) if len(q) > 1 else 0
        return q if q0 > p0 or (q0 == p0 and q1 > p1) else p

    done = _each(_obj(x.get("done")), _obj(y.get("done")), further)
    on_x, on_y = _obj(x.get("on")) or {}, _obj(y.get("on")) or {}
    on: dict[str, Any] = {}
    for k in list(on_x) + [k for k in on_y if k not in on_x]:
        d = done.get(k)
        nxt = _num(d[0]) if isinstance(d, list) and d else 0
        picks = [o for o in (_obj(on_x.get(k)), _obj(on_y.get(k))) if o is not None and _num(o.get("s")) == nxt]
        if picks:
            on[k] = min(picks, key=lambda o: _num(o.get("at")))
    return {"done": done, "on": on}


def _join_home(x: Any, y: Any) -> Any:
    """The home's layout (home.js: where the creature has put the decorations): the one changed later, whole (as
    merge.js joinHome)."""
    x, y = _obj(x), _obj(y)
    if x is None or y is None:
        return x if x is not None else y
    return y if _num(y.get("at")) > _num(x.get("at")) else x


def _join_farm(x: Any, y: Any) -> Any:
    """The farm (farm.js, prototype "farm": its field, plants, seeds and barn): the one changed later, whole; but a plant
    both copies have (the same crop, planted the same day) keeps the higher maturity (`m`, and `days` with it), since
    growth comes from studying on any device and isn't stamped (as merge.js joinFarm)."""
    x, y = _obj(x), _obj(y)
    if x is None or y is None:
        return x if x is not None else y
    # Which farm: the one further along (fence, upgrade levels, the Cropdex: none ever go down); between equals, the one
    # changed later. The later one alone let a fresh farm that had merely been opened replace a grown one (2026-11-30).
    win, other = (y, x) if _farther_farm(y, x) else (x, y)
    out: dict[str, Any] = {**win, "fence": _clean(max(_num(x.get("fence")), _num(y.get("fence"))))}
    if _obj(x.get("up")) is not None or _obj(y.get("up")) is not None:
        out["up"] = _max_numbers(x.get("up"), y.get("up"))
    if _obj(x.get("dex")) is not None or _obj(y.get("dex")) is not None:
        out["dex"] = _max_numbers(x.get("dex"), y.get("dex"))
    plots, theirs = _obj(win.get("plots")), _obj(other.get("plots"))
    if plots is None or theirs is None:
        return out
    grown: dict[str, Any] = {}
    for k, p in plots.items():
        q = _obj(theirs.get(k))
        same = _obj(p) is not None and q is not None and q.get("crop") == p.get("crop") and _num(q.get("planted")) == _num(p.get("planted"))
        if same and _num(q.get("m")) > _num(p.get("m")):
            days = q.get("days") if _num(q.get("days")) > _num(p.get("days")) else p.get("days")
            grown[k] = {**p, "m": q.get("m"), "days": days}
        else:
            grown[k] = p
    return {**out, "plots": grown}


def _farther_farm(a: dict[str, Any], b: dict[str, Any]) -> bool:
    """Is farm `a` further along than farm `b`? The field's size, then the buildings (upgrade levels), then the
    Cropdex; only between equals, the one changed later. What is stored (seeds, barn, honey) never counts (as merge.js
    fartherFarm)."""
    def total(o: Any) -> float:
        return sum(_num(v) for v in (_obj(o) or {}).values())
    for p, q in ((_num(a.get("fence")), _num(b.get("fence"))), (total(a.get("up")), total(b.get("up"))),
                 (total(a.get("dex")), total(b.get("dex"))), (_num(a.get("at")), _num(b.get("at")))):
        if p != q:
            return p > q
    return False


def _join_day_count(x: Any, y: Any) -> Any:
    """Today's count of something (idle.gemBuys: gems bought with glow today) from two copies: the later day's; the
    same day's, the higher (as merge.js joinDayCount)."""
    x, y = _obj(x), _obj(y)
    if x is None or y is None:
        return x if x is not None else y
    dx = x.get("day") if isinstance(x.get("day"), str) else ""
    dy = y.get("day") if isinstance(y.get("day"), str) else ""
    if dx != dy:
        return y if dy > dx else x
    return {"day": dx, "n": _clean(max(_num(x.get("n")), _num(y.get("n"))))}


def combine(mine: dict[str, Any], theirs: dict[str, Any]) -> dict[str, Any]:
    mine, theirs = settle(copy.deepcopy(mine)), settle(copy.deepcopy(theirs))
    theirs_first = _num(theirs.get("xp")) > _num(mine.get("xp")) or (
        _num(theirs.get("xp")) == _num(mine.get("xp")) and _num(theirs.get("updated_at")) > _num(mine.get("updated_at")))
    a, b = (theirs, mine) if theirs_first else (mine, theirs)
    out = a

    out["clock"] = _each(a.get("clock"), b.get("clock"), lambda x, y: max(_num(x), _num(y)))
    out["clock"][UNCLAIMED] = _clean(_num(out["clock"].get(UNCLAIMED)) + 1)
    tally: dict[str, Any] = {}
    for k in COUNTERS:
        tally[k] = _each(a["tally"][k], b["tally"][k],
                         lambda x, y: [_clean(max(_num(x[0]), _num(y[0]))), _clean(max(_num(x[1]), _num(y[1])))])
        out[k] = _clean(max(0, _total(tally[k])))
    out["tally"] = tally

    ga, gb = _obj(a.get("idle")), _obj(b.get("idle"))
    released = _union(ga and ga.get("released"), gb and gb.get("released"))
    gone = {s for s in (_seed(r) for r in released) if s is not None}
    garden_of_b = False  # whose garden (and so whose glow) the combined game keeps
    if gb is not None and ga is None:
        out["idle"] = gb
        garden_of_b = True
    elif ga is not None and gb is not None:
        ra = len(ga["released"]) if isinstance(ga.get("released"), list) else 0
        rb = len(gb["released"]) if isinstance(gb.get("released"), list) else 0
        if rb > ra:
            out["idle"] = gb
            garden_of_b = True
        elif ra == rb:
            pa = ga["plots"] if isinstance(ga.get("plots"), list) else []
            pb = gb["plots"] if isinstance(gb.get("plots"), list) else []
            plots = []
            for i in range(max(len(pa), len(pb))):
                x = _obj(pa[i]) if i < len(pa) else None
                y = _obj(pb[i]) if i < len(pb) else None
                p = y if x is None else x if y is None else y if _num(y.get("tier")) > _num(x.get("tier")) else x
                plots.append({**p, "open": bool((x and x.get("open")) or (y and y.get("open")))})
            ga["plots"] = plots
            for k in ("stardust", "badgesPaid", "raidsPaid", "leaguePaid"):
                if k in ga or k in gb:
                    ga[k] = max(_num(ga.get(k)), _num(gb.get(k)))
            for k in ("goalDay", "cardsDay"):
                if isinstance(gb.get(k), str) and not (isinstance(ga.get(k), str) and ga[k] >= gb[k]):
                    ga[k] = gb[k]
            if "bloom" in ga or "bloom" in gb:
                ga["bloom"] = bool(ga.get("bloom") or gb.get("bloom"))
        out["idle"]["released"] = released
        keyed = _union(ga.get("keyed"), gb.get("keyed"))  # (the farm: building kinds opened with a key, kept from both)
        if keyed:
            out["idle"]["keyed"] = keyed
        buys = _join_day_count(ga.get("gemBuys"), gb.get("gemBuys"))
        if buys is not None:
            out["idle"]["gemBuys"] = buys

    # Gifts from the creator: every one either copy has had; glow isn't tallied, so the glow of a gift that the
    # copy whose garden was kept had not had yet is added here (web/js/game/merge.js says why).
    gifts_a, gifts_b = clean_gifts(a.get("gifts")), clean_gifts(b.get("gifts"))
    if gifts_a or gifts_b:
        kept, other = (gifts_b, gifts_a) if garden_of_b else (gifts_a, gifts_b)
        glow = sum(_num(n) for gift, n in other.items() if gift not in kept)
        if glow and _obj(out.get("idle")) is not None:
            out["idle"]["glow"] = _clean(max(0, _num(out["idle"].get("glow")) + glow))
        out["gifts"] = {**other, **kept}

    roster: list[dict[str, Any]] = []
    at: dict[Any, int] = {}
    for c in _roster(a) + _roster(b):
        seed = _seed(c)
        if seed is None or seed in gone:
            continue
        if seed not in at:
            at[seed] = len(roster)
            roster.append(c)
        else:
            # (its last meal, web/js/game/idle.js hunger: the later of the two, whichever copy is kept)
            fed = max(_num(c.get("fedAt")), _num(roster[at[seed]].get("fedAt")))
            # (an egg's lowest talent roll, web/js/game/talents.js: the higher of the two)
            tf = max(_num(c.get("tf")), _num(roster[at[seed]].get("tf")))
            # (web/js/game/halo.js: beaten the Word Collector on either copy, the earlier time; and its letters)
            was_ = roster[at[seed]]
            wins = [w for w in (_num(c.get("cw")), _num(was_.get("cw"))) if w > 0]
            worn = next((x["halo"] for x in (c, was_) if isinstance(x.get("halo"), str)), None)
            if _num(c.get("growth")) > _num(roster[at[seed]].get("growth")):
                roster[at[seed]] = c
            if fed > 0:
                roster[at[seed]] = {**roster[at[seed]], "fedAt": _clean(fed)}
            if tf > 0:
                roster[at[seed]] = {**roster[at[seed]], "tf": _clean(tf)}
            if wins:
                roster[at[seed]] = {**roster[at[seed]], "cw": _clean(min(wins))}
            if worn is not None and not isinstance(roster[at[seed]].get("halo"), str):
                roster[at[seed]] = {**roster[at[seed]], "halo": worn}
    if roster:
        ra_ = _roster(a)
        i = int(_num(a.get("active")))
        was = _seed(ra_[i] if 0 <= i < len(ra_) else ra_[0] if ra_ else None)
        out["roster"] = roster
        out["active"] = next((j for j, c in enumerate(roster) if c.get("seed") == was), 0)
        out.pop("creature", None)

    gym_a, gym_b = _obj(a.get("gyms")) or {}, _obj(b.get("gyms")) or {}
    out["gyms"] = {**gym_a, "beaten": _clean(max(_num(gym_a.get("beaten")), _num(gym_b.get("beaten")))),
                   "wins": _max_numbers(gym_a.get("wins"), gym_b.get("wins"))}

    # The battle party (battle.js partySeeds): the one chosen later.
    party_a, party_b = _obj(a.get("party")), _obj(b.get("party"))
    if party_b is not None and (party_a is None or _num(party_b.get("at")) > _num(party_a.get("at"))):
        out["party"] = party_b

    # The Auto aim / Manual aim switch (rules.js aimStyle): the one chosen later.
    aim_a, aim_b = _obj(a.get("aim")), _obj(b.get("aim"))
    if aim_b is not None and (aim_a is None or _num(aim_b.get("at")) > _num(aim_a.get("at"))):
        out["aim"] = aim_b

    # "Hear answers in a sentence" (web/js/game/answersay.js `say`): the one chosen later.
    say_a, say_b = _obj(a.get("say")), _obj(b.get("say"))
    if say_b is not None and (say_a is None or _num(say_b.get("at")) > _num(say_a.get("at"))):
        out["say"] = say_b

    # The back of the battle cards (web/js/game/cardbacks.js `cardBack`): the one chosen later.
    back_a, back_b = _obj(a.get("cardBack")), _obj(b.get("cardBack"))
    if back_b is not None and (back_a is None or _num(back_b.get("at")) > _num(back_a.get("at"))):
        out["cardBack"] = back_b

    # Adventure's saved run (adventure.js cleanRun; an ended run leaves {v: 1, over: true, at}): the newer one is kept.
    def run_of(v: Any) -> dict[str, Any] | None:
        return v if isinstance(v, dict) and v.get("v") == 1 else None
    run_a, run_b = run_of(a.get("advRun")), run_of(b.get("advRun"))
    if run_a is not None or run_b is not None:
        out["advRun"] = run_b if run_a is None else run_a if run_b is None else run_b if _num(run_b.get("at")) > _num(run_a.get("at")) else run_a

    # The Item book (web/js/game/advbook.js): what either copy has found, the higher count of each.
    book_a, book_b = _obj(a.get("adventure")), _obj(b.get("adventure"))
    if book_a is not None and book_b is not None:
        book = dict(book_a)
        for k in ("items", "relics", "chains"):
            if _obj(book_a.get(k)) is not None or _obj(book_b.get(k)) is not None:
                book[k] = _max_numbers(book_a.get(k), book_b.get(k))
        for k in ("runs", "wins", "best", "at"):
            if k in book_a or k in book_b:
                book[k] = _clean(max(_num(book_a.get(k)), _num(book_b.get(k))))
        if _obj(book_a.get("seen")) is not None or _obj(book_b.get("seen")) is not None:
            book["seen"] = {**(_obj(book_b.get("seen")) or {}), **(_obj(book_a.get("seen")) or {})}
        out["adventure"] = book
    elif book_b is not None:
        out["adventure"] = book_b

    for k in ("owned", "attacks", "badges", "tags", "glyphSeen", "scenes", "advFlags"):  # (scenes: intro.js, each plays once; advFlags: advlore.js)
        out[k] = _union(a.get(k), b.get(k))
    out["stats"] = _max_numbers(a.get("stats"), b.get("stats"))
    for k in ("best_streak", "known", "glyphReached"):
        out[k] = _clean(max(_num(a.get(k)), _num(b.get(k))))
    lb, la = b.get("last_complete"), a.get("last_complete")
    if isinstance(lb, str) and (not isinstance(la, str) or lb > la or (lb == la and _num(b.get("streak")) > _num(a.get("streak")))):
        out["last_complete"] = lb
        out["streak"] = _clean(_num(b.get("streak")))
    # The flashcard streak as the game keeps it (one streak, web/js/game/rules.js cleanFlame): the days streak
    # freezes covered on either copy, and the higher of the days and of the best.
    flame_a, flame_b = _obj(a.get("flame")), _obj(b.get("flame"))
    if flame_a is not None or flame_b is not None:
        fa_, fb_ = flame_a or {}, flame_b or {}
        frozen: set[int] = set()
        for f in (fa_, fb_):
            if isinstance(f.get("frozen"), list):
                frozen.update(d for d in f["frozen"] if isinstance(d, int) and not isinstance(d, bool) and d > 0)
        out["flame"] = {"days": _clean(max(_num(fa_.get("days")), _num(fb_.get("days")))),
                        "best": _clean(max(_num(fa_.get("best")), _num(fb_.get("best")))),
                        "frozen": sorted(frozen)[-120:]}

    def answered(e: Any) -> float:
        if not isinstance(e, list):
            return -1
        return (_num(e[2]) if len(e) > 2 else 0) + (_num(e[3]) if len(e) > 3 else 0)

    def fought(r: Any) -> float:
        return _num(r.get("wins")) + _num(r.get("losses")) if isinstance(r, dict) else -1

    out["review"] = _each(a.get("review"), b.get("review"), lambda x, y: y if answered(y) > answered(x) else x)
    out["rivals"] = _each(a.get("rivals"), b.get("rivals"), lambda x, y: y if fought(y) > fought(x) else x)
    out["reading"] = _each(a.get("reading"), b.get("reading"), lambda x, y: x)
    fa, fb = _obj(a.get("finished")) or {}, _obj(b.get("finished")) or {}
    out["finished"] = {**fa, **{k: _union(fa.get(k), fb.get(k)) for k in set(fa) | set(fb)}}
    fish_a, fish_b = _obj(a.get("fishing")), _obj(b.get("fishing"))
    if fish_a is not None and fish_b is not None:
        rnd = _join_rounds(_obj(fish_a.get("round")), _obj(fish_b.get("round")))
        if rnd is not None:
            fish_a["round"] = rnd
        # Rods are an upgrade path: every rod either copy owns is kept, and the better of the two rods in use.
        if isinstance(fish_a.get("rods"), list) or isinstance(fish_b.get("rods"), list):
            def whole(v: Any) -> list[int]:
                return [r for r in (v if isinstance(v, list) else []) if isinstance(r, int) and not isinstance(r, bool) and r >= 0]
            fish_a["rods"] = sorted(set(whole(fish_a.get("rods"))) | set(whole(fish_b.get("rods"))))
            rod = max(_num(fish_a.get("rod")), _num(fish_b.get("rod")))
            fish_a["rod"] = int(rod) if rod == int(rod) else rod
    home = _join_home(a.get("home"), b.get("home"))
    if home is not None:
        out["home"] = home
    quests = _join_quests(a.get("quests"), b.get("quests"))
    if quests is not None:
        out["quests"] = quests
    farm = _join_farm(a.get("farm"), b.get("farm"))
    if farm is not None:
        out["farm"] = farm
    # Daily stamps and Keepsake chests (web/js/game/stamps.js, chests.js; prototype "daily_stamps"), as merge.js: the days
    # stamped on either copy, the later last stamp (the latest time seen is each device's own, never joined); chests opened
    # on either, one opened on both keeping the earlier opening.
    st_a, st_b = _obj(a.get("stamps")), _obj(b.get("stamps"))
    if st_a is not None or st_b is not None:
        def days(st: dict[str, Any] | None) -> list[int]:
            v = st.get("days") if st is not None else None
            return [d for d in (v if isinstance(v, list) else []) if isinstance(d, int) and not isinstance(d, bool) and d > 0]
        out["stamps"] = {"days": sorted(set(days(st_a)) | set(days(st_b)))[-400:],
                         "at": _clean(max(_num((st_a or {}).get("at")), _num((st_b or {}).get("at"))))}
    ch_a, ch_b = _obj(a.get("chests")), _obj(b.get("chests"))
    if ch_a is not None or ch_b is not None:
        opened = dict(_obj((ch_a or {}).get("opened")) or {})
        for k, e in (_obj((ch_b or {}).get("opened")) or {}).items():
            if _obj(e) is not None and (_obj(opened.get(k)) is None or _num(e.get("t")) < _num(opened[k].get("t"))):
                opened[k] = e
        out["chests"] = {**(ch_a or {}), "opened": opened}
    # The memory calls record after its one-time reset (rules.js normalize, callsReset), as merge.js: a copy from before
    # the reset never brings its old misses back; of two copies after it, the one with more checks in it.
    ra, rb = _num(a.get("callsReset")) == 1, _num(b.get("callsReset")) == 1
    if ra or rb:
        def calls(s: dict[str, Any]) -> str:
            return s.get("calls") if isinstance(s.get("calls"), str) else ""
        if ra and rb:
            out["calls"] = calls(b) if len(calls(b)) > len(calls(a)) else calls(a)
        else:
            out["calls"] = calls(a if ra else b)
        out["callsReset"] = 1
    out["updated_at"] = max(_num(a.get("updated_at")), _num(b.get("updated_at")))
    return out
