import { test, expect } from "vitest";
import { act, decide, moves, settle, thaw } from "../src/engine.js";
import {
  items,
  bargain,
  buy,
  offer,
  checkpoint,
  proceed,
  enter,
} from "../src/run.js";
import { buildWorld, readWorld } from "../src/world.js";
import { mana, strike } from "../src/relics.js";
import { clearHazards, enemyAction } from "../src/living.js";
import { execFileSync } from "node:child_process";
const world = (seed = 92, id = "16-0", plus = 0, relics = []) =>
  buildWorld({
    seed,
    id,
    plus,
    hero: "mara",
    mode: "standard",
    level: 8,
    gold: 100,
    relics,
  });
const round = (r) => readWorld(JSON.stringify(r));
test("ice blocks both endpoints, clears beside matches and thaws if no swaps remain", () => {
  const s = world().battle,
    e = s.fighters[1];
  e.marks = [];
  const swaps = moves(s);
  e.marks = [swaps[0].c];
  expect(act(s, swaps[0])).toBeNull();
  e.marks = [7, 9, 16, 24];
  clearHazards(e, new Set([8]));
  expect(e.marks).toEqual([7, 24]);
  e.marks = swaps.map((m) => m.a);
  thaw(s);
  expect(moves(s)).toEqual(swaps);
});
test("nests can be cleared before hatch, poison only at three, and reset on retry", () => {
  for (const n of [0, 2, 3, 4]) {
    const r = world(91),
      s = r.battle,
      [p, e] = s.fighters;
    e.clock = 1;
    clearHazards(e, new Set(e.marks.slice(n)));
    const hp = p.hp;
    enemyAction(s, []);
    expect(hp - p.hp).toBe(2 * n);
    expect(e.marks).toHaveLength(4);
    expect(p.statuses.poison).toBe(n >= 3 ? 1 : undefined);
    checkpoint(r, { phase: "over", winner: 1 });
    proceed(r);
    expect(round(r).battle.fighters[1]).toMatchObject({ rite: 18, clock: 3 });
  }
});
test("chained bonus moves advance traits every move but Hatch only once", () => {
  let s = world(91, "16-0", 2).battle;
  s.actor = 1;
  const boss = s.fighters[1];
  boss.hp -= 3;
  expect(boss.trait).toBe("Regenerating");
  for (const [a, c, actor, clock, missing] of [
    [12, 13, 1, 3, 2],
    [21, 22, 1, 3, 1],
    [18, 26, 0, 2, 0],
  ]) {
    s = settle(act(s, { a, c }).state).state;
    expect(s.actor).toBe(actor);
    expect(s.fighters[1]).toMatchObject({ clock, hp: boss.max - missing });
  }
});
test("transplanted traits, clocks and hazard cells are refused", () => {
  for (const change of [
    { clock: 0 },
    { marks: [0, 0] },
    { marks: [64] },
    { trait: "Explosive" },
    { rite: 18 },
  ]) {
    const r = world();
    Object.assign(r.battle.fighters[1], change);
    expect(() => round(r)).toThrow();
  }
});
test("shrine cannot kill, vault cannot overdraw, declined offers and reloads stay settled", () => {
  for (const [seed, id] of [
    [90, "10-0"],
    [91, "10-0"],
  ]) {
    const r = world(seed, id);
    r.hp = 8;
    r.hero.gold = 34;
    expect(offer(r).choices[0][1]).toBe(false);
    expect(bargain(r, 0)).toBe(false);
    expect(bargain(r, 1)).toBe(true);
    expect(bargain(round(r), 1)).toBe(false);
    proceed(r);
    expect(round(r).deal).toBeUndefined();
  }
});
test("all 35 relics stack and paired bonuses work on a live board", () => {
  const all = Object.keys(items);
  expect(all).toHaveLength(35);
  const r = world(92, "0-0", 0, all);
  const [p, e] = r.battle.fighters;
  expect([p.R, p.B, p.G, p.Y]).toEqual([8, 9, 12, 9]);
  for (const t of "RBGY") expect(mana(p, t, 3, 1)).toBe(10);
  p.hp -= 10;
  e.statuses = { burn: 1, poison: 1 };
  expect(strike(p, [[0, 1, 2]], ["S"], e)).toBe(
    6 + Math.floor(p.stats.might / 4),
  );
  expect(p.max - p.hp).toBe(6);
  expect(round(r)).toEqual(r);
});
test("traits on later ascents, armoured elites and spent explosions persist", () => {
  const r = world(92, "16-0", 2),
    e = r.battle.fighters[1];
  expect(e.trait).toBe("Explosive");
  e.hp = 1;
  const events = [];
  enemyAction(r.battle, events);
  enemyAction(r.battle, events);
  expect(events.filter((x) => x.type === "burst")).toHaveLength(1);
  expect(round(r).battle.fighters[1].spent).toBe(true);
  expect(world(91, "4-1", 2).battle.fighters[1].statuses.aegis).toBe(2);
  expect(world(92, "0-0", 4).battle.fighters[1].trait).toBeTruthy();
});
test("old ascents keep the King and switch rules after victory", () => {
  const r = world(91);
  r.phase = "map";
  delete r.living;
  delete r.battle;
  enter(r, "16-0");
  expect(round(r).foe).toBe(8);
  r.phase = "win";
  proceed(r);
  expect(r.living).toBe(true);
});
test("both new finales replay to an identical result after every action", () => {
  for (const seed of [91, 92]) {
    const r = world(seed);
    for (let i = 0; i < 200 && r.phase === "fight"; i++) {
      const s = r.battle,
        copy = round(r).battle,
        action = decide(s);
      const result = settle(act(s, action).state);
      expect(result).toEqual(settle(act(copy, action).state));
      checkpoint(r, result.state);
    }
    expect(["win", "loss"]).toContain(round(r).phase);
  }
});
test("balance CLI plays through +2 for every class and difficulty", () => {
  const rows = execFileSync(
    process.execPath,
    ["tools/balance.js", "1", "30", "3"],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n")
    .map((x) => JSON.parse(x));
  expect(rows).toHaveLength(12);
  for (const row of rows)
    expect(row).toMatchObject({ complete: 1, ascents: 3 });
}, 30000);
test("relic and spell notices persist through camp, shop, and save validation", () => {
  const camp = world(90, "10-0");
  expect(bargain(camp, 0)).toBe(true);
  expect(round(camp).unseen.relics).toEqual(camp.hero.relics);
  const shop = world(90, "2-0");
  expect(shop.phase).toBe("Merchant");
  shop.stock = ["ash"];
  expect(buy(shop, 0)).toBe(true);
  expect(round(shop).unseen).toEqual({ spells: ["ash"], relics: ["ash"] });
  shop.unseen.spells.push("cripple");
  expect(() => round(shop)).toThrow();
});
