import { test, expect } from "vitest";
import { act, settle, restore } from "../src/engine.js";
import { newHero, encounter } from "../src/progression.js";
import { configure, newRun, enter, proceed, equipSpell } from "../src/run.js";
import { mana } from "../src/relics.js";
import { heroes } from "../src/classes.js";
import { spells } from "../src/abilities.js";
import { execFileSync } from "node:child_process";

test("Gauntlet settings survive defeat and ascent without a second class reset", () => {
  const r = newRun(90);
  configure(r, "cael", "gentle");
  enter(r, "0-0");
  expect(r.battle.fighters[0]).toMatchObject({
    max: 32,
    statuses: { aegis: 3 },
  });
  expect(() => configure(r, "mara", "veteran")).toThrow();
  r.phase = "loss";
  proceed(r);
  expect(r.battle.fighters[0].statuses.aegis).toBe(3);
  r.phase = "win";
  r.node.type = "Boss";
  proceed(r);
  expect(r).toMatchObject({
    cycle: 2,
    difficulty: "gentle",
    hero: { classId: "cael" },
  });
  expect(() => configure(r, "mara", "standard")).toThrow();
  r.hero.level = 2;
  equipSpell(r, 0, "lance");
  equipSpell(r, 0, "comet");
  expect(r.hero.book[0]).toBe("bolt");
  equipSpell(r, 0, "leech");
  expect(r.hero.book[0]).toBe("leech");
});
test("Conduit scales with blue relics and the ward never reduces an existing shield", () => {
  const r = newRun(90);
  configure(r, "cael", "gentle");
  r.hero.relics = ["deep", "seal", "ash"];
  enter(r, "0-0");
  const f = r.battle.fighters[0];
  expect(f.statuses.aegis).toBe(5);
  expect(mana(f, "B", 3, 1)).toBe(8);
  expect(f.loadout.at(-1)).toBe("ash");
});
for (const id of Object.keys(heroes.cael.unlocks))
  test("Cael casts and restores " + id, () => {
    const h = newHero("Cael", "cael");
    h.level = 10;
    h.stats.sorcery = 3;
    if (!h.book.includes(id)) h.book[0] = id;
    const s = encounter(h, "witch", 2),
      [f, e] = s.fighters;
    Object.assign(f, spells[id].cost, { hp: 10 });
    if (id === "bolt" || id === "comet") e.statuses.burn = 2;
    if (id === "ice") f.statuses.poison = 3;
    const pending = act(s, {
      spell: id,
      target: id === "squall" ? 2 : null,
    }).state;
    const out = settle(restore(pending)).state;
    expect(out).toEqual(settle(pending).state);
    const [p, foe] = out.fighters;
    if (id === "flux") {
      expect(p.R).toBe(3);
      expect(p.G).toBe(0);
      expect(out.actor).toBe(0);
    }
    if (id === "ice") expect(p.statuses).toEqual({ aegis: 5 });
    if (id === "leech") expect(p.hp).toBe(15);
    if (id === "cinder") expect(foe.statuses.burn).toBe(2);
    if (id === "squall") expect(out.board).not.toEqual(s.board);
    if (id === "bolt" || id === "comet")
      expect(foe.hp).toBe(e.hp - (id === "bolt" ? 8 : 15));
    if (id === "tempest") expect(out.actor).toBe(0);
  });
test("balance CLI completes both classes in all three modes", () => {
  const rows = execFileSync(process.execPath, ["tools/balance.js", "1"], {
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .map((x) => JSON.parse(x));
  expect(rows).toHaveLength(6);
  for (const r of rows) {
    expect(r.complete).toBe(1);
    expect(r.retries).toBe(Object.values(r.losses).reduce((a, b) => a + b, 0));
  }
}, 30000);
