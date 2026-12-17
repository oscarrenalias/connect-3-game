import { test, expect } from "@playwright/test";
import { timing } from "../src/timing.js";
import { equip, spells } from "../src/abilities.js";
import { start } from "../src/engine.js";
const at = (p, i) => p.locator("#cells button").nth(i);
async function move(p, a, c) {
  await at(p, a).click();
  await at(p, c).click();
}
async function open(p, seed, extra = "") {
  await p.goto("/?seed=" + seed + "&" + extra + "&delay=60000");
  await expect(p.locator("#cells button")).toHaveCount(64);
  // Observe transient effects even when a software-rendered frame takes a long time.
  await p.evaluate(() => {
    window.swaps = [];
    window.rewards = [];
    new MutationObserver((list) => {
      for (const m of list) {
        if (
          m.type === "attributes" &&
          m.target.classList.contains("exchanging")
        ) {
          const pair = [...document.querySelectorAll(".exchanging")];
          if (pair.length === 2)
            window.swaps.push(pair.map((el) => el.dataset.index));
        }
        for (const el of m.addedNodes)
          if (el.parentNode?.classList.contains("rewards")) {
            const animation = el.getAnimations()[0];
            window.rewards.push({
              type: el.className,
              text: el.innerText,
              mana: el.dataset.mana,
              color: getComputedStyle(el).color,
              duration: animation.effect.getTiming().duration,
              frames: animation.effect
                .getKeyframes()
                .map((f) => [f.transform, f.opacity]),
            });
          }
      }
    }).observe(document.querySelector("#board"), {
      attributes: true,
      childList: true,
      subtree: true,
    });
  });
}
test("a gold selection ring follows swaps and returns on invalid moves", async ({
  page: p,
}) => {
  await open(p, 1);
  await at(p, 0).click();
  await expect(at(p, 0)).toHaveClass(/selected/);
  expect(
    await at(p, 0).evaluate(
      (el) => getComputedStyle(el, "::before").borderRadius,
    ),
  ).toBe("50%");
  await at(p, 1).click();
  await expect(p.locator("#board")).toHaveAttribute("data-phase", "ready");
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "1");
  expect(await p.evaluate(() => window.swaps)).toContainEqual(["0", "1"]);
  await expect(p.locator(".exchanging,.selected,.pressed")).toHaveCount(0);
  await move(p, 9, 10);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await p.evaluate(() => window.swaps)).toContainEqual(["9", "10"]);
  await expect(p.locator(".exchanging")).toHaveCount(0);
});
test("Ember blast pays two independent floating mana totals and undo clears them", async ({
  page: p,
}) => {
  await open(p, 1);
  await move(p, 9, 10);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
  const rewards = await p.evaluate(() => window.rewards);
  expect(rewards).toHaveLength(2);
  expect(rewards[0]).toMatchObject({
    mana: "G",
    text: "+3",
    color: "rgb(99, 244, 136)",
    duration: timing.mana,
  });
  expect(rewards[1]).toMatchObject({
    mana: "Y",
    text: "+2",
    color: "rgb(255, 220, 82)",
  });
  expect(rewards[0].frames.at(-1)[1]).toBe("0");
  expect(rewards[0].frames.at(-1)[0]).not.toBe(rewards[0].frames[1][0]);
  await p.click("#debug");
  await p.click("#undo");
  await expect(p.locator(".rewards > *")).toHaveCount(0);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "1");
});
for (const [seed, a, c, size, gain] of [
  [0, 28, 29, 4, "+4"],
  [4, 40, 41, 5, "+7"],
]) {
  test(
    size + " in a row awards a single shorter announcement",
    async ({ page: p }) => {
      await open(p, seed);
      await move(p, a, c);
      await expect(p.locator("#status")).toContainText("Extra turn");
      const rewards = await p.evaluate(() => window.rewards);
      expect(rewards).toHaveLength(2);
      expect(rewards[0].text).toBe(gain);
      expect(rewards[1].text.toLowerCase()).toContain(size + " of a kind");
      expect(rewards[1].text.toLowerCase()).toContain("take another turn");
      expect(rewards[1].duration).toBeLessThan(rewards[0].duration);
      await expect(p.locator(".rewards > *")).toHaveCount(0);
      await expect(p.locator("#status")).toContainText("Extra turn");
    },
  );
}
test("a commanded clear pays mana without a false match award", async ({
  page: p,
}) => {
  await open(p, 1, "debug");
  const s = equip(start(1, 40));
  Object.assign(s.fighters[0], spells.judgment.cost);
  await p.fill("#json", JSON.stringify(s));
  await p.click("#load");
  await p.keyboard.press("Escape");
  await p.click("[data-spell=judgment]");
  await at(p, 24).click();
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
  const rewards = await p.evaluate(() => window.rewards);
  expect(rewards.map((r) => r.mana)).toEqual(["R", "B", "G", "Y"]);
  expect(rewards[1].color).toBe("rgb(111, 202, 255)");
});
test("motion off retains the selection and extra turn without animation", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await open(p, 0);
  await at(p, 28).click();
  expect(
    await at(p, 28).evaluate(
      (el) => getComputedStyle(el, "::before").animationName,
    ),
  ).toBe("none");
  await at(p, 29).click();
  await expect(p.locator("#status")).toContainText("Extra turn");
  expect(await p.evaluate(() => [window.swaps, window.rewards])).toEqual([
    [],
    [],
  ]);
});
test("the opponent extra turn banner is independent of the foe", async ({
  page: p,
}) => {
  await open(p, 9, "classic&delay=350");
  const { choose } = await import("../src/engine.js");
  const m = choose(start(9));
  await move(p, m.a, m.c);
  await expect
    .poll(
      () =>
        p.evaluate(() =>
          window.rewards.map((r) => r.text.toLowerCase()).join(" "),
        ),
      { timeout: 12000 },
    )
    .toContain("opponent’s extra turn");
});
test("idle hints suggest a legal swap after 10 seconds without playing it", async ({
  page: p,
}) => {
  const now = Date.now();
  await p.clock.install({ time: now });
  await p.clock.pauseAt(now + 10000);
  for (const [seed, a, c] of [
    [4, 1, 2],
    [6, 41, 42],
    [5, 1, 2],
  ]) {
    await p.goto("/?seed=" + seed + "&speed=0&delay=60000");
    await expect(p.locator("#cells button")).toHaveCount(64);
    const suggested = p.locator(".suggested");
    await p.clock.fastForward(9999);
    await expect(suggested).toHaveCount(0);
    await p.clock.fastForward(1);
    await expect(suggested).toHaveCount(2);
    expect(
      await suggested.evaluateAll((list) =>
        list.map((el) => Number(el.dataset.index)),
      ),
    ).toEqual([a, c]);
    await expect(p.locator("#board")).toHaveAttribute("data-turn", "1");
    await at(p, a).click();
    await expect(suggested).toHaveCount(0);
    await at(p, c).click();
    await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
    if (seed === 5) {
      await p.clock.fastForward(11000);
      await expect(suggested).toHaveCount(0);
    }
  }
});
