import { test, expect } from "@playwright/test";
import { newHero } from "../src/progression.js";
import { enter, newRun } from "../src/run.js";

const modes = (page) => page.locator("#hall .title-panel button");
const duel = (page) => page.getByRole("button", { name: "Duel", exact: true });
const gauntlet = (page) =>
  page.getByRole("button", { name: "The Gauntlet", exact: true });

test("the two-option menu starts Gauntlet and reopens its saved fight", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/");
  await expect(modes(page)).toHaveText(["The Gauntlet", "Duel"]);
  await gauntlet(page).click();
  await expect(
    page.getByRole("button", { name: /Choose champion/ }),
  ).toBeVisible();
  await page.locator(".stop:not([disabled])").first().click();
  await expect(page.locator("#cells button")).toHaveCount(64);
  const saved = await page.evaluate(() => localStorage.getItem("gauntlet.v1"));
  expect(JSON.parse(saved).phase).toBe("fight");
  await page.goto("/");
  await expect(modes(page)).toHaveText(["The Gauntlet", "Duel"]);
  await gauntlet(page).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "1", {
    timeout: 15000,
  });
  expect(await page.evaluate(() => localStorage.getItem("gauntlet.v1"))).toBe(
    saved,
  );
});

test("Duel chooses a champion and a victory leaves both saves intact", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 660 });
  await page.goto("/");
  await duel(page).click();
  await expect(
    page.getByRole("heading", { name: "Choose your champion" }),
  ).toBeVisible();
  await expect(page.locator(".duel-champions button")).toHaveText([
    "MaraPaladin",
    "CaelSorcerer",
    "RheaRogue",
    "OrinNecromancer",
  ]);
  const run = newRun(90);
  enter(run, "0-0");
  const saves = [
    JSON.stringify(run),
    JSON.stringify({ version: 1, hero: newHero("Elena"), battle: null }),
  ];
  const keys = ["gauntlet.v1", "wardens-hall.v1"];
  await page.evaluate(
    ({ keys, saves }) => {
      keys.forEach((key, index) => localStorage.setItem(key, saves[index]));
    },
    { keys, saves },
  );
  await page.goto("/?duel=select&seed=48&speed=0&delay=0");
  await page.getByRole("button", { name: "Cael Sorcerer" }).click();
  await expect(page.locator("article h3").first()).toHaveText("Cael");
  await expect(page.locator(".life span").first()).toHaveText("32 / 32");
  await expect(
    page.locator("article").first().locator("[data-spell=bolt]"),
  ).toBeVisible();
  for (const index of [12, 20, 59, 60])
    await page.locator("#cells button").nth(index).click();
  await expect(page.locator("#status")).toHaveText("Victory");
  expect(
    await page.evaluate(
      (keys) => keys.map((key) => localStorage.getItem(key)),
      keys,
    ),
  ).toEqual(saves);
  await page
    .getByRole("button", { name: "New duel", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("heading", { name: "Choose your champion" }),
  ).toBeVisible();
});

test("Playtest has a shareable URI with links to both save tools", async ({
  page,
}) => {
  await page.goto("/?playtest=1");
  await expect(page.getByRole("heading", { name: "Playtest" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Hall save" })).toHaveAttribute(
    "href",
    "?adventure=manage",
  );
  await expect(
    page.getByRole("link", { name: "Gauntlet saves" }),
  ).toHaveAttribute("href", "?adventure=saves");
});
