import { test, expect } from "vitest";
import { spells } from "../src/abilities.js";
import { spellArt, byId } from "../src/spell-art.js";
import { defeatCause } from "../src/defeat.js";
import { newRun, enter, proceed, checkpoint } from "../src/run.js";
test("every playable and legacy spell has an effect and timing", () => {
  for (const [id, d] of Object.entries(spells)) {
    const entry = spellArt({ ...d, id });
    expect(byId[entry[0]]).toBeDefined();
    expect(entry[3]).toBeGreaterThan(0);
  }
});
test("only boss entry raises low HP and retries preserve high HP", () => {
  for (const hp of [1, 30, 39]) {
    const r = newRun(90);
    r.hp = hp;
    r.path = Array.from({ length: 16 }, (_, i) => i + "-0");
    enter(r, "16-0");
    expect(r.battle.fighters[0].hp).toBe(Math.max(30, hp));
    checkpoint(r, { phase: "over", winner: 1 }, "Poison");
    proceed(r);
    expect(r.battle.fighters[0].hp).toBe(Math.max(30, hp));
    expect(r.defeat).toBeUndefined();
  }
});
test("the last lethal effect wins over a prior match or a non-damaging expiration", () => {
  const before = { actor: 1, pending: { spell: "judgment" } },
    reward = { type: "reward", embers: [2] };
  expect(defeatCause(before, [])).toBe("Judgment");
  expect(defeatCause(before, [reward])).toBe("Judgment · Ember Skull");
  expect(defeatCause({ actor: 0 }, [reward])).toContain("Iron Spikes");
  expect(
    defeatCause({ actor: 0 }, [
      reward,
      { type: "tick", damage: 1, id: "burn" },
      { type: "expired", damage: 0, id: "thorns" },
    ]),
  ).toBe("Burn");
});
