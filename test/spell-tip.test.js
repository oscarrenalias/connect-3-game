import { expect, test } from "vitest";
import { totals } from "../src/spell-tip.js";
import { newHero, encounter } from "../src/progression.js";
import { applyEffects } from "../src/abilities.js";

test("spell previews respect conditional power, shields, drain and health caps without changing the state", () => {
  const s = encounter(newHero("Mara"), "witch", 2);
  s.fighters[0].stats.sorcery = 8;
  s.fighters[0].hp = 39;
  s.fighters[0].statuses.aegis = 3;
  s.fighters[1].statuses = { poison: 1, aegis: 4 };
  const before = structuredClone(s);
  expect(totals(s, 0, "ambush")).toBe(
    "Total damage: 11 (9 + 2 Sorcery) · HP lost: 7",
  );
  expect(totals(s, 0, "drain")).toContain("HP lost: 2 · Drain: +1 HP");
  expect(totals(s, 0, "lay_hands")).toBe(
    "Healing: 8 (6 + 2 Sorcery) · HP restored: 1",
  );
  expect(totals(s, 0, "aegis")).toBe("Shield gained: +2");
  expect(s).toEqual(before);
  applyEffects(s, { spell: "ambush", target: null });
  expect(s.fighters[1].hp).toBe(before.fighters[1].hp - 7);
});
