import { buildWorld } from "../src/world.js";

import { test, expect } from "@playwright/test";
import { items, newRun, enter, checkpoint, startFight } from "../src/run.js";
import { act, decide, settle } from "../src/engine.js";
test.describe.configure({ timeout: 60000 });
const saved = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("gauntlet.v1")));
async function load(p, r, query = "") {
  await p.goto("/");
  await p.evaluate(
    (run) => localStorage.setItem("gauntlet.v1", JSON.stringify(run)),
    r,
  );
  await p.goto("/?run&delay=0" + query);
}
function victory(level = 1, bonus = 0) {
  const r = newRun(90);
  r.hero.level = level;
  enter(r, "0-0");
  let s = r.battle;
  s.fighters[1].hp = 1;
  s.fighters[0].P = bonus;
  while (s.phase === "ready") s = settle(act(s, decide(s)).state).state;
  checkpoint(r, s);
  expect(r.phase).toBe("win");
  return r;
}
test("XP crosses multiple levels and a refreshed draft never grants duplicate rewards", async ({
  page: p,
}) => {
  const r = victory(1, 100);
  await load(p, r);
  await expect(p.locator(".identity")).toContainText("1 → 4", {
    timeout: 12000,
  });
  await expect(p.locator(".ascended")).toHaveCount(1);
  await expect(p.locator(".level-gift")).toHaveText(
    "+6 max HP · +9 attribute points",
  );
  await expect(p.locator(".folio .spell-card")).toHaveCount(0);
  await expect(p.locator('[data-section="Spellbook"] .new-tag')).toBeVisible();
  await p.getByLabel("Increase Might").click();
  await p.reload();
  await expect(p.locator(".decision")).toContainText("9 points left", {
    timeout: 15000,
  });
  expect((await saved(p)).hero).toEqual(r.hero);
  await p.getByText("Decide later").click();
  await p.getByText("Character · Spend 9 pts").click();
  await p.getByLabel("Increase Might").click();
  await p.getByText("Relics", { exact: true }).click();
  await expect(p.locator(".folio")).toContainText("No active relics");
  await p.getByText("Spellbook", { exact: true }).click();
  await expect(p.locator(".folio .new-tag")).toHaveCount(2);
  await p.getByText("Cancel", { exact: true }).click();
  expect((await saved(p)).hero).toEqual(r.hero);
});
test("ordinary victory and legacy saves allow optional upgrades", async ({
  page: p,
}) => {
  const r = victory(8);
  expect(r.hero.level).toBe(8);
  r.hero.relics = ["cup"];
  await load(p, r, "&speed=0");
  await expect(p.locator(".development")).toHaveCount(0);
  await p.getByRole("button", { name: /Character ·/ }).click();
  await p.getByLabel("Increase Vitality").click();
  await p.getByText("Relics", { exact: true }).click();
  await expect(p.locator(".folio .treasure")).toContainText("10%");
  await p.getByText("Confirm", { exact: true }).click();
  await expect(p.locator(".totals")).toContainText(r.hp + 2 + " / 56 HP");
  const old = await saved(p);
  delete old.reward.previous;
  await load(p, old);
  await p.getByText("Return to map").click();
  await expect(p.locator(".journey")).toBeVisible();
  expect((await saved(p)).hero.stats.vitality).toBe(1);
});
function boss(n, hp) {
  const r = newRun(90);
  r.node = { id: "16-0", type: "Boss", row: 16, region: "The Hollow Throne" };
  r.foe = 8;
  startFight(r);
  const s = r.battle;
  s.actor = 1;
  s.fighters[1].eclipse = n;
  s.fighters[1].hp = hp;
  return r;
}
for (const reduced of [false, true])
  test(
    "King portrait counts through Eclipse and resets " +
      (reduced ? "without motion" : "with 3D strike"),
    async ({ page: p }) => {
      await p.setViewportSize({ width: 390, height: 660 });
      await p.emulateMedia({
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      const r = boss(1, reduced ? 19 : 38),
        s = r.battle;
      const result = settle(act(s, decide(s)).state);
      const damage = reduced ? 10 : 7;
      expect(result.events.filter((e) => e.type === "eclipse")).toHaveLength(1);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await load(p, r);
      const badge = p.locator("article .face .eclipse-clock");
      if (!reduced) {
        await expect(badge).toHaveAttribute("data-remaining", "1");
        await expect(p.locator(".eclipse-strike")).toBeVisible({
          timeout: 15000,
        });
        await expect(p.locator("#cells")).toHaveCSS("opacity", "0");
        await expect(p.locator("#board")).toHaveAttribute("data-phase", "busy");
      }
      await expect(p.locator("#entries")).toContainText(
        "Eclipse · " + damage + " damage",
        { timeout: 15000 },
      );
      await expect(badge).toHaveAttribute("data-remaining", "3", {
        timeout: 12000,
      });
      await expect(badge).toBeInViewport();
      await expect
        .poll(async () => (await saved(p)).battle.fighters[1].eclipse)
        .toBe(3);
      await p.reload();
      await expect(badge).toHaveAttribute("data-remaining", "3");
      expect(errors).toEqual([]);
    },
  );
test("an early skip opens the same draft and keeps earned rewards", async ({
  page: p,
}) => {
  const r = victory(1, 100);
  await load(p, r);
  await p.getByRole("button", { name: "Level up · Allocate points" }).click();
  await expect(p.locator(".won-summary")).toContainText(
    "+" + r.reward.xp + " XP",
  );
  await p.getByText("Confirm", { exact: true }).click();
  await expect(p.locator(".journey")).toBeVisible();
  expect((await saved(p)).hero).toEqual(r.hero);
});
test("the King's first completed action advances the counter without damage from Eclipse", async ({
  page: p,
}) => {
  const r = boss(3, 38);
  await load(p, r, "&speed=0");
  await expect(p.locator(".eclipse-clock")).toHaveAttribute(
    "data-remaining",
    "2",
  );
  await expect(p.locator("#entries")).not.toContainText("Eclipse");
  await p.reload();
  await expect(p.locator(".eclipse-clock")).toHaveAttribute(
    "data-remaining",
    "2",
  );
});
for (const width of [390, 1280])
  test(
    "Hollow King entry, lethal Eclipse, reload and retry at " + width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 820 });
      const r = newRun(90);
      r.hp = 9;
      r.path = Array.from({ length: 16 }, (_, i) => i + "-0");
      await load(p, r, "&speed=0");
      await expect(p.locator(".journey")).toContainText("30 HP");
      await p.locator(".available").click();
      await expect(p.locator("#cells button")).toHaveCount(64);
      const fight = await saved(p);
      expect(fight.hp).toBe(30);
      expect(fight.battle.fighters[0].hp).toBe(30);
      fight.battle.actor = 1;
      fight.battle.fighters[1].eclipse = 1;
      fight.battle.fighters[0].hp = 7;
      await load(p, fight, "&speed=0");
      const note = p.locator(".retry-health");
      await expect(note).toContainText("Defeated by Eclipse · 7 damage");
      await p.reload();
      await expect(note).toContainText("Retry with 30 HP");
      await expect(note).toContainText("Eclipse");
      await p.getByText("Retry", { exact: true }).click();
      await expect(p.locator("#cells button")).toHaveCount(64);
      const retry = await saved(p);
      expect(retry.battle.fighters[0].hp).toBe(30);
      expect(retry.defeat).toBeUndefined();
    },
  );
for (const width of [390, 1280])
  test(
    "Rhea reviews Sap and a new relic independently at " + width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 800 });
      const r = buildWorld({
        seed: 91,
        id: "4-1",
        hero: "rhea",
        level: 3,
        gold: 10,
        plus: 0,
        mode: "standard",
        relics: ["cup"],
      });
      const s = r.battle;
      s.fighters[1].hp = 1;
      s.fighters[0].P = 20;
      s.fighters[0].R = 6;
      checkpoint(
        r,
        settle(act(s, { spell: "ambush", target: null }).state).state,
      );
      expect(r.hero.level).toBe(4);
      expect(r.reward.drop).toBeTruthy();
      // Existing level-up checkpoints also need the badges on their first load.
      delete r.unseen;
      await load(p, r, "&speed=0");
      const tab = (name) => p.locator('[data-section="' + name + '"]');
      const tags = p.locator(".development nav .new-tag");
      await expect(tags).toHaveCount(2);
      for (const name of ["Spellbook", "Relics"])
        await expect(tab(name).locator(".new-tag")).toBeInViewport();
      await expect(
        p.locator(".folio .spell-card,.folio .treasure"),
      ).toHaveCount(0);
      await expect(p.locator(".folio")).not.toContainText("Sap");
      await p.getByLabel("Increase Might").click();
      await tab("Spellbook").click();
      await expect(
        p.locator(".spell-card").filter({ hasText: "Sap" }).locator(".new-tag"),
      ).toBeVisible();
      await expect(tags).toHaveCount(1);
      await expect(tab("Relics")).toContainText("NEW!");
      await p.reload();
      await expect(tags).toHaveCount(1);
      await expect(tab("Relics")).toContainText("NEW!");
      await p.getByText("Decide later").click();
      await p.getByRole("button", { name: /Character · Spend/ }).click();
      await tab("Relics").click();
      await expect(p.locator(".folio .treasure").first()).toContainText(
        items[r.reward.drop].name,
      );
      await expect(p.locator(".folio .treasure .new-tag")).toHaveCount(1);
      await expect(tags).toHaveCount(0);
      await p.getByText("Cancel", { exact: true }).click();
      await p.reload();
      await p.getByRole("button", { name: /Character · Spend/ }).click();
      await expect(tags).toHaveCount(0);
      expect((await saved(p)).hero).toEqual(r.hero);
    },
  );
