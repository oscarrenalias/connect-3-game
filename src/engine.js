import { clearHazards, enemyAction } from "./living.js";
import { heroes } from "./classes.js";
import {
  hasDebuff,
  shield,
  curse,
  validStatuses,
  grant,
  count,
  hurt,
  tick,
  onMatch,
  statuses,
} from "./status.js";
import {
  catalog,
  known,
  potency,
  roster,
  spells,
  blocked,
  targets,
  applyEffects,
  power,
} from "./abilities.js";
import {
  relics,
  validStats,
  unique,
  trigger,
  has,
  heal,
  mana,
  strike,
} from "./relics.js";
export const tiles = "RBGYSPCE",
  resources = "RBGYPC";
const cells = Array.from({ length: 64 }, (_, i) => i);
const pairs = cells.flatMap((i) => [
  ...(i % 8 < 7 ? [[i, i + 1]] : []),
  ...(i < 56 ? [[i, i + 8]] : []),
]);
export function draw(s) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
export const ENEMY_HP = 20;
const emberRate = 0.1;
const family = (t) => (t === "E" ? "S" : t);
// Split the skull interval without consuming another draw or changing resource odds.
function pick(s) {
  const roll = draw(s) * 7;
  return s.version >= 2 && roll >= 4 && roll < 4 + emberRate
    ? "E"
    : tiles[Math.floor(roll)];
}
// Iterating a Set also visits newly added cells. An overlapping blast pays once.
function blast(board, groups) {
  const removed = new Set(groups.flat()),
    embers = [];
  let damage = 0;
  for (const i of removed) {
    if (board[i] === "S") damage++;
    if (board[i] !== "E") continue;
    embers.push(i);
    damage += 6;
    const x = i % 8,
      y = Math.floor(i / 8);
    for (let row = Math.max(0, y - 1); row <= Math.min(7, y + 1); row++)
      for (let col = Math.max(0, x - 1); col <= Math.min(7, x + 1); col++)
        removed.add(row * 8 + col);
  }
  return { removed, embers, damage };
}
function requireValid(v) {
  if (!v) throw Error("Invalid duel data");
}
const integer = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max;
function checkBoard(b) {
  requireValid(
    Array.isArray(b) &&
      b.length === 64 &&
      b.every(
        (t) => typeof t === "string" && t.length === 1 && tiles.includes(t),
      ),
  );
}
export function runs(b) {
  const found = [];
  for (const step of [1, 8])
    for (let line = 0; line < 8; line++) {
      const start = step === 1 ? line * 8 : line;
      for (let x = 0, end; x < 8; x = end) {
        const index = start + x * step;
        end = x + 1;
        while (end < 8 && family(b[start + end * step]) === family(b[index]))
          end++;
        if (end - x >= 3)
          found.push(
            Array.from({ length: end - x }, (_, k) => index + k * step),
          );
      }
    }
  return found;
}
function swap(b, a, c) {
  const t = b[a];
  b[a] = b[c];
  b[c] = t;
}
function lengthAt(b, i, d) {
  let left = i,
    right = i;
  const lo = d === 1 ? i - (i % 8) : i % 8,
    hi = lo + 7 * d;
  while (left > lo && b[left - d] === b[i]) left -= d;
  while (right < hi && b[right + d] === b[i]) right += d;
  return (right - left) / d + 1;
}
// Assess only the two changed cells on a settled board. No refill draws.
export function moves(s) {
  const b = s.board.map(family),
    out = [];
  for (const [a, c] of pairs) {
    if (b[a] === b[c]) continue;
    swap(b, a, c);
    const ah = lengthAt(b, a, 1),
      av = lengthAt(b, a, 8),
      ch = lengthAt(b, c, 1),
      cv = lengthAt(b, c, 8);
    const longest = Math.max(ah, av, ch, cv);
    if (longest >= 3) {
      const total = (h, v) =>
        (h > 2 ? h : 0) + (v > 2 ? v : 0) - (h > 2 && v > 2 ? 1 : 0);
      const n = total(ah, av),
        m = total(ch, cv);
      let damage = (b[a] === "S" ? n : 0) + (b[c] === "S" ? m : 0);
      let yieldCount = n + m - damage;
      if (damage && s.board.includes("E")) {
        const visible = s.board.slice();
        swap(visible, a, c);
        const wave = blast(visible, runs(visible));
        damage = wave.damage;
        yieldCount = [...wave.removed].filter(
          (i) => family(visible[i]) !== "S",
        ).length;
      }
      const score =
        (damage >= s.fighters[1 - s.actor].hp ? 10000 : 0) +
        (longest >= 4 ? 100 : 0) +
        damage * 10 +
        yieldCount;
      out.push({ a, c, score, damage });
    }
    swap(b, a, c);
  }
  const enemy = s.fighters?.[1];
  if (enemy?.rite === 19 && enemy.marks?.length) {
    const available = out.filter(
      (m) => !enemy.marks.includes(m.a) && !enemy.marks.includes(m.c),
    );
    return available;
  }
  return out;
}
export function thaw(s) {
  const e = s.fighters[1];
  if (e.rite === 19 && e.marks.length && !moves(s).length) e.marks = [];
}
export function choose(s) {
  return moves(s).reduce(
    (best, m) => (!best || m.score > best.score ? m : best),
    null,
  );
}
function playable(s) {
  return !runs(s.board).length && moves(s).length > 0;
}
function generate(s) {
  for (let k = 0; k < 100; k++) {
    const b = (s.board = []);
    for (const i of cells) {
      let t;
      do {
        t = pick(s);
      } while (
        (i % 8 >= 2 &&
          family(b[i - 1]) === family(t) &&
          family(b[i - 2]) === family(t)) ||
        (i >= 16 &&
          family(b[i - 8]) === family(t) &&
          family(b[i - 16]) === family(t))
      );
      b.push(t);
    }
    if (playable(s)) return;
  }
  throw Error("Board generation limit");
}
export function shuffle(s, limit = 32) {
  if (playable(s)) return;
  for (let k = 0; k < limit; k++) {
    for (let i = 63; i > 0; i--)
      swap(s.board, i, Math.floor(draw(s) * (i + 1)));
    if (playable(s)) return;
  }
  generate(s);
}
export function start(seed = 1, hp, rows, enemyHP = hp ?? ENEMY_HP) {
  hp ??= 100;
  requireValid(integer(enemyHP, 100000) && enemyHP > 0);
  requireValid(integer(seed, 4294967295) && integer(hp, 100000) && hp > 0);
  const s = {
    version: 2,
    seed,
    rng: seed,
    algorithm: "lcg32",
    rules: { bonus: 0.5 },
    fighters: [hp, enemyHP].map((hp) => ({
      hp,
      max: hp,
      ...Object.fromEntries([...resources].map((t) => [t, 0])),
    })),
    actor: 0,
    turn: 1,
    phase: "ready",
    depth: 0,
    extra: false,
    winner: null,
  };
  if (rows !== undefined) {
    requireValid(
      Array.isArray(rows) &&
        rows.length === 8 &&
        rows.every((r) => typeof r === "string" && r.length === 8),
    );
    s.board = rows.join("").split("");
    checkBoard(s.board);
    if (!playable(s)) s.phase = "resolve";
  } else generate(s);
  return s;
}
export function restore(raw) {
  const s = typeof raw === "string" ? JSON.parse(raw) : structuredClone(raw);
  requireValid(
    [1, 2, 3, 4, 5].includes(s?.version) &&
      s.algorithm === "lcg32" &&
      integer(s.seed, 4294967295) &&
      integer(s.rng, 4294967295) &&
      s.rules?.bonus === 0.5,
  );
  checkBoard(s.board);
  requireValid(s.version >= 2 || !s.board.includes("E"));
  requireValid(
    integer(s.actor, 1) &&
      integer(s.turn) &&
      s.turn > 0 &&
      integer(s.depth, 128) &&
      typeof s.extra === "boolean" &&
      ["ready", "resolve", "over"].includes(s.phase),
  );
  requireValid(Array.isArray(s.fighters) && s.fighters.length === 2);
  for (const f of s.fighters)
    requireValid(
      integer(f.max, 100000) &&
        (f.guardWait === undefined ||
          (s.version === 5 &&
            f.id === "revenant" &&
            integer(f.guardWait, 2))) &&
        f.max > 0 &&
        integer(f.hp, f.max) &&
        [...resources].every((t) => integer(f[t])),
    );
  if (s.version === 5) {
    const [hero, foe] = s.fighters;
    requireValid(
      Object.hasOwn(heroes, hero.id) &&
        ["warden", "witch", "revenant", "demon", "frost"].includes(foe.id) &&
        integer(s.longest, 128) &&
        s.fighters.every(
          (f) =>
            integer(f.received) &&
            validStats(f.stats) &&
            integer(f.personal) &&
            unique(f.relics, Object.keys(relics), 2) &&
            f.procs &&
            Object.entries(f.procs).every(
              ([k, n]) => f.relics.includes(k) && integer(n),
            ),
        ) &&
        !foe.relics.length &&
        foe.loadout === undefined &&
        unique(
          hero.loadout,
          [...Object.keys(heroes[hero.id].unlocks), "ash"],
          5,
        ) &&
        hero.loadout.length === (has(hero, "ash") ? 5 : 4) &&
        hero.loadout.includes("ash") === has(hero, "ash"),
    );
  } else
    requireValid(
      s.fighters.every(
        (f) =>
          f.loadout === undefined &&
          f.stats === undefined &&
          f.relics === undefined &&
          f.received === undefined &&
          (s.version < 3 || ["mara", "warden", "sentinel"].includes(f.id)) &&
          Object.keys(f.statuses ?? {}).every((k) =>
            ["aegis", "grave_toll"].includes(k),
          ),
      ),
    );
  if (s.version >= 3) {
    requireValid(
      s.rules.catalog === catalog &&
        s.fighters.every(
          (f) =>
            typeof f.id === "string" &&
            Object.hasOwn(roster, f.id) &&
            (s.version === 3
              ? f.statuses === undefined &&
                integer(f.shield, 5) &&
                typeof f.cursed === "boolean"
              : f.shield === undefined &&
                f.cursed === undefined &&
                validStatuses(f.statuses)),
        ),
    );
    if (s.pending !== null) {
      const { spell, target } = s.pending ?? {};
      requireValid(
        s.phase === "resolve" &&
          s.depth === 0 &&
          !s.extra &&
          playable(s) &&
          known(s.fighters[s.actor]).includes(spell),
      );
      const fresh = structuredClone(s);
      fresh.phase = "ready";
      for (const [t, n] of Object.entries(spells[spell].cost))
        fresh.fighters[s.actor][t] += n;
      requireValid(
        !blocked(fresh, spell) && targets(s.board, spell).includes(target),
      );
    }
  } else
    requireValid(
      !s.pending &&
        s.fighters.every(
          (f) =>
            f.statuses === undefined &&
            f.shield === undefined &&
            f.cursed === undefined,
        ),
    );
  if (s.phase === "over")
    requireValid(
      s.winner === s.actor &&
        s.fighters[s.actor].hp > 0 &&
        s.fighters[1 - s.actor].hp === 0,
    );
  else requireValid(s.winner === null && s.fighters.every((f) => f.hp > 0));
  if (s.phase === "ready") requireValid(playable(s) && !s.extra);
  return s;
}
export function submit(s, a, c, actor = s.actor) {
  if (
    s.phase !== "ready" ||
    actor !== s.actor ||
    !integer(a, 63) ||
    !integer(c, 63) ||
    !moves(s).some((m) => m.a === Math.min(a, c) && m.c === Math.max(a, c))
  )
    return null;
  const board = s.board.slice();
  swap(board, a, c);
  return {
    state: { ...s, board, phase: "resolve", depth: 0 },
    events: [{ type: "swap", a, c }],
  };
}
function refill(s, removed, events) {
  const b = s.board;
  for (let x = 0; x < 8; x++) {
    let to = x + 56;
    for (let i = to; i >= 0; i -= 8)
      if (!removed.has(i)) {
        if (i !== to) {
          b[to] = b[i];
          events.push({ type: "fall", from: i, to, tile: b[to] });
        }
        to -= 8;
      }
    for (let from = x - 8; to >= 0; to -= 8, from -= 8) {
      b[to] = pick(s);
      events.push({ type: "spawn", from, to, tile: b[to] });
    }
  }
}
export function act(s, action) {
  const { actor = s.actor, spell, target } = action;
  if (!Object.hasOwn(action, "spell"))
    return submit(s, action.a, action.c, actor);
  if (
    actor !== s.actor ||
    blocked(s, spell) ||
    !targets(s.board, spell).includes(target)
  )
    return null;
  const state = structuredClone(s);
  state.pending = { spell, target };
  state.phase = "resolve";
  state.depth = 0;
  for (const [t, n] of Object.entries(spells[spell].cost))
    state.fighters[actor][t] -= n;
  return {
    state,
    events: [{ type: "cast", spell, target, actor, aim: spells[spell].target }],
  };
}
function finish(s, events, winner) {
  s.actor = s.winner = winner;
  s.phase = "over";
  s.extra = false;
  events.push({ type: "victory", winner });
  return { state: s, events };
}
export const eclipseDamage = (king) => (king.hp * 2 <= king.max ? 10 : 7);
export function step(prev) {
  requireValid(prev.phase === "resolve");
  const s = {
      ...prev,
      board: prev.board.slice(),
      fighters: prev.fighters.map((f) => ({ ...f })),
    },
    events = [];
  const caster = s.fighters[s.actor];
  let row = null;
  if (s.pending) {
    row = applyEffects(s, s.pending, events);
    // Report the actual gain before any end-of-action curse consumes it.
    const old = prev.fighters[s.actor];
    events.push({
      type: "effect",
      ...s.pending,
      actor: s.actor,
      healed: Math.max(0, caster.hp - old.hp),
      shield: shield(caster) - shield(old),
      cleansed: hasDebuff(old) && !hasDebuff(caster),
    });
    s.pending = null;
    if (!s.fighters[1 - s.actor].hp) return finish(s, events, s.actor);
    if (!row && !runs(s.board).length) s.depth = 1;
  }
  const groups = row ? [] : runs(s.board);
  if (s.version >= 3)
    for (const group of groups) onMatch(caster, s.board[group[0]]);
  if (row || groups.length) {
    if (++s.depth > 128) throw Error("Cascade limit");
    const { removed, embers, damage } = blast(s.board, row ? [row] : groups),
      bonus = new Set(groups.filter((g) => g.length >= 5).flat());
    clearHazards(s.fighters[1], removed);
    s.extra ||= groups.some((g) => g.length >= 4);
    const gain = {},
      actor = s.fighters[s.actor],
      target = s.fighters[1 - s.actor];
    for (const t of resources) {
      const count = [...removed].filter((i) => s.board[i] === t).length;
      if (!count) continue;
      gain[t] =
        count +
        Math.floor(
          [...bonus].filter((i) => s.board[i] === t).length * s.rules.bonus,
        );
      if (s.version === 5)
        gain[t] = mana(
          actor,
          t,
          gain[t],
          groups.filter((g) => s.board[g[0]] === t).length,
        );
      actor[t] += gain[t];
    }
    if (s.version === 5 && s.actor === 0 && groups.length)
      s.longest = Math.max(s.longest, s.depth);
    let reflected = 0;
    if (damage) {
      const lost = hurt(
        target,
        damage + (s.version === 5 ? strike(actor, groups, s.board, target) : 0),
        events,
      );
      if (actor.trait === "Vampiric")
        actor.hp = Math.min(actor.max, actor.hp + Math.min(2, lost));
      if (target.hp && count(target, "thorns"))
        reflected = hurt(actor, 2, events);
      gain.S = s.version >= 3 ? lost : damage;
    }
    events.push(
      { type: "match", groups, depth: s.depth },
      { type: "reward", gain, embers, ...(reflected && { reflected }) },
      {
        type: "clear",
        cells: [...removed],
        tiles: [...removed].map((i) => s.board[i]),
      },
    );
    if (!actor.hp) return finish(s, events, 1 - s.actor);
    if (!target.hp) {
      // Preserve the final faces for the frozen result board. No random draws after lethal damage.
      return finish(s, events, s.actor);
    }
    refill(s, removed, events);
    if (runs(s.board).length) return { state: s, events };
  }
  if (s.depth && s.version >= 3) {
    if (s.extra) heal(caster, "ember", 3);
    if (s.extra) heal(caster, "plume", has(caster, "ember") ? 4 : 2);
    if (s.actor === 1 && (caster.trait || caster.rite)) {
      enemyAction(s, events);
      if (!s.fighters[0].hp) return finish(s, events, 1);
    }
    if (caster.guardWait) caster.guardWait--;
    if (s.actor === 1 && !s.extra && caster.eclipse && --caster.eclipse === 0) {
      const target = s.fighters[0];
      const damage = eclipseDamage(caster);
      events.push({
        type: "eclipse",
        damage,
        lost: hurt(target, damage, events),
      });
      caster.eclipse = 3;
      if (!target.hp) return finish(s, events, 1);
    }
    tick(caster, "end", events);
    if (!caster.hp) return finish(s, events, 1 - s.actor);
  }
  thaw(s);
  if (!moves(s).length) {
    const before = s.board.slice();
    shuffle(s);
    events.push({ type: "shuffle", before, board: s.board.slice() });
  }
  if (!s.extra && s.depth) {
    s.actor = 1 - s.actor;
  }
  if (s.depth) {
    s.turn++;
    if (s.version >= 3) {
      const next = s.fighters[s.actor];
      if (
        s.version === 5 &&
        ++next.personal % 2 === 0 &&
        has(next, "dawn") &&
        shield(next) < 5
      ) {
        grant(next, "aegis", shield(next) + 1);
        trigger(next, "dawn");
      }
      tick(next, "start", events);
      if (!next.hp) return finish(s, events, 1 - s.actor);
    }
  }
  events.push({ type: "turn", actor: s.actor, extra: s.extra });
  s.extra = false;
  s.phase = "ready";
  return { state: s, events };
}
export function settle(s) {
  const events = [];
  while (s.phase === "resolve") {
    const r = step(s);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}
export function replay(log) {
  let s = settle(restore(log.initial)).state;
  requireValid(Array.isArray(log.actions));
  for (const [i, action] of log.actions.entries()) {
    const { actor, after } = action;
    if (!integer(actor, 1)) throw Error("Invalid actor at action " + i);
    const r = act(s, action);
    if (!r) throw Error("Invalid action " + i);
    s = settle(r.state).state;
    if (after !== JSON.stringify(s))
      throw Error("Replay mismatch at action " + i);
  }
  return s;
}

// Rank the visible first wave only. No state transition or draw is used for scoring.
export function decide(s) {
  if (s.phase !== "ready") return null;
  if (s.version < 3) return choose(s);
  const me = s.fighters[s.actor],
    foe = s.fighters[1 - s.actor],
    profile = roster[me.id];
  const swaps = moves(s);
  const threat = Math.max(...swaps.map((m) => m.damage), 0);
  let best = null,
    high = -Infinity;
  function consider(
    action,
    damage,
    value,
    extra = false,
    clean = false,
    protection = 0,
  ) {
    const retaliation =
      (curse(me) === 1 && !clean ? statuses.grave_toll.damage : 0) +
      (extra ? 0 : threat);
    const score =
      damage >= foe.hp + shield(foe)
        ? 10000 + damage
        : damage * 10 +
          value +
          (extra ? 100 : 0) -
          (retaliation >= me.hp + shield(me) + protection ? 1000 : 0) -
          (curse(me) === 1 && !clean ? 80 : 0);
    if (score > high) {
      best = action;
      high = score;
    }
  }
  for (const { a, c, damage } of swaps) {
    const b = s.board.slice();
    swap(b, a, c);
    const groups = runs(b),
      wave = blast(b, groups);
    const mana = [...wave.removed].reduce(
      (v, i) => v + ("RBGY".includes(b[i]) ? 2 : 1),
      0,
    );
    consider(
      { a, c },
      damage,
      mana,
      groups.some((g) => g.length >= 4),
      groups.some((g) => b[g[0]] === "Y"),
    );
  }
  for (const spell of known(me)) {
    if (blocked(s, spell)) continue;
    for (const target of targets(s.board, spell)) {
      let damage = 0,
        value = 0,
        protection = 0,
        clean = false;
      for (const e of spells[spell].effects) {
        if (e.hit) damage = power(e, foe) + potency(me);
        if (e.status) value = 55;
        if (e.thorns) value = 18;
        if (e.freeze) value = 20;
        if (e.drain)
          protection = Math.min(
            me.max - me.hp,
            Math.max(0, damage - shield(foe)),
          );
        if (e.shield) protection = e.shield - shield(me);
        if (e.heal) protection = Math.min(me.max - me.hp, e.heal);
        if (e.cleanse) clean = true;
        if (e.curse) value = 45;
        if (e.row) {
          const wave = blast(s.board, [
            cells.slice(target * 8, target * 8 + 8),
          ]);
          damage = wave.damage;
          value = wave.removed.size * 1.6;
        }
        if (e.raise) {
          const board = s.board.slice();
          board[target] = "S";
          const groups = runs(board);
          damage = blast(board, groups).damage;
          value = groups.some((g) => g.length >= 4) ? 100 : 0;
        }
        if (e.sacrifice) value -= e.sacrifice * 6;
        if (e.ignite) {
          const board = s.board.slice();
          board[target] = "E";
          value = Math.max(...moves({ ...s, board }).map((m) => m.damage)) * 7;
        }
      }
      consider(
        { spell, target },
        damage,
        value + protection * 10 * profile.guard,
        spells[spell].retain,
        clean,
        protection,
      );
    }
  }
  return best;
}

// Visible swaps only. Among non-damaging swaps, score favours extra turns.
export function hint(s) {
  if (s.actor || s.phase !== "ready") return null;
  return (
    moves(s).sort((a, b) => b.damage - a.damage || b.score - a.score)[0] ?? null
  );
}
