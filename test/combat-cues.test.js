import { cuePhase, spellTimeline } from "../src/spell-timing.js";
import { expect, test } from "vitest";
import { castCue, waveCues } from "../src/combat-cues.js";
import { equip } from "../src/abilities.js";
import { start, step } from "../src/engine.js";

function resolve(spell, poison = false, mana = 0) {
  const before = equip(start(0, 40));
  before.pending = { spell, target: 0 };
  before.phase = "resolve";
  if (poison) before.fighters[0].statuses.poison = 2;
  before.fighters[1].B = mana;
  return waveCues(before, step(before));
}
test("windups are separate from resolved strikes", () => {
  for (const spell of ["dispatch", "feint", "ambush", "flurry"]) {
    expect(castCue(spell)).toBe("blade-swish");
    expect(resolve(spell)).toEqual([]);
  }
  for (const spell of ["leech", "siphon", "drain", "hunger"])
    expect(resolve(spell)).toEqual(["dark-pull"]);
  expect(resolve("ruin")).toEqual(["collapse"]);
  expect(resolve("ash")).toEqual(["falling-fire"]);
  expect(resolve("crush")).toEqual([]);
});
test("utility layers require an actual change", () => {
  expect(resolve("radiance")).toEqual(["holy-strike"]);
  expect(resolve("radiance", true)).toEqual(["holy-strike", "cleanse"]);
  expect(resolve("requiem", true)).toEqual(["row-sweep", "cleanse"]);
  expect(resolve("ice")).toEqual([]);
  expect(resolve("sting")).toEqual(["poison-cast"]);
  expect(resolve("venom")).toEqual(["poison-cast"]);
  expect(resolve("blight")).toEqual(["wet-hit"]);
  for (const spell of ["judgment", "squall", "blizzard"])
    expect(resolve(spell)).toEqual(["row-sweep"]);
  expect(resolve("flux")).toEqual(["mana-shimmer"]);
  expect(resolve("freeze")).toEqual([]);
  expect(resolve("cripple", false, 2)).toEqual(["mana-shimmer"]);
});

test("Spell audio follows the visible frame and compensates fixed sample lead-ins", () => {
  const hits = [];
  const tick = spellTimeline(["blade-swish", "shield-block"], (id) =>
    hits.push(id),
  );
  const entry = ["slash", "", "", 620];
  tick(entry, 0.08, 1);
  expect(hits).toEqual(["blade-swish"]);
  tick(entry, 0.46, 1);
  tick(entry, 1, 1);
  expect(hits).toEqual(["blade-swish", "shield-block"]);
  for (const speed of [0.25, 1, 2]) {
    const at = cuePhase("holy", "holy-strike", 850, speed);
    expect(at).toBeCloseTo(Math.max(0, 0.55 - (400 * speed) / 850));
    expect(cuePhase("holy", "cleanse", 850, speed)).toBe(0.26);
    expect(cuePhase("void", "collapse", 810, speed)).toBe(0.67);
    expect(cuePhase("dark", "dark-pull", 1050, speed)).toBe(0.16);
    expect(cuePhase("ashfall", "falling-fire", 1050, speed)).toBe(0);
  }
  const resume = spellTimeline(hits, (id) => hits.push(id), 0.2);
  resume(entry, 0.2, 1);
  resume(entry, 1, 1);
  expect(hits).toEqual(["blade-swish", "shield-block", "shield-block"]);
});
