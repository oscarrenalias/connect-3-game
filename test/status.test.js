import { test, expect } from "vitest";
import { equip } from "../src/abilities.js";
import { act, decide, start, restore, replay, settle } from "../src/engine.js";
import {
  grant,
  removeKind,
  tick,
  nextCount,
  shield,
  curse,
} from "../src/status.js";
test("status policies, selective dispel, start trigger and shield consumption", () => {
  const f = { statuses: {}, hp: 10 };
  expect(nextCount(4, 3, { policy: "stack", max: 5 })).toBe(5);
  expect(grant(f, "aegis", 3)).toBe(3);
  expect(grant(f, "aegis", 5)).toBe(2);
  expect(grant(f, "grave_toll", 2)).toBe(2);
  expect(grant(f, "grave_toll")).toBe(0);
  removeKind(f, "buff");
  expect(shield(f)).toBe(0);
  expect(curse(f)).toBe(2);
  grant(f, "aegis", 2);
  removeKind(f, "debuff");
  expect(f.statuses).toEqual({ aegis: 2 });
  const fixture = { trial: { phase: "start", damage: 3 } };
  f.statuses.trial = 1;
  tick(f, "end", [], fixture);
  expect(f.hp).toBe(10);
  tick(f, "start", [], fixture);
  expect(f.hp).toBe(9);
  expect(f.statuses).toEqual({});
});
test("owner actions count once, shield absorbs expiration and replay preserves counters", () => {
  let s = equip(start(2, 40));
  Object.assign(s.fighters[0], {
    Y: 12,
    statuses: { aegis: 5, grave_toll: 2 },
  });
  s.fighters[1].R = 6;
  s.fighters[1].Y = 6;
  s.fighters[1].B = 3;
  const log = { initial: s, actions: [] };
  function play(spell) {
    const a = { actor: s.actor, spell, target: null };
    const paid = act(s, a).state;
    s = settle(restore(JSON.stringify(paid))).state;
    log.actions.push({ ...a, after: JSON.stringify(s) });
  }
  play("smite");
  expect(curse(s.fighters[0])).toBe(1);
  expect(curse(log.initial.fighters[0])).toBe(2);
  expect(act(s, { spell: "grave_toll", target: null })).toBeNull();
  play("ruin");
  expect(s.fighters[0].statuses).toEqual({ grave_toll: 1, aegis: 1 });
  play("smite");
  expect(s.fighters[0]).toMatchObject({ hp: 33, statuses: {} });
  expect(replay(log)).toEqual(s);
});
test("reject malformed v4 effects and preserve pending v3 casts", () => {
  const s = equip(start(2, 40));
  const f = s.fighters[0];
  for (const invalid of [
    { poison: 1 },
    { aegis: 6 },
    { grave_toll: 0 },
    { grave_toll: 0.5 },
    [],
    null,
  ]) {
    f.statuses = invalid;
    expect(() => restore(s)).toThrow();
  }
  s.version = 3;
  for (const x of s.fighters) {
    delete x.statuses;
    x.shield = 0;
    x.cursed = false;
  }
  f.cursed = true;
  f.B = f.G = 3;
  const pending = act(s, { spell: "aegis", target: null }).state;
  const end = settle(restore(JSON.stringify(pending))).state;
  expect(end.fighters[0]).toMatchObject({ hp: 37, cursed: false, shield: 0 });
  expect(end.fighters[0]).not.toHaveProperty("statuses");
});
test("AI chooses a timely cleanse over an attack when Grave Toll is due", () => {
  const s = equip(start(2, 40));
  Object.assign(s.fighters[0], {
    hp: 5,
    Y: 6,
    G: 6,
    statuses: { grave_toll: 1 },
  });
  expect(decide(s)).toMatchObject({ spell: "lay_hands" });
  expect(settle(act(s, decide(s)).state).state.fighters[0]).toMatchObject({
    hp: 11,
    statuses: {},
  });
});

test("a shield can block Ruin and break on Eclipse within the same step", () => {
  const s = equip(start(2, 40));
  s.actor = 1;
  Object.assign(s.fighters[1], { R: 6, eclipse: 1 });
  s.fighters[0].statuses.aegis = 5;
  const result = settle(act(s, { spell: "ruin", target: null }).state);
  expect(result.events.filter((e) => e.type === "block")).toEqual([
    { type: "block", absorbed: 4, remaining: 1 },
  ]);
  expect(result.state.fighters[0]).toMatchObject({ hp: 34, statuses: {} });
  expect(shield(result.state.fighters[0])).toBe(0);
});
