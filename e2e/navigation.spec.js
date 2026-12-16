import { test, expect } from "@playwright/test";
import { newHero } from "../src/progression.js";
import { newRun } from "../src/run.js";

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 660 },
});
test.describe.configure({ timeout: 60000 });

const button = (page, name) => page.getByRole("button", { name, exact: true });
const link = (page, name) => page.getByRole("link", { name, exact: true });
const saves = (page) =>
  page.evaluate(() =>
    ["gauntlet.v1", "wardens-hall.v1"].map((key) => localStorage.getItem(key)),
  );

async function watch(page, path) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(path);
  await page.evaluate(
    ({ run, hero }) => {
      localStorage.setItem("gauntlet.v1", JSON.stringify(run));
      localStorage.setItem(
        "wardens-hall.v1",
        JSON.stringify({ version: 1, hero, battle: null }),
      );
      window.originalDocument = document;
      // Observe real looping sources without replacing playback.
      const start = AudioBufferSourceNode.prototype.start;
      const stop = AudioBufferSourceNode.prototype.stop;
      const loops = new Set(),
        contexts = new Set();
      let starts = 0;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) {
          loops.add(this);
          contexts.add(this.context);
          starts++;
        }
        return start.apply(this, args);
      };
      AudioBufferSourceNode.prototype.stop = function (...args) {
        loops.delete(this);
        return stop.apply(this, args);
      };
      window.playback = () => [contexts.size, loops.size, starts];
    },
    { run: newRun(90), hero: newHero("Elena") },
  );
  return async (active, starts) => {
    expect(
      await page.evaluate(() => window.originalDocument === document),
    ).toBe(true);
    await expect
      .poll(() => page.evaluate(() => window.playback()))
      .toEqual([1, active, starts]);
    expect(errors).toEqual([]);
  };
}

test("Duel picker, history and repeated fights keep the document and audio context", async ({
  page,
}) => {
  const check = await watch(page, "/");
  const before = await saves(page);
  await page.locator("#hall h1").tap();
  await check(1, 1);
  await button(page, "Duel").tap();
  await expect(page.locator(".duel-picker")).toBeVisible();
  await check(0, 1);
  for (const hero of ["Cael", "Rhea"]) {
    await page
      .locator(".duel-champions button")
      .filter({ hasText: hero })
      .tap();
    await expect(page.locator("article h3").first()).toHaveText(hero);
    await expect(page.locator("#cells button")).toHaveCount(64);
    await expect(page.locator("#spell-tip")).toHaveCount(1);
    await check(0, 1);
    await page.locator("#restart").tap();
    await link(page, "Choose champion").tap();
    await expect(page.locator(".duel-picker")).toBeVisible();
    await expect(page.locator("#spell-tip,.enemy-info")).toHaveCount(0);
  }
  await page.goBack();
  await expect(page.locator("article h3").first()).toHaveText("Rhea");
  await page.goForward();
  await expect(page.locator(".duel-picker")).toBeVisible();
  await link(page, "Main menu").tap();
  await expect(page.locator(".audio-controls")).toHaveCount(1);
  await check(1, 2);
  expect(await saves(page)).toEqual(before);
});

test("Gauntlet keeps the saved fight across exits, save tools and history", async ({
  page,
}) => {
  const check = await watch(page, "/");
  await button(page, "The Gauntlet").tap();
  await expect(page.locator(".atlas")).toBeVisible();
  await check(1, 1);
  await page.locator(".available").tap();
  await expect(page.locator("#cells button")).toHaveCount(64);
  await check(1, 2);
  const before = await saves(page);
  await button(page, "Menu").tap();
  await button(page, "Save and exit").tap();
  await expect(button(page, "Duel")).toBeVisible();
  await check(1, 3);
  await button(page, "The Gauntlet").tap();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "1");
  await check(1, 4);
  await button(page, "Menu").tap();
  await link(page, "Gauntlet saves").tap();
  await expect(page.getByLabel("Gauntlet JSON")).toHaveValue(before[0]);
  await check(0, 4);
  await page.goBack();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "1");
  await check(1, 5);
  expect(await saves(page)).toEqual(before);
  await button(page, "Menu").tap();
  page.once("dialog", (d) => d.accept());
  await button(page, "End run").tap();
  await expect(button(page, "Duel")).toBeVisible();
  await check(1, 6);
  expect(await saves(page)).toEqual([null, before[1]]);
});

test("Playtest, practice restarts and King shortcuts leave live saves alone", async ({
  page,
}) => {
  const check = await watch(page, "/");
  const before = await saves(page);
  await button(page, "The Gauntlet").tap();
  await check(1, 1);
  await link(page, "Gauntlet saves").tap();
  await link(page, "Playtest").tap();
  await button(page, "Start practice").tap();
  await expect(page.locator(".eclipse-clock")).toBeVisible();
  await check(1, 2);
  await button(page, "Menu").tap();
  page.once("dialog", (d) => d.accept());
  await button(page, "Reset practice").tap();
  await expect(page.locator("#settings")).toBeHidden();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "1");
  await button(page, "Menu").tap();
  await button(page, "Exit practice").tap();
  await expect(page.getByLabel("Gauntlet JSON")).toHaveValue(/Hollow King/);
  await link(page, "Hall save").tap();
  await page.getByLabel("Practice champion").selectOption("cael");
  await link(page, "Full battle").tap();
  await expect(page.locator("article h3").first()).toHaveText("Cael");
  await button(page, "Menu").tap();
  await check(1, 3);
  await button(page, "Restart practice").tap();
  await expect(page.locator("#settings")).toBeHidden();
  await button(page, "Menu").tap();
  await button(page, "Watch Eclipse").tap();
  await expect(page).toHaveURL(/practice=eclipse&hero=cael/);
  await expect(page.locator("article h3").first()).toHaveText("Cael");
  await page.goBack();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "1");
  await button(page, "Menu").tap();
  await button(page, "Exit practice").tap();
  await expect(button(page, "Duel")).toBeVisible();
  expect(await saves(page)).toEqual(before);
  await check(1, 4);
});

test("a slow board keeps the picker visible and Back cancels the pending fight", async ({
  page,
}) => {
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/art/tiles.png", async (route) => {
    await pending;
    await route.continue();
  });
  await page.goto("/?duel=select&seed=48&speed=0&delay=0");
  await page.evaluate(() => (window.originalDocument = document));
  const request = page.waitForRequest("**/art/tiles.png");
  await button(page, "Cael Sorcerer").tap();
  await request;
  await expect(page.locator(".duel-picker")).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL(/duel=select/);
  await expect(page.locator("body")).not.toHaveAttribute("inert");
  release();
  await page.goForward();
  await expect(page.locator("article h3").first()).toHaveText("Cael");
  for (const i of [12, 20, 59, 60])
    await page.locator("#cells button").nth(i).tap();
  await expect(page.locator("#status")).toHaveText("Victory");
  await page.locator("#again").tap();
  await expect(page.locator(".duel-picker")).toBeVisible();
  expect(await page.evaluate(() => window.originalDocument === document)).toBe(
    true,
  );
});

test("a failed board download can retry in the same document", async ({
  page,
}) => {
  await page.goto("/?duel=select");
  await page.evaluate(() => (window.originalDocument = document));
  await page.route("**/art/tiles.png", (route) => route.abort(), { times: 1 });
  await button(page, "Mara Paladin").tap();
  await expect(page.getByRole("alert")).toHaveText(
    "Could not load this screen.",
  );
  await button(page, "Try again").tap();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "1");
  await page.locator("#restart").tap();
  await link(page, "Main menu").tap();
  await expect(button(page, "Duel")).toBeVisible();
  expect(await page.evaluate(() => window.originalDocument === document)).toBe(
    true,
  );
});

test("legacy Hall resumes the same turn in place and after a manual refresh", async ({
  page,
}) => {
  await page.goto("/?adventure&seed=48&speed=0&delay=0");
  await page.evaluate(() => (window.originalDocument = document));
  await button(page, "New character").tap();
  await button(page, "Begin adventure").tap();
  await page.locator(".warden").tap();
  for (const i of [12, 20]) await page.locator("#cells button").nth(i).tap();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  const before = await saves(page);
  await button(page, "Menu").tap();
  await button(page, "Save and exit").tap();
  await button(page, "Continue").tap();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await page.evaluate(() => window.originalDocument === document)).toBe(
    true,
  );
  await page.reload();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await saves(page)).toEqual(before);
});

test("a missing practice checkpoint redirects to Playtest without overwriting a run", async ({
  page,
}) => {
  await page.goto("/?practice=world");
  await expect(page.getByRole("heading", { name: "Playtest" })).toBeVisible();
  await expect(page).toHaveURL(/adventure=practice/);
  expect(await saves(page)).toEqual([null, null]);
});
