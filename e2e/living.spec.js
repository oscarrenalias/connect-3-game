import { test, expect } from "@playwright/test";
import { buildWorld, readWorld } from "../src/world.js";
import { act, decide, settle } from "../src/engine.js";
import { host, offer } from "../src/run.js";
import { signatures } from "../src/living.js";
test.use({ viewport: { width: 390, height: 760 }, hasTouch: true });
const world = (seed, id, plus = 0, relics = []) =>
  buildWorld({
    seed,
    id,
    plus,
    hero: "mara",
    mode: "standard",
    level: 8,
    gold: 100,
    relics,
  });
async function launch(p, r, query = "delay=0") {
  await p.goto("/");
  await p.evaluate(
    (run) => localStorage.setItem("gauntlet.v1", JSON.stringify(run)),
    readWorld(JSON.stringify(r)),
  );
  await p.goto("/?run&" + query);
}
const saved = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("gauntlet.v1")));
for (const [seed, id, foe] of [
  [91, "4-1", 15],
  [92, "5-0", 16],
  [90, "12-1", 17],
  [97, "16-0", 18],
  [98, "16-0", 19],
]) {
  test(
    host[foe][0] + " triggers and resets its portrait clock",
    async ({ page: p }) => {
      test.setTimeout(60000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const r = world(seed, id),
        s = r.battle,
        e = s.fighters[1];
      s.actor = 1;
      e.clock = 1;
      const expected = settle(act(s, decide(s)).state).state;
      expect(expected.actor).toBe(0);
      await launch(p, r);
      await expect(p.locator("article h3").last()).toHaveText(host[foe][0]);
      if (e.trait) await expect(p.locator(".elite-trait")).toHaveText(e.trait);
      await expect(p.locator(".eclipse-strike")).toContainText(
        signatures[foe][0],
        { timeout: 20000 },
      );
      await expect(p.locator(".eclipse-clock")).toHaveAttribute(
        "data-remaining",
        "3",
        { timeout: 15000 },
      );
      await expect
        .poll(async () => (await saved(p)).battle.turn)
        .toBe(expected.turn);
      expect((await saved(p)).battle).toEqual(expected);
      await p.reload();
      await expect(p.locator(".eclipse-clock")).toBeInViewport();
      await expect(p.locator("[data-hazard]")).toHaveCount(
        expected.fighters[1].marks?.length ?? 0,
      );
      expect(errors).toEqual([]);
    },
  );
}
// Both bosses earn another move on each side of the player's swap.
// Advance the AI delay explicitly so we can inspect each retained move.
for (const [seed, special, counter, swap] of [
  [95, "Rime", "clock", [9, 10]],
  [111, "Eclipse", "eclipse", [18, 19]],
]) {
  test(special + " counts only enemy handoffs", async ({ page: p }) => {
    const r = world(seed, "16-0");
    r.battle.actor = 1;
    r.battle.fighters[1][counter] = 2;
    await p.clock.install();
    await launch(p, r, "speed=0&delay=60000");
    const badge = p.locator(".eclipse-clock");
    const hits = p.locator("#entries li").filter({ hasText: special + " ·" });
    await expect(badge).toHaveAttribute("data-remaining", "2");

    async function check(remaining, fired = false) {
      await expect(badge).toHaveAttribute("data-remaining", String(remaining));
      const timing =
        "after " + remaining + " enemy turn" + (remaining === 1 ? "" : "s");
      await expect(p.locator("#warning")).toContainText(timing);
      await expect(badge).toHaveAccessibleName(
        new RegExp(timing + ".*Bonus moves don’t count"),
      );
      await expect(hits).toHaveCount(fired ? 1 : 0);
    }

    async function bonus(remaining) {
      await p.clock.fastForward(60000);
      await expect(p.locator("#status")).toContainText("Extra turn");
      await check(remaining);
    }
    async function handoff() {
      await p.clock.fastForward(60000);
      await expect(p.locator("#status")).toHaveText("Your turn");
    }

    await bonus(2);
    await handoff();
    await check(1);
    for (const cell of swap) await p.locator("#cells button").nth(cell).tap();
    await expect(p.locator("#board")).toHaveAttribute("data-actor", "1");
    await check(1);
    await bonus(1);
    await handoff();
    await check(3, true);
  });
}
test("every camp choice settles once through reload and rest", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  for (const [seed, id] of [
    [90, "6-1"],
    [90, "10-0"],
    [91, "10-0"],
  ]) {
    const r = world(seed, id),
      o = offer(r);
    await launch(p, r);
    await expect(p.locator(".crossroads")).toContainText(o.name);
    await p.locator(".crossroads button").first().tap();
    await expect(p.locator(".crossroads button")).toHaveCount(0);
    await expect(p.locator(".crossroads")).toContainText(/activated|gold/);
    const after = await saved(p);
    if (o.id) expect(after.hero.relics).toContain(o.id);
    else expect([-10, 40]).toContain(after.hero.gold - 100);
    await p.reload();
    await expect(p.locator(".crossroads")).toHaveText(after.deal);
    await p.getByText(/^Rest ·/).tap();
    await expect(p.locator(".journey")).toBeVisible();
    expect((await saved(p)).hero).toEqual(after.hero);
  }
});
test("Playtest chooses the seeded boss with ascent traits and paired relics", async ({
  page: p,
}) => {
  await p.goto("/?adventure=practice");
  await p.getByLabel("Seed", { exact: true }).fill("92");
  await p.getByLabel("Run +").fill("2");
  await expect(
    p.locator("select[name=destination] option:checked"),
  ).toContainText("Frost Sovereign");
  await p.getByText("Starting relics").tap();
  for (const id of ["moon", "dawn"])
    await p.locator('[name=relic][value="' + id + '"]').check();
  await p.getByText("Start practice", { exact: true }).tap();
  await expect(p.locator("#warning")).toContainText("Rime");
  await expect(p.locator(".elite-trait")).toBeVisible();
  await expect(p.locator("[data-hazard=Frozen]")).toHaveCount(5);
  expect(
    await p.evaluate(
      () =>
        JSON.parse(sessionStorage.getItem("practice.gauntlet.v1")).battle
          .fighters[0].B,
    ),
  ).toBe(4);
  for (const badge of [".elite-trait", ".eclipse-clock"]) {
    await p.locator(badge).tap();
    const info = p.getByRole("dialog", { name: "Enemy mechanics" });
    await expect(info).toContainText("Ice locks swaps");
    await expect(info).toContainText("Explosive");
    await expect(p.locator(".run-panel")).toHaveCount(1);
    await info.getByText("Return to battle").tap();
  }
  await p.locator(".relic-list").tap();
  await expect(p.locator(".treasure")).toHaveCount(2);
  await expect(p.getByText(/Begin with 2 blue/)).toBeVisible();
});
test("the six regional foes load their portraits and distinct spell bars", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  for (const [seed, id] of [
    [92, "5-2"],
    [92, "9-1"],
    [92, "14-0"],
    [92, "13-0"],
    [90, "15-0"],
    [91, "5-1"],
  ]) {
    const r = world(seed, id);
    await launch(p, r);
    await expect(p.locator("article h3").last()).toHaveText(host[r.foe][0]);
    await expect(
      p.locator("article").last().locator("[data-spell]"),
    ).toHaveCount(host[r.foe].length - 1);
    await expect
      .poll(() =>
        p.evaluate(
          (foe) =>
            [...document.images].some(
              (x) =>
                x.src.endsWith("host-" + foe + ".webp") && x.naturalWidth > 0,
            ),
          r.foe,
        ),
      )
      .toBe(true);
  }
});
