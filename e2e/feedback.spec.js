import { test, expect } from "@playwright/test";
import { choose, start, submit, settle } from "../src/engine.js";
const at = (p, i) => p.locator("#cells button").nth(i);
async function swap(p, m) {
  await at(p, m.a).click();
  await at(p, m.c).click();
}
test("initial, quick and standard fights have a 20 HP opponent", async ({
  page: p,
}) => {
  await p.goto("/?classic&seed=1");
  for (const choice of [null, "quick", "full"]) {
    if (choice) {
      await p.click("#restart");
      await p.click("#" + choice);
    }
    await expect(p.locator(".life span")).toHaveText([
      choice === "quick" ? "30 / 30" : "100 / 100",
      "20 / 20",
    ]);
    await expect(p.locator("#status")).toContainText("Your turn");
    await expect(p.locator("article.active h3")).toHaveText("Mara");
  }
});
test("AI announces its turn, marks both cells before swapping and cancels on reset", async ({
  page: p,
}) => {
  await p.goto("/?classic&seed=1");
  const s = start(),
    m = choose(s),
    after = settle(submit(s, m.a, m.c).state).state;
  await swap(p, m);
  await expect(p.locator("#status")).toContainText("Warden’s turn");
  await expect(p.locator("#cells .ai-source")).toHaveCount(1);
  expect(
    await p
      .locator(".ai-source,.ai-target")
      .evaluateAll((els) =>
        els.map((el) => getComputedStyle(el, "::before").borderRadius),
      ),
  ).toEqual(["50%", "50%"]);
  const preview = await p.evaluate(() => [
    document.querySelectorAll(".ai-target").length,
    [...document.querySelectorAll("#cells button")]
      .map((b) => b.dataset.tile)
      .join(""),
    document.querySelector("article.active h3").textContent,
  ]);
  expect(preview).toEqual([1, after.board.join(""), "The Warden"]);
  await p.click("#restart");
  await p.click("#quick");
  await expect(p.locator(".ai-source,.ai-target")).toHaveCount(0);
  await expect(p.locator("#status")).toContainText("Your turn");
});
test("extra turn notification survives a cascade and clears on restart", async ({
  page: p,
}) => {
  await p.goto("/?classic&seed=0&speed=0");
  await swap(p, choose(start(0)));
  await expect(p.locator("#status")).toContainText("Your turn · Extra turn");
  await p.click("#restart");
  await p.click("#full");
  await expect(p.locator("#status")).toHaveText("Your turn");
});
test("Ember Skull is a distinct, playable tile with a +5 blast", async ({
  page: p,
}) => {
  await p.goto("/?classic&scenario=ember&seed=1&speed=0&delay=60000");
  await expect(at(p, 1)).toHaveAttribute("data-tile", "E");
  await swap(p, { a: 1, c: 9 });
  await expect(p.locator("article").last().locator(".life span")).toHaveText(
    "12 / 20",
  );
  await p.click("#journal");
  await expect(p.locator("#entries")).toContainText("Ember Skull");
  await expect(p.locator("#entries")).toContainText("8 damage");
  await p.keyboard.press("Escape");
  await p.click("#debug");
  await p.click("#replay");
  await expect(p.locator("#notice")).toHaveText("Done");
});
test("a five-match and a Warden bonus are announced once each", async ({
  page: p,
}) => {
  await p.goto("/?classic&seed=12&hp=5&speed=0");
  await swap(p, choose(start(12, 5)));
  await expect(p.locator("#status")).toHaveText("Your turn · Extra turn");
  await p.goto("/?classic&seed=9&speed=0&delay=350");
  // Loading the tiles replaces the initial shell, including its status node.
  await expect(p.locator("#status")).toHaveText("Your turn");
  await p.evaluate(() => {
    const status = document.querySelector("#status");
    window.turnLabels = [];
    new MutationObserver(() =>
      window.turnLabels.push(status.textContent),
    ).observe(status, { childList: true });
  });
  await swap(p, choose(start(9)));
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "4");
  expect(
    await p.evaluate(() =>
      window.turnLabels.filter(
        (label) => label === "Warden’s turn · Extra turn",
      ),
    ),
  ).toHaveLength(1);
  await expect(p.locator("#status")).toHaveText("Your turn");
  await p.click("#journal");
  await expect(
    p.locator("#entries li").filter({ hasText: "Extra turn" }),
  ).toHaveCount(1);
});
