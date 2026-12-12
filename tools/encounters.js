import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { act, decide, choose, settle, replay, runs } from "../src/engine.js";
import { newHero, encounter, encounters } from "../src/progression.js";
import { shield } from "../src/status.js";

function build(level) {
  const hero = newHero("Mara");
  if (level === 1) return hero;
  hero.level = level;
  const points = 3 * (level - 1),
    bonus = 4 * Math.floor(points / 12);
  Object.assign(hero.stats, {
    sorcery: bonus,
    might: bonus,
    vitality: points - 2 * bonus,
  });
  hero.wins = 2;
  hero.collection = ["time", "seal"];
  hero.relics = hero.collection.slice();
  hero.book = [
    "lance",
    "aegis",
    "lay_hands",
    level >= 10 ? "tempest" : "judgment",
  ];
  return hero;
}
export function sample(id, count, level = 1, swapsOnly = false, limit = 2000) {
  const hero = build(level);
  const casts = {},
    turns = [];
  let wins = 0,
    shielded = 0,
    playerActions = 0,
    blocked = 0,
    shieldCasts = 0,
    consecutive = 0,
    fullyBlocked = 0,
    hits = 0,
    worstSeed = 0,
    max = 0;
  for (let seed = 0; seed < count; seed++) {
    let s = encounter(hero, id, seed);
    const log = { initial: s, actions: [] };
    let previousShield = false;
    try {
      while (s.phase === "ready") {
        assert(s.turn <= limit, "Encounter turn limit");
        const actor = s.actor,
          action = !actor && swapsOnly ? choose(s) : decide(s);
        const next = settle(act(s, action).state).state;
        assert(
          next.board.length === 64 &&
            next.fighters.every((f) => f.hp >= 0 && f.hp <= f.max),
        );
        assert(next.phase === "over" || !runs(next.board).length);
        const before = shield(s.fighters[1]),
          after = shield(next.fighters[1]);
        if (actor) {
          if (action.spell)
            casts[action.spell] = (casts[action.spell] ?? 0) + 1;
          if (after > before) {
            shieldCasts++;
            if (previousShield) consecutive++;
          }
          previousShield = after > before;
        } else {
          playerActions++;
          if (before) shielded++;
          blocked += before - after;
          const loss = next.fighters[1].received - s.fighters[1].received;
          if (before > after || loss > 0) hits++;
          if (before > after && !loss) fullyBlocked++;
        }
        log.actions.push({ actor, ...action, after: JSON.stringify(next) });
        s = next;
      }
      assert.equal(s.phase, "over");
      if (id === "revenant")
        assert.equal(consecutive, 0, "Consecutive shields");
      if (seed % 100 === 0) assert.deepEqual(replay(log), s);
      if (!s.winner) wins++;
      turns.push(s.turn);
      if (s.turn > max) {
        max = s.turn;
        worstSeed = seed;
      }
    } catch (error) {
      writeFileSync(
        "reports/failure.json",
        JSON.stringify({
          seed,
          id,
          level,
          swapsOnly,
          log,
          s,
          error: error.message,
        }),
      );
      throw error;
    }
  }
  turns.sort((a, b) => a - b);
  const mean = (n) => +(n / count).toFixed(2),
    pct = (n, d) => +((100 * n) / (d || 1)).toFixed(1);
  return {
    id,
    level,
    swapsOnly,
    count,
    wins,
    winPct: pct(wins, count),
    meanTurns: mean(turns.reduce((a, b) => a + b, 0)),
    p95: turns[Math.ceil(count * 0.95) - 1],
    max,
    worstSeed,
    shieldUptimePct: pct(shielded, playerActions),
    blockedPerFight: mean(blocked),
    fullyBlockedPct: pct(fullyBlocked, hits),
    shieldCastsPerFight: mean(shieldCasts),
    consecutive,
    casts,
  };
}
export function simulateEncounters(count, limit) {
  assert(Number.isSafeInteger(count) && count > 0);
  mkdirSync("reports", { recursive: true });
  const results = [];
  for (const level of [1, 5, 10, 20])
    for (const id of encounters) {
      results.push(sample(id, count, level, false, limit));
      if (level === 1) results.push(sample(id, count, level, true, limit));
    }
  console.table(
    results.map(({ casts, ...row }) => ({
      ...row,
      ironSpikes: casts.iron_spikes ?? 0,
      bulwark: casts.bulwark ?? 0,
    })),
  );
  writeFileSync("reports/encounters.json", JSON.stringify(results, null, 2));
}
