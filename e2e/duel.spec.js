import { test, expect } from "@playwright/test";
import { start, choose, submit, settle } from "../src/engine.js";
import { scenario } from "../src/fixtures.js";
test.use({ hasTouch: true });
const cell = (p, i) => p.locator("#cells button").nth(i);
const board = (p) =>
  p
    .locator("#cells button")
    .evaluateAll((bs) => bs.map((b) => b.dataset.tile).join(""));
async function open(p, q = "") {
  await p.goto("/?classic&seed=1&" + q);
  await expect(p.locator("#cells button")).toHaveCount(64);
}
async function match(p, m) {
  await cell(p, m.a).click();
  await cell(p, m.c).click();
}
async function check(p, s) {
  await expect.poll(() => board(p)).toBe(s.board.join(""));
  await expect(p.locator("#board")).toHaveAttribute("data-phase", s.phase);
  await expect(p.locator("#board")).toHaveAttribute(
    "data-actor",
    String(s.actor),
  );
  for (let i = 0; i < 2; i++) {
    const el = p.locator("article").nth(i),
      f = s.fighters[i];
    await expect(el.locator(".life span")).toHaveText(f.hp + " / " + f.max);
    await expect(el.locator(".stat")).toHaveText(
      [..."RBGYPC"].map((t) => String(f[t])),
    );
  }
}
test("offline WebGL, corners, rotation, invalid swap and input parity", async ({
  page: p,
}) => {
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (r) => {
    if (new URL(r.request().url()).hostname === "127.0.0.1")
      return r.continue();
    errors.push(r.request().url());
    return r.abort();
  });
  for (const [width, height, kind] of [
    [1280, 800, "drag"],
    [390, 844, "tap"],
    [820, 1180, "keyboard"],
  ]) {
    await p.setViewportSize({ width, height });
    await open(p, "speed=0&delay=60000");
    const s = start(),
      m = choose(s);
    await check(p, s);
    expect(
      await p.locator("canvas").evaluate((c) => {
        const gl = c.getContext("webgl2"),
          pixels = new Uint8Array(4);
        gl.readPixels(
          c.width / 16,
          c.height / 16,
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixels,
        );
        return pixels[3];
      }),
    ).toBeGreaterThan(0);
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    for (const i of [0, 7, 56, 63]) await expect(cell(p, i)).toBeInViewport();
    await match(p, { a: 0, c: 9 });
    await check(p, s);
    for (const i of [m.a, m.c]) {
      if (kind === "tap") await cell(p, i).tap();
      else if (kind === "keyboard") await cell(p, i).press("Enter");
      else {
        const b = await cell(p, i).boundingBox();
        await p.mouse.move(b.x + 10, b.y + 10);
        if (i === m.a) await p.mouse.down();
        else await p.mouse.up();
      }
    }
    await check(p, settle(submit(s, m.a, m.c).state).state);
  }
  expect(errors).toEqual([]);
});
test("real AI turn, log, undo and replay", async ({ page: p }) => {
  await open(p, "speed=0");
  let s = start(),
    m = choose(s);
  await match(p, m);
  do {
    m = choose(s);
    s = settle(submit(s, m.a, m.c).state).state;
  } while (s.actor && s.phase === "ready");
  await check(p, s);
  await p.click("#journal");
  await expect(p.locator("#entries li").first()).toBeVisible();
  await p.keyboard.press("Escape");
  await p.click("#debug");
  await p.click("#replay");
  await expect(p.locator("#notice")).toHaveText("Done");
  await p.click("#record");
  let record = await p.inputValue("#json");
  expect(JSON.parse(record).actions.length).toBeGreaterThan(1);
  await p.click("#undo");
  await check(p, start());
  await p.click("#load");
  await check(p, s);
});
test("terminal states, input lock, portraits and rematch", async ({
  page: p,
}) => {
  for (const name of ["win", "loss"]) {
    await open(p, "scenario=" + name + "&speed=0");
    const s = scenario(name, 1),
      m = choose(s);
    if (name === "win") await match(p, m);
    await expect(p.locator("#status")).toHaveText(
      name === "win" ? "Victory" : "Defeat",
    );
    await expect(p.locator("article").nth(1 - s.actor)).toHaveAttribute(
      "data-state",
      "defeated",
    );
    await match(p, m);
    await check(p, settle(submit(s, m.a, m.c).state).state);
    if (name === "win") {
      await p.click("#retry");
      await check(p, s);
    }
    await p.click("#restart");
    await p.click("#quick");
    await expect(p.locator(".life span")).toHaveText(["30 / 30", "20 / 20"]);
  }
});
test("wave stepping, restore in fresh context, bad import, paint and edit", async ({
  page: p,
  browser,
}) => {
  await open(p, "scenario=chain&paused&speed=0");
  const s = scenario("chain", 1),
    m = choose(s);
  await match(p, m);
  await p.click("#debug");
  await p.click("#step");
  await p.click("#export");
  const value = await p.inputValue("#json");
  expect(JSON.parse(value).depth).toBe(1);
  const other = await browser.newPage();
  await other.goto(p.url().split("?")[0] + "?debug&speed=0&delay=60000");
  await other.fill("#json", value);
  await other.click("#load");
  await other.keyboard.press("Escape");
  await check(other, settle(submit(s, m.a, m.c).state).state);
  await other.close();
  await p.fill("#json", "bad");
  await p.click("#load");
  await expect(p.locator("#notice")).not.toHaveText("Done");
  await p.locator("#palette button").nth(6).click();
  await p.locator("#edit button").first().click();
  await p.fill("#f0hp", "7");
  await p.fill("#f1hp", "11");
  await p.click("#apply");
  await p.click("#export");
  const edited = JSON.parse(await p.inputValue("#json"));
  expect(edited.board[0]).toBe("C");
  expect(edited.fighters.map((f) => f.hp)).toEqual([7, 11]);
});
test("animated swap and restart cancel stale opponent", async ({ page: p }) => {
  await open(p, "delay=5000");
  const m = choose(start());
  await match(p, m);
  await expect(p.locator("#board")).toHaveAttribute("data-phase", "busy");
  await match(p, m);
  await check(p, settle(submit(start(), m.a, m.c).state).state);
  await p.click("#restart");
  await p.click("#full");
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "1");
  await expect(p.locator(".damage")).toHaveCount(0);
});
test("fixture recovery and gallery", async ({ page: p }) => {
  await open(p, "scenario=bad");
  await expect(p.locator("#hint")).toContainText("Invalid");
  await open(p, "scenario=deadlock&speed=0");
  await expect(p.locator(".shuffle-notice")).toContainText("Board reshuffled");
  await expect(p.locator("#entries")).toContainText("No legal swaps");
  await check(p, settle(scenario("deadlock", 1)).state);
  await p.goto("/?gallery");
  await p.click("#gray");
  await expect(p.locator(".row .icon")).toHaveCount(24);
  await expect
    .poll(() =>
      p
        .locator("#samples > img")
        .evaluateAll((els) => els.filter((e) => e.naturalWidth).length),
    )
    .toBe(20);
  for (const hero of ["cael", "rhea", "orin"])
    for (const state of ["idle", "hit", "wounded", "defeated"]) {
      await expect(
        p.locator('#samples > img[src$="' + hero + "-" + state + '.webp"]'),
      ).toHaveAttribute("alt", state);
    }
  await p.screenshot({ path: test.info().outputPath("gallery.png") });
});
test("complete a multi-turn touch duel and play back every action", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  await open(p, "hp=12&speed=0");
  let s = start(1, 12);
  for (let i = 0; i < 100 && s.phase === "ready"; i++) {
    const m = choose(s);
    if (s.actor === 0) {
      await expect(p.locator("#board")).toHaveAttribute(
        "data-turn",
        String(s.turn),
      );
      await cell(p, m.a).tap();
      await cell(p, m.c).tap();
    }
    s = settle(submit(s, m.a, m.c).state).state;
  }
  expect(s.phase).toBe("over");
  await check(p, s);
  await p.click("#debug");
  await p.click("#record");
  const log = JSON.parse(await p.inputValue("#json"));
  expect(log.actions.length).toBeGreaterThan(1);
  await p.click("#replay");
  await expect(p.locator("#notice")).toHaveText("Done");
  await p.keyboard.press("Escape");
  await p.click("#retry");
  await check(p, start(1, 12));
});
test("AI executes an extra turn and yields control exactly once", async ({
  page: p,
}) => {
  await p.goto("/?classic&seed=9&speed=0");
  let s = start(9);
  await match(p, choose(s));
  do {
    const m = choose(s);
    s = settle(submit(s, m.a, m.c).state).state;
  } while (s.actor);
  expect(s.turn).toBeGreaterThan(3);
  await check(p, s);
  await p.click("#debug");
  await p.getByText("Legal moves & events", { exact: true }).click();
  await expect(p.locator("#inspect")).toContainText("score");
  await p.click("#undo");
  await check(p, start(9));
});
test("damage feedback, wound threshold and motion parity across a cascade", async ({
  page: p,
}) => {
  for (const seed of [0, 5]) {
    await p.goto("/?classic&seed=" + seed + "&hp=5&delay=60000");
    const s = start(seed, 5),
      m = choose(s);
    // The initial HTML arena is replaced once board art has loaded.
    await check(p, s);
    await p.evaluate(() => {
      window.effects = [];
      new MutationObserver((list) => {
        for (const r of list) {
          if (r.type === "attributes")
            window.effects.push(r.target.dataset.state);
          if ([...r.addedNodes].some((el) => el.className === "damage"))
            window.effects.push("damage");
        }
      }).observe(document.querySelector("#arena"), {
        attributeFilter: ["data-state"],
        attributes: true,
        childList: true,
        subtree: true,
      });
    });
    await match(p, m);
    const end = settle(submit(s, m.a, m.c).state).state;
    await check(p, end);
    await expect(p.locator(".damage")).toHaveCount(0);
    const effects = await p.evaluate(() => window.effects);
    if (seed === 0)
      expect(effects).toEqual(
        expect.arrayContaining(["hit", "wounded", "damage"]),
      );
    else expect(effects).not.toContain("damage");
    await p.goto("/?classic&seed=" + seed + "&hp=5&speed=0&delay=60000");
    await match(p, m);
    await check(p, end);
    await expect(p.locator(".damage")).toHaveCount(0);
  }
});
test("reset interrupts falling pieces without restoring the previous board", async ({
  page: p,
}) => {
  await open(p);
  await p.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (document.querySelector(".damage")) {
        observer.disconnect();
        document.querySelector("#restart").click();
        document.querySelector("#quick").click();
      }
    });
    observer.observe(document.querySelector("#arena"), {
      childList: true,
      subtree: true,
    });
  });
  await match(p, choose(start()));
  await expect(p.locator(".life span")).toHaveText(["30 / 30", "20 / 20"]);
  const result = await board(p);
  await expect(p.locator(".damage")).toHaveCount(0);
  await expect(p.locator("#board")).toHaveAttribute("data-phase", "ready");
  expect(await board(p)).toBe(result);
});
test("a real deadlock announces one shuffle before handing over the same rewards", async ({
  page: p,
}) => {
  const seed = 1125,
    initial = start(seed, 40),
    expected = settle(submit(initial, 33, 34).state);
  expect(expected.events.filter((e) => e.type === "shuffle")).toHaveLength(1);
  await p.goto("/?classic&seed=1125&hp=40&delay=60000");
  await check(p, initial);
  await expect(p.locator(".shuffle-notice")).toHaveCount(0);
  await match(p, { a: 33, c: 34 });
  const notice = p.locator(".shuffle-notice");
  await expect(notice).toBeVisible({ timeout: 15000 });
  await expect(notice).toContainText("No matches available");
  await expect(notice).toContainText("Reshuffling");
  await expect(p.locator("#board")).toHaveAttribute("data-phase", "busy");
  await expect(notice).toHaveCount(0);
  await check(p, expected.state);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
  await p.click("#journal");
  await expect(
    p.locator("#entries li").filter({ hasText: "Board reshuffled" }),
  ).toHaveCount(1);
  await p.keyboard.press("Escape");
  await p.click("#debug");
  await p.click("#undo");
  await check(p, initial);
  await expect(p.locator("#entries")).toBeEmpty();
});

test("Hellfire needs five red mana and spends all five", async ({ page }) => {
  const { encounter, newHero } = await import("../src/progression.js");
  const state = encounter(newHero("Mara"), "demon", 2);
  state.actor = 1;
  await page.goto("/?seed=2&debug&speed=0&paused");
  const spell = page.locator("article").last().locator("[data-spell=fire]");
  for (const mana of [4, 5]) {
    state.fighters[1].R = mana;
    await page.fill("#json", JSON.stringify(state));
    await page.click("#load");
    await expect(page.locator("#notice")).toHaveText("Done");
    await expect(spell.locator("[data-mana=R]")).toHaveText("5");
    await expect(spell).toHaveAttribute("data-ready", String(mana === 5));
  }
  await page.click("#step");
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  await page.click("#export");
  const result = JSON.parse(await page.inputValue("#json"));
  expect(result.fighters[1].R).toBe(0);
  expect(result.fighters[0].statuses.burn).toBeTruthy();
});
