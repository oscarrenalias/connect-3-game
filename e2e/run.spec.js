import { practiceFight } from "../src/king-practice.js";
import { test, expect } from "@playwright/test";
import { decide, act, settle } from "../src/engine.js";
import {
  newRun,
  choices,
  enter,
  buy,
  checkpoint,
  proceed,
  invest,
} from "../src/run.js";
import { points } from "../src/progression.js";
const saved = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("gauntlet.v1")));
async function fight(p, s) {
  const cell = (i) => p.locator("#cells button").nth(i);
  while (s.phase === "ready") {
    const a = decide(s);
    if (!s.actor) {
      await expect(p.locator("#board")).toHaveAttribute(
        "data-turn",
        String(s.turn),
      );
      await expect(p.locator("#status")).toContainText("Your turn");
      if (a.spell) {
        await p
          .locator("article")
          .first()
          .locator("[data-spell=" + a.spell + "]")
          .click();
        if (a.target !== null) await cell(a.target * 8).click();
      } else {
        await cell(a.a).click();
        await cell(a.c).click();
      }
    }
    s = settle(act(s, a).state).state;
  }
  await expect(p.locator(".run-card h1")).toHaveText(
    s.winner ? "Defeat" : /Victory|King/,
  );
}
test("a real Hall departure, fight, reward, upgrade and resume", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  await p.goto("/?adventure&seed=90&speed=0&delay=0");
  await p.getByText("The Gauntlet", { exact: true }).click();
  await p.locator(".available").click();
  await expect(p.locator("#cells button")).toHaveCount(64);
  const r = await saved(p);
  await expect(p.locator(".eclipse-clock")).toHaveCount(0);
  await p.reload();
  await expect(p.locator("#cells button")).toHaveCount(64);
  expect((await saved(p)).battle).toEqual(r.battle);
  const board = await p.locator("#board").elementHandle();
  await fight(p, r.battle);
  expect(await board.evaluate((el) => el.isConnected)).toBe(true);
  await expect(p.locator("dialog.spoils[open]")).toBeVisible();
  const won = await saved(p);
  await expect(p.locator("progress")).toHaveAttribute(
    "value",
    String(won.hero.xp),
  );
  await expect(p.locator("progress")).toHaveAttribute("max", "40");
  await expect(p.locator(".earnings img")).toHaveCount(2);
  await expect(p.locator(".totals")).toContainText("Active relics · 0");
  await p.reload();
  await expect(p.locator("#board")).toHaveAttribute("data-phase", "over");
  expect((await saved(p)).hero).toEqual(won.hero);
  await expect(p.locator(".identity")).toContainText("Level up!");
  await p.getByLabel("Increase Vitality").click();
  await expect(p.locator(".health")).toContainText("/44 HP");
  await p.getByLabel("Decrease Vitality").click();
  await expect(p.locator(".health")).toContainText("/42 HP");
  await p.getByLabel("Increase Vitality").click();
  await p.getByText("Spellbook", { exact: true }).click();
  await p.getByLabel("Equip Sun Lance").selectOption("0");
  expect((await saved(p)).hero).toEqual(won.hero);
  await p.getByText("Confirm", { exact: true }).click();
  await expect(p.getByText("Character · Spend 2 pts")).toBeVisible();
  await p.reload();
  await expect(p.locator(".passed")).toHaveCount(1);
  expect((await saved(p)).hero.book[0]).toBe("lance");
  expect((await saved(p)).hero.stats.vitality).toBe(1);
});
function fixture(type) {
  const r = newRun(90);
  // This route must reproduce the bundled pre-M8 King save, including its stock and drops.
  delete r.living;
  while (r.cycle === 1) {
    while (points(r.hero))
      invest(r, r.hero.stats.vitality < 8 ? "vitality" : "might");
    const opts = choices(r);
    enter(r, opts[90 % opts.length].id);
    if (r.node.type === type) return r;
    if (r.phase === "Merchant")
      for (let i = 0; i < r.stock.length; i++) buy(r, i);
    if (r.phase === "fight") {
      let s = r.battle;
      while (s.phase === "ready") s = settle(act(s, decide(s)).state).state;
      checkpoint(r, s);
    }
    proceed(r);
  }
  throw Error("missing " + type);
}
async function resume(p, r) {
  await p.goto("/");
  await p.evaluate(
    (r) => localStorage.setItem("gauntlet.v1", JSON.stringify(r)),
    r,
  );
  await p.goto("/?run&speed=0&delay=0");
}
test("stock, camp recovery and a real final duel carry the build into the next ascent", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  const shop = fixture("Merchant");
  await resume(p, shop);
  const shopArt = await p.locator(".stop-art").elementHandle();
  await p.getByText(/^Buy/).first().click();
  await expect(p.getByText("Sold", { exact: true })).toBeDisabled();
  expect(await shopArt.evaluate((el) => el.isConnected)).toBe(true);
  await expect(p.locator(".treasure")).toHaveCount(shop.stock.length - 1);
  await p.reload();
  expect((await saved(p)).hero.relics).toContain(shop.stock[0]);
  await p.getByText("Leave shop").click();
  await expect(p.locator(".journey")).toBeVisible();
  const camp = fixture("Camp");
  camp.hp = 1;
  await resume(p, camp);
  await p.getByText(/^Rest ·/).click();
  await expect(p.locator(".journey")).toBeVisible();
  expect((await saved(p)).hp).toBeGreaterThan(1);
  const r = fixture("Boss");
  await resume(p, r);
  await expect(p.locator("#warning")).toContainText("Eclipse");
  await p.locator(".relic-list").click();
  await expect(p.locator(".treasure")).toHaveCount(r.hero.relics.length);
  await p.getByText("Close", { exact: true }).click();
  await fight(p, r.battle);
  if ((await saved(p)).hero.level > r.hero.level)
    await p.getByText("Decide later").click();
  else await p.getByText("Begin ascent 2").click();
  await expect(p.locator(".journey")).toContainText("Step 0");
  expect((await saved(p)).hero.relics).toEqual(r.hero.relics);
});
test("retry resets health and changes the board without paying a defeat", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  const r = fixture("Boss");
  r.hp = r.battle.fighters[0].hp = 1;
  await resume(p, r);
  await fight(p, r.battle);
  await p.getByText("Retry", { exact: true }).click();
  await expect(p.locator("#cells button")).toHaveCount(64);
  const next = await saved(p);
  expect(next.hero).toEqual(r.hero);
  expect(next.battle.board).not.toEqual(r.battle.board);
  expect(next.battle.fighters[0].hp).toBe(1);
  await p.locator("#restart").click();
  p.once("dialog", (d) => d.accept());
  await p.getByText("End run", { exact: true }).click();
  await expect(
    p.getByRole("button", { name: "Duel", exact: true }),
  ).toBeVisible();
  expect(await saved(p)).toBeNull();
});
test("an unreadable run offers explicit recovery", async ({ page: p }) => {
  await p.goto("/");
  await p.evaluate(() => localStorage.setItem("gauntlet.v1", "{"));
  await p.goto("/?run");
  p.once("dialog", (d) => d.accept());
  await p.getByText("Reset Gauntlet").click();
  await expect(p.locator(".available")).toHaveCount(1);
});
for (const hero of ["mara", "cael"])
  test(
    "isolated King practice plays to result and restarts for " + hero,
    async ({ page: p }) => {
      test.setTimeout(90000);
      const r = practiceFight(new URLSearchParams({ hero, practice: "king" }));
      if (hero === "mara") {
        const reached = fixture("Boss");
        expect(r.hero).toEqual(reached.hero);
        expect(r.battle).toEqual(reached.battle);
      }
      const original = fixture("Camp");
      await p.goto("/");
      await p.evaluate(
        (run) => localStorage.setItem("gauntlet.v1", JSON.stringify(run)),
        original,
      );
      await p.goto("/?practice=king&hero=" + hero + "&speed=0&delay=0");
      await expect(p.locator(".eclipse-clock")).toHaveAttribute(
        "data-remaining",
        "3",
      );
      await fight(p, r.battle);
      await expect(p.locator(".spoils")).toContainText(
        "Your saves are unchanged",
      );
      await p
        .getByText("Restart practice", { exact: true })
        .filter({ visible: true })
        .click();
      await expect(p.locator("#board")).toHaveAttribute("data-turn", "1");
      await p.locator("#restart").click();
      await p.getByText("Exit practice").click();
      await expect(p.getByText("The Gauntlet", { exact: true })).toBeVisible();
      expect(await saved(p)).toEqual(original);
      expect(
        await p.evaluate(() => localStorage.getItem("wardens-hall.v1")),
      ).toBeNull();
    },
  );
test("Gauntlet download, isolated replay, reset, invalid file and confirmed restore", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  const r = newRun(90);
  enter(r, "0-0");
  do {
    checkpoint(r, settle(act(r.battle, decide(r.battle)).state).state);
  } while (r.battle.actor);
  await p.goto("/");
  await p.evaluate(
    (run) => localStorage.setItem("gauntlet.v1", JSON.stringify(run)),
    r,
  );
  await p.goto("/?adventure=saves");
  const download = p.waitForEvent("download");
  await p.getByText("Download checkpoint").click();
  const path = await (await download).path();
  await p.getByText("Practice a copy").click();
  await expect(p.locator("#board")).toHaveAttribute(
    "data-turn",
    String(r.battle.turn),
  );
  const practice = () =>
    p.evaluate(() =>
      JSON.parse(sessionStorage.getItem("practice.gauntlet.v1")),
    );
  expect(await practice()).toEqual(r);
  await p.goto("/?practice=world&speed=0&delay=0");
  await fight(p, r.battle);
  await p.getByText("Decide later").click();
  await p.locator(".foot").getByText("Gauntlet saves").click();
  await expect(p.locator("#hall [role=status]")).toContainText("map");
  await p.getByText("Practice start").click();
  await p.getByText("Practice a copy").click();
  await expect(p.locator("#board")).toHaveAttribute(
    "data-turn",
    String(r.battle.turn),
  );
  await p.reload();
  await expect(p.locator("#board")).toHaveAttribute(
    "data-turn",
    String(r.battle.turn),
  );
  expect(await practice()).toEqual(r);
  await p.locator("#restart").click();
  p.once("dialog", (d) => d.accept());
  await p.getByText("Reset practice").click();
  await expect(p.locator("#settings")).not.toBeVisible();
  await expect(p.locator("#board")).toHaveAttribute(
    "data-turn",
    String(r.battle.turn),
  );
  expect(await saved(p)).toEqual(r);
  const other = newRun(7);
  await p.evaluate(
    (run) => localStorage.setItem("gauntlet.v1", JSON.stringify(run)),
    other,
  );
  await p.goto("/?adventure=saves");
  await p.getByLabel("Gauntlet JSON").fill(JSON.stringify({ ...r, cycle: -1 }));
  const replace = p.getByText("Replace active run");
  await replace.click();
  await expect(p.locator("#hall [role=alert]")).toContainText("valid");
  expect(await saved(p)).toEqual(other);
  await p.getByLabel("Open checkpoint").setInputFiles(path);
  await expect(p.locator("#hall [role=status]")).toContainText(
    "Turn " + r.battle.turn,
  );
  p.once("dialog", (d) => d.dismiss());
  await replace.click();
  expect(await saved(p)).toEqual(other);
  p.once("dialog", (d) => d.accept());
  await replace.click();
  await expect(p.locator("#board")).toHaveAttribute(
    "data-turn",
    String(r.battle.turn),
  );
  expect(await saved(p)).toEqual(r);
});
test("Gauntlet casts a live spell against the selected row and resumes the exact result", async ({
  page: p,
}) => {
  const r = newRun(90);
  enter(r, "0-0");
  Object.assign(r.battle.fighters[0], { R: 6, Y: 3 });
  const expected = settle(
    act(r.battle, { spell: "judgment", target: 3 }).state,
  ).state;
  await p.goto("/");
  await p.evaluate(
    (run) => localStorage.setItem("gauntlet.v1", JSON.stringify(run)),
    r,
  );
  await p.goto("/?run&delay=60000");
  await p.locator('[data-spell="judgment"]').first().click();
  await p.locator("#cells button").nth(24).click();
  await expect(p.locator('.combat-art[data-effect="row"]')).toBeVisible();
  await expect
    .poll(
      async () => {
        const run = await saved(p);
        return run.battle ?? run.finalBoard;
      },
      { timeout: 15000 },
    )
    .toEqual(expected);
  await p.reload();
  await expect(p.locator(".combat-art")).toBeHidden();
  await expect(p.locator("#cells button")).toHaveCount(64);
  expect((await saved(p)).battle ?? (await saved(p)).finalBoard).toEqual(
    expected,
  );
});
