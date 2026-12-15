import { test, expect } from "@playwright/test";
import { newRun, configure, enter } from "../src/run.js";
test.describe.configure({ timeout: 60000 });
test.use({
  viewport: { width: 390, height: 660 },
  isMobile: true,
  hasTouch: true,
});
async function startCombat(p) {
  // A map tap reloads the document and builds a fresh WebGL scene.
  await p.locator(".available").tap();
  await expect(p.locator("#cells button")).toHaveCount(64, { timeout: 20000 });
}
const saved = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("gauntlet.v1")));
test("choose Cael and Gentle, persist choices, start combat and resume", async ({
  page: p,
}) => {
  await p.goto("/?run&seed=90");
  await p.locator(".select-hero").tap();
  await p.locator("[data-hero=cael]").tap();
  await p.getByLabel("Difficulty").selectOption("gentle");
  await expect(p.locator(".run-panel")).toContainText("Conduit");
  await p.getByText("Confirm choices").tap();
  await expect(p.locator(".select-hero")).toContainText("Sorcerer · Gentle");
  await p.reload();
  await startCombat(p);
  const hero = p.locator("article").first();
  await expect(hero.locator("h3")).toHaveText("Cael");
  await expect(hero.locator(".portrait")).toHaveAttribute("src", /cael-idle/);
  await expect(hero.locator(".life")).toContainText("32 / 32");
  await expect(hero.locator(".badge b")).toHaveText("3");
  await expect(hero.locator(".book button")).toHaveCount(4);
  await expect(p.locator("#board")).toBeInViewport({ ratio: 0.999 });
  await p.reload();
  await expect(hero.locator("[data-spell=bolt]")).toBeVisible();
  expect((await saved(p)).difficulty).toBe("gentle");
});
async function load(p, r) {
  await p.goto("/");
  await p.evaluate(
    (r) => localStorage.setItem("gauntlet.v1", JSON.stringify(r)),
    r,
  );
  await p.goto("/?run&speed=0&delay=60000");
}
test("Sorcerer converts mana, keeps the turn and finishes a burning foe", async ({
  page: p,
}) => {
  const r = newRun(90);
  configure(r, "cael", "veteran");
  enter(r, "0-0");
  Object.assign(r.battle.fighters[0], { G: 3, B: 5, hp: 7 });
  Object.assign(r.battle.fighters[1], { hp: 7, statuses: { burn: 2 } });
  await load(p, r);
  const hero = p.locator("article").first();
  await expect(hero.locator(".portrait")).toHaveAttribute(
    "src",
    /cael-wounded/,
  );
  await hero.locator("[data-spell=flux]").tap();
  await p
    .locator('article:first-child [data-spell][aria-pressed="true"]')
    .tap();
  await expect(hero.locator(".stat").first()).toHaveText("3");
  await expect(p.locator("#status")).toContainText("Your turn");
  await p.reload();
  await hero.locator("[data-spell=bolt]").tap();
  await p
    .locator('article:first-child [data-spell][aria-pressed="true"]')
    .tap();
  await expect(p.locator("dialog.spoils[open]")).toBeVisible();
  await expect(p.locator(".level-gift")).toContainText("+3 attribute points");
  await p.getByLabel("Increase Sorcery").tap();
  await p.getByLabel("Increase Sorcery").tap();
  await p.getByLabel("Increase Sorcery").tap();
  await expect(p.locator(".trait.earned")).toContainText("+1 bonus");
  await p.getByText("Discard edits").tap();
  await expect(p.getByText("Character · Spend 3 pts")).toBeVisible();
  await expect(p.locator(".select-hero")).toHaveCount(0);
  await p.getByRole("button", { name: /Character/ }).tap();
  await p.getByText("Spellbook", { exact: true }).tap();
  await expect(p.getByLabel("Equip Sun Lance")).toHaveCount(0);
  await p.getByLabel("Equip Siphon").selectOption("0");
  await p.getByText("Confirm", { exact: true }).tap();
  await expect(p.locator(".development")).toBeHidden();
  expect((await saved(p)).hero.book[0]).toBe("leech");
});
test("original map save stays Paladin on Standard and cancelling keeps it intact", async ({
  page: p,
}) => {
  const r = newRun(5);
  await load(p, r);
  await p.locator(".select-hero").tap();
  await p.locator("[data-hero=cael]").tap();
  await p.getByText("Cancel", { exact: true }).tap();
  expect(await saved(p)).toEqual(r);
  await startCombat(p);
  await expect(p.locator("article").first().locator("h3")).toHaveText("Mara");
  await expect(p.locator("[data-spell=smite]")).toBeVisible();
});
test("late Sorcerer spells, row targeting and Ashfall fit the phone HUD", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  for (const id of ["squall", "cinder", "leech", "ice", "comet", "tempest"]) {
    const r = newRun(90);
    configure(r, "cael", "standard");
    r.hero.wins = 1;
    r.hero.level = 10;
    r.hero.relics = r.hero.collection = ["ash"];
    if (!r.hero.book.includes(id)) r.hero.book[0] = id;
    enter(r, "0-0");
    const [caster, foe] = r.battle.fighters;
    Object.assign(caster, { R: 9, B: 9, G: 9, Y: 9, hp: 20 });
    foe.hp = foe.max = 40;
    if (id === "ice") caster.statuses.poison = 2;
    await load(p, r);
    await expect(
      p.locator("article").first().locator(".book button"),
    ).toHaveCount(5);
    await expect(p.locator("#board")).toBeInViewport({ ratio: 0.999 });
    await p
      .locator("article")
      .first()
      .locator('[data-spell="' + id + '"]')
      .tap();
    if (id === "squall") await p.locator("#cells button").nth(16).tap();
    else
      await p
        .locator('article:first-child [data-spell][aria-pressed="true"]')
        .tap();
    await expect.poll(async () => (await saved(p))?.battle?.turn).toBe(2);
    const next = (await saved(p)).battle;
    const [player, enemy] = next.fighters;
    if (id === "squall") expect(next.board).not.toEqual(r.battle.board);
    if (id === "cinder") expect(enemy.statuses.burn).toBe(2);
    if (id === "leech") expect(player.hp).toBe(24);
    if (id === "ice") expect(player.statuses).toEqual({ aegis: 5 });
    if (id === "comet") expect(enemy.hp).toBe(30);
    if (id === "tempest") {
      expect(enemy.hp).toBe(28);
      expect(next.actor).toBe(0);
    }
  }
});

import { spells, targets, roster } from "../src/abilities.js";
import { heroes } from "../src/classes.js";
import { act, settle } from "../src/engine.js";

test("map portrait opens all four spell previews before committing", async ({
  page: p,
}) => {
  await p.goto("/?run&seed=90");
  const choice = p.locator(".select-hero");
  await expect(choice).toContainText("Choose champion");
  await expect(choice.locator("img")).toHaveAttribute("src", /mara-idle/);
  await choice.tap();
  for (const id of Object.keys(heroes)) {
    const tab = p.locator("[data-hero=" + id + "]");
    await tab.tap();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expect(p.locator(".starter-preview")).toContainText(
      heroes[id].passive,
    );
    const cards = p.locator(".starter");
    await expect(cards).toHaveCount(4);
    for (const [i, key] of roster[id].spells.entries()) {
      const { name, cost, description } = spells[key],
        card = cards.nth(i);
      await expect(card.locator("strong")).toHaveText(name);
      await expect(card.locator("p")).toHaveText(description);
      await expect(card.locator("span")).toHaveText(
        Object.values(cost).join(" "),
      );
      await expect(card.locator("img")).toHaveCount(Object.keys(cost).length);
      if (key === "flux")
        await expect(card).toContainText(
          "Convert 3 green mana to 3 red and keep your turn.",
        );
    }
    await expect(p.getByText("Confirm choices")).toBeInViewport();
  }
});
for (const id of ["rhea", "orin"]) {
  test("choose and resume " + id, async ({ page: p }) => {
    await p.goto("/?run&seed=90");
    await p.locator(".select-hero").tap();
    await p.locator("[data-hero=" + id + "]").tap();
    await p.getByText("Confirm choices").tap();
    await expect(p.locator(".select-hero img")).toHaveAttribute(
      "src",
      new RegExp(id + "-idle"),
    );
    await startCombat(p);
    await p.reload();
    const hero = p.locator("article").first();
    await expect(hero.locator(".portrait")).toHaveAttribute(
      "src",
      new RegExp(id + "-idle"),
    );
    await expect(hero.locator(".life")).toContainText(
      heroes[id].base + " / " + heroes[id].base,
    );
    for (const key of roster[id].spells)
      await expect(hero.locator("[data-spell=" + key + "]")).toBeVisible();
  });
  test(
    id + " casts all eight spells from a five-slot phone HUD",
    async ({ page: p }) => {
      test.setTimeout(150000);
      for (const key of Object.keys(heroes[id].unlocks)) {
        await test.step(key, async () => {
          const r = newRun(90);
          configure(r, id, "standard");
          r.hero.wins = 1;
          r.hero.level = 10;
          r.hero.relics = r.hero.collection = ["ash"];
          if (!r.hero.book.includes(key)) r.hero.book[0] = key;
          enter(r, "0-0");
          const [caster, foe] = r.battle.fighters;
          Object.assign(caster, { R: 15, B: 15, G: 15, Y: 15, hp: 20 });
          foe.hp = foe.max = 40;
          if (key === "ambush" || key === "flurry") foe.statuses.poison = 2;
          if (["veil", "antidote", "requiem"].includes(key))
            caster.statuses.burn = 2;
          const target = targets(r.battle.board, key)[0];
          const expected = settle(
            act(r.battle, { spell: key, target }).state,
          ).state;
          await load(p, r);
          await expect(p.locator("#board")).toBeInViewport({ ratio: 0.999 });
          await p
            .locator("article")
            .first()
            .locator("[data-spell=" + key + "]")
            .tap();
          if (target === null)
            await p
              .locator('article:first-child [data-spell][aria-pressed="true"]')
              .tap();
          else
            await p
              .locator("#cells button")
              .nth(spells[key].target === "row" ? 8 * target : target)
              .tap();
          await expect.poll(async () => (await saved(p))?.battle?.turn).toBe(2);
          expect((await saved(p)).battle).toEqual(expected);
        });
      }
    },
  );
}
test("Tithe cannot spend Orin’s last HP", async ({ page: p }) => {
  const r = newRun(90);
  configure(r, "orin", "standard");
  enter(r, "0-0");
  Object.assign(r.battle.fighters[0], { hp: 3, R: 6 });
  await load(p, r);
  await p.locator("[data-spell=tithe]").tap();
  await expect(p.getByText(/Not enough HP/).first()).toBeVisible();
  await expect(p.locator("#cast,#cancel")).toHaveCount(0);
  expect((await saved(p)).battle.turn).toBe(1);
});
