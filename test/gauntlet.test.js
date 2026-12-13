import { test, expect } from "vitest";
import assert from "node:assert/strict";
import { generateMap, types } from "../src/gauntlet.js";
test("seeds reproduce the same terrain choices and reject invalid values", () => {
  const layout = (seed) =>
    generateMap(seed)
      .flat()
      .map((n) => [n.id, n.x, n.type, n.next.map((m) => m.id)]);
  expect(layout(42)).toEqual(layout(42));
  expect(layout(42)).not.toEqual(layout(43));
  expect(() => generateMap(-1)).toThrow();
  expect(() => generateMap(2 ** 32)).toThrow();
});
test("every possible path is connected, ordered and within budget across 1000 maps", () => {
  for (let seed = 0; seed < 1000; seed++) {
    const rows = generateMap(seed);
    const reached = new Set(rows[0]);
    for (const row of rows) {
      for (const a of row) {
        assert(reached.has(a));
        assert.equal(a.next.length === 0, a.type === "Boss");
        assert.equal(new Set(a.next).size, a.next.length);
        for (const b of a.next) {
          assert.equal(b.row, a.row + 1);
          reached.add(b);
          // All cubics in a band share y controls and horizontal offset.
          for (const c of row)
            if (c.x > a.x)
              for (const d of c.next) {
                assert.equal(c.bend, a.bend);
                assert(b.x <= d.x);
              }
        }
      }
    }
    function walk(n, counts, forks) {
      const updated = counts.slice();
      updated[types.indexOf(n.type)]++;
      if (n.next.length > 1) forks++;
      if (n.next.length) for (const m of n.next) walk(m, updated, forks);
      else {
        const [normal, elite, shop, rest, boss] = updated;
        assert(
          forks >= 2 &&
            normal >= 10 &&
            normal <= 11 &&
            elite >= 2 &&
            elite <= 3 &&
            shop >= 1 &&
            shop <= 3 &&
            rest >= 1 &&
            rest <= 2 &&
            boss === 1,
          "seed " + seed,
        );
      }
    }
    walk(rows[0][0], [0, 0, 0, 0, 0], 0);
  }
}, 20000);
import { simulate } from "../tools/runs.js";
import {
  newRun,
  enter,
  items,
  checkpoint,
  proceed,
  choices,
  buy,
} from "../src/run.js";
import { act, decide, settle } from "../src/engine.js";
test("play complete seeded runs through the final boss and into a new ascent", () => {
  for (const seed of [0, 2, 17, 42, 90]) {
    const report = simulate(seed);
    expect(report.complete).toBe(true);
    expect(report.battles).toBeGreaterThanOrEqual(13);
    expect(report.relics).toBeGreaterThanOrEqual(2);
  }
}, 30000);
test("all relics stack, exhausted pools stay empty and rewards settle once", () => {
  const r = newRun(90);
  r.hero.collection = Object.keys(items);
  r.hero.relics = r.hero.collection.slice();
  while (r.phase === "map") {
    enter(r, choices(r)[0].id);
    if (r.phase === "Merchant") break;
    if (r.phase === "fight") {
      let s = r.battle;
      expect(s.fighters[0].relics).toEqual(Object.keys(items));
      expect(s.fighters[0].R).toBe(8);
      while (s.phase === "ready") s = settle(act(s, decide(s)).state).state;
      checkpoint(r, s);
      expect(() => checkpoint(r, s)).toThrow();
    }
    proceed(r);
  }
  expect(r.stock).toEqual([]);
  expect(buy(r, 0)).toBe(false);
});
