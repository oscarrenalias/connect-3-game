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
  await p.locator("#cast").tap();
  await expect(hero.locator(".stat").first()).toHaveText("3");
  await expect(p.locator("#status")).toContainText("Your turn");
  await p.reload();
  await hero.locator("[data-spell=bolt]").tap();
  await p.locator("#cast").tap();
  await expect(p.locator("dialog.spoils[open]")).toBeVisible();
  await p.getByText("Return to map").tap();
  await expect(p.locator(".select-hero")).toHaveCount(0);
  await p.getByRole("button", { name: /Character/ }).tap();
  const slot = p.getByLabel("Spell 1");
  await expect(slot.locator("option[value=lance]")).toHaveCount(0);
  await slot.selectOption("leech");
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
    else await p.locator("#cast").tap();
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
