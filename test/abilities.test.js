import { test, expect } from "vitest";
import { equip, spells, blocked } from "../src/abilities.js";
import {
  start,
  settle,
  restore,
  act,
  decide,
  replay,
  step,
} from "../src/engine.js";
function setup(spell, seed = 2) {
  // Retain the original version 3 fixtures to exercise legacy saves and replays.
  const s = equip(start(seed, 40));
  s.version = 3;
  for (const f of s.fighters) {
    delete f.statuses;
    f.shield = 0;
    f.cursed = false;
  }
  s.actor = +["ruin", "kindle", "siphon", "grave_toll"].includes(spell);
  Object.assign(s.fighters[s.actor], spells[spell].cost);
  return s;
}
function cast(s, spell, target = null) {
  const pending = act(s, { spell, target }).state;
  const result = settle(pending);
  expect(settle(restore(JSON.stringify(pending)))).toEqual(result);
  expect(
    replay({
      initial: s,
      actions: [
        { actor: s.actor, spell, target, after: JSON.stringify(result.state) },
      ],
    }),
  ).toEqual(result.state);
  return result.state;
}
test("casts require equipment, actor, mana, readiness and exact target", () => {
  const s = setup("judgment");
  const original = structuredClone(s);
  for (const a of [
    { spell: "ruin" },
    { spell: "smite", target: null },
    { spell: "judgment", target: 8 },
    { spell: "judgment", target: 2, actor: 1 },
    { spell: "toString" },
  ])
    expect(act(s, a)).toBeNull();
  expect(s).toEqual(original);
  const paid = act(s, { spell: "judgment", target: 1 }).state;
  expect(act(paid, { spell: "judgment", target: 1 })).toBeNull();
  for (const bad of [
    { pending: { spell: "judgment", target: -1 } },
    { phase: "ready" },
    { rules: { bonus: 0.5, catalog: 9 } },
  ])
    expect(() => restore({ ...paid, ...bad })).toThrow();
  const k = setup("kindle");
  expect(act(k, { spell: "kindle", target: k.board.indexOf("R") })).toBeNull();
  k.board = k.board.map((t) => (t === "S" ? "E" : t));
  expect(blocked(k, "kindle")).toMatch(/skull/);
});
test("Aegis refreshes, Toll consumes it before passing, lethal stops the curse", () => {
  const s = setup("aegis");
  s.fighters[0].shield = 5;
  expect(blocked(s, "aegis")).toMatch(/full/);
  Object.assign(s.fighters[0], { shield: 2, cursed: true });
  expect(cast(s, "aegis").fighters[0]).toMatchObject({
    shield: 0,
    hp: 37,
    cursed: false,
  });
  const h = setup("lay_hands");
  expect(blocked(h, "lay_hands")).toMatch(/full/);
  h.fighters[0].cursed = true;
  expect(cast(h, "lay_hands").fighters[0]).toMatchObject({
    hp: 40,
    cursed: false,
  });
  const a = setup("smite");
  a.fighters[0].cursed = true;
  a.fighters[0].hp = 1;
  expect(cast(a, "smite").winner).toBe(1);
  a.fighters[1].hp = 5;
  expect(cast(a, "smite").winner).toBe(0);
});
test("Soul Siphon drains actual HP and Ruin checks the starting health", () => {
  for (const [shield, hp, heal] of [
    [5, 40, 0],
    [1, 40, 2],
    [0, 1, 1],
  ]) {
    const s = setup("siphon");
    Object.assign(s.fighters[0], { shield, hp });
    s.fighters[1].hp = 30;
    expect(cast(s, "siphon").fighters[1].hp).toBe(30 + heal);
  }
  const s = setup("ruin");
  for (const hp of [21, 20]) {
    s.fighters[0].hp = hp;
    expect(cast(s, "ruin").fighters[0].hp).toBe(hp === 21 ? 17 : 13);
  }
});
test("command clear triggers Ember but only natural yellow chains cleanse and grant a bonus", () => {
  const s = setup("judgment", 1);
  s.fighters[0].cursed = true;
  const wave = step(act(s, { spell: "judgment", target: 3 }).state);
  expect(wave.events.find((e) => e.type === "reward").embers).toEqual([26]);
  expect(wave.state.extra).toBe(false);
  expect(wave.state.fighters[0].Y).toBeGreaterThan(0);
  expect(
    wave.state.fighters[0].cursed || wave.state.fighters[0].hp === 32,
  ).toBe(true);
  const c = setup("judgment", 0);
  c.fighters[0].cursed = true;
  const end = cast(c, "judgment", 4);
  expect(end.actor).toBe(0);
  expect(end.fighters[0]).toMatchObject({ hp: 40, cursed: false, Y: 4 });
});
test("curse cannot stack and resolves even on retained turns", () => {
  const s = setup("grave_toll");
  const marked = cast(s, "grave_toll");
  expect(marked.fighters[0].cursed).toBe(true);
  s.fighters[0].cursed = true;
  expect(blocked(s, "grave_toll")).toMatch(/Already/);
  const k = setup("kindle");
  k.fighters[1].cursed = true;
  const end = cast(k, "kindle", k.board.indexOf("S"));
  expect(end.actor).toBe(1);
  expect(end.fighters[1].hp).toBe(32);
});
test("future opponent reuses skills and considers lethal damage through guard without reading RNG", () => {
  const s = setup("smite");
  s.fighters[0].id = "sentinel";
  s.fighters[1].hp = 3;
  s.fighters[1].shield = 2;
  expect(decide(s)).toEqual({ spell: "smite", target: null });
  expect(decide({ ...s, rng: 0 })).toEqual(decide(s));
  expect(cast(s, "smite").phase).toBe("over");
});
