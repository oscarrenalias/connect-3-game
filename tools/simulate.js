import { simulateEncounters } from "./encounters.js";
import { equip, roster } from "../src/abilities.js";
import { start, decide, act, settle, replay, runs } from "../src/engine.js";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("reports", { recursive: true });
const count = Number(process.argv[2] ?? 10000),
  limit = Number(process.argv[3] ?? 2000);
assert(Number.isSafeInteger(count) && count > 0);
const casts = Object.fromEntries(
  [...roster.mara.spells, ...roster.warden.spells].map((id) => [id, 0]),
);
const firstWins = [0, 0];
const begin = Date.now(),
  wins = [0, 0];
let turns = 0,
  max = 0;
for (let seed = 0; seed < count; seed++) {
  let s = equip(start(seed, roster.mara.hp, undefined, roster.warden.hp));
  s.actor = seed % 2;
  const log = { initial: s, actions: [] };
  try {
    while (s.phase === "ready") {
      assert(s.turn <= limit, "Turn limit");
      const action = decide(s),
        actor = s.actor;
      if (action.spell) casts[action.spell]++;
      const next = settle(act(s, action).state).state;
      assert(
        next.board.length === 64 &&
          next.fighters.every((f) => f.hp >= 0 && f.hp <= f.max),
      );
      assert(next.phase === "over" || !runs(next.board).length);
      log.actions.push({ actor, ...action, after: JSON.stringify(next) });
      s = next;
    }
    assert.equal(s.phase, "over");
    if (seed % 100 === 0) assert.deepEqual(replay(log), s);
    wins[s.winner]++;
    if (s.winner === log.initial.actor) firstWins[s.winner]++;
    turns += log.actions.length;
    max = Math.max(max, log.actions.length);
  } catch (error) {
    writeFileSync(
      "reports/failure.json",
      JSON.stringify({ seed, log, s, error: error.message }),
    );
    throw error;
  }
}
const result = {
  count,
  wins,
  firstWins,
  casts,
  meanCasts: Object.values(casts).reduce((a, b) => a + b) / count,
  meanTurns: turns / count,
  max,
  seconds: (Date.now() - begin) / 1000,
};
console.log(result);
writeFileSync("reports/simulation.json", JSON.stringify(result));
simulateEncounters(Math.ceil(count / 20), limit);
