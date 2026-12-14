import { test, expect } from "vitest";
import { buildWorld, destinations, readWorld } from "../src/world.js";
import { act, decide, settle } from "../src/engine.js";
import { checkpoint, proceed, buy, items } from "../src/run.js";
import { practiceFight } from "../src/king-practice.js";
const round = (r) => readWorld(JSON.stringify(r));
test("every destination, including shops and camps, survives a checkpoint on a high ascent", () => {
  for (const n of destinations(90)) {
    const r = buildWorld({
      seed: 90,
      id: n.id,
      hero: "rhea",
      mode: "veteran",
      plus: 20,
      level: 20,
      gold: 500,
      relics: ["ash", "prism", "sun"],
    });
    expect(r.node.id).toBe(n.id);
    if (r.phase === "Merchant") expect(buy(r, 0)).toBe(true);
    expect(round(r)).toEqual(r);
    if (r.phase !== "fight") {
      proceed(r);
      expect(round(r)).toEqual(r);
    }
  }
});
test("all four presets round trip before Eclipse, at results and after retry or ascent", () => {
  for (const hero of ["mara", "cael", "rhea", "orin"]) {
    const r = practiceFight(new URLSearchParams({ practice: "eclipse", hero }));
    expect(r.battle.fighters[1].eclipse).toBe(1);
    while (r.phase === "fight") {
      expect(round(r)).toEqual(r);
      checkpoint(r, settle(act(r.battle, decide(r.battle)).state).state);
    }
    expect(round(r)).toEqual(r);
    proceed(r);
    expect(round(r)).toEqual(r);
  }
});
test("bad routes, opponents, relics, boards and countdowns are rejected", () => {
  for (const corrupt of [
    (r) => (r.path[0] = "2-0"),
    (r) => (r.node.region = "bad"),
    (r) => (r.foe = 7),
    (r) => r.hero.relics.push(Object.keys(items)[0]),
    (r) => (r.battle.board[0] = "?"),
    (r) => (r.battle.fighters[1].eclipse = 0),
    (r) => (r.battle.fighters[1].loadout = []),
  ]) {
    const r = practiceFight(new URLSearchParams());
    corrupt(r);
    expect(() => round(r)).toThrow();
  }
});
