import { test, expect } from "@playwright/test";
import { start, decide, act, settle } from "../src/engine.js";
import { equip, spells } from "../src/abilities.js";
test.use({ hasTouch: true });
const cell = (p, i) => p.locator("#cells button").nth(i);
const button = (p, id) => p.locator('[data-spell="' + id + '"]');
async function load(p, s, query = "speed=0&delay=60000") {
  await p.goto("/?seed=2&debug&" + query);
  await p.fill("#json", JSON.stringify(s));
  await p.click("#load");
  await expect(p.locator("#notice")).toHaveText("Done");
  await p.keyboard.press("Escape");
}
async function check(p, s) {
  await expect(p.locator("#board")).toHaveAttribute("data-phase", s.phase);
  await expect(p.locator("#board")).toHaveAttribute(
    "data-actor",
    String(s.actor),
  );
  await expect(p.locator("#board")).toHaveAttribute(
    "data-turn",
    String(s.turn),
  );
  await expect(p.locator(".life span")).toHaveText(
    s.fighters.map((f) => f.hp + " / " + f.max),
  );
  await expect(p.locator(".stat")).toHaveText(
    s.fighters.flatMap((f) => [..."RBGYPC"].map((t) => String(f[t]))),
  );
  expect(
    await p
      .locator("#cells button")
      .evaluateAll((bs) => bs.map((b) => b.dataset.tile)),
  ).toEqual(s.board);
}
async function exported(p, button = "#export") {
  if (!(await p.locator("#panel").isVisible())) await p.click("#debug");
  await p.click(button);
  return JSON.parse(await p.inputValue("#json"));
}
for (const spell of ["smite", "aegis", "lay_hands", "judgment"]) {
  test("Mara · " + spell, async ({ page: p, browser }) => {
    const row = spell === "judgment",
      s = equip(start(row ? 0 : 2, 40));
    Object.assign(s.fighters[0], spells[spell].cost);
    if (row || spell === "lay_hands") s.fighters[0].statuses.grave_toll = 1;
    if (spell === "lay_hands") s.fighters[0].hp = 38;
    if (spell === "smite") s.fighters[1].hp = 5;
    if (row) await p.setViewportSize({ width: 390, height: 844 });
    await load(p, s);
    const b = button(p, spell);
    await expect(b).toHaveClass(/charged/);
    if (row) {
      await b.tap();
      await expect(p.locator("#detail")).toContainText("Select a row");
      await p.keyboard.press("Escape");
      expect(await exported(p)).toEqual(s);
      await p.keyboard.press("Escape");
      await b.tap();
      await cell(p, 33).tap();
    } else {
      await b.focus();
      await expect(p.locator("#spell-tip")).toContainText(
        spells[spell].description,
      );
      await expect(b).toBeFocused();
      await p.keyboard.press("Enter");
    }
    const action = { spell, target: row ? 4 : null };
    const end = settle(act(s, action).state).state;
    await check(p, end);
    if (row) await expect(p.locator("#status")).toContainText("Extra turn");
    if (spell === "aegis")
      await expect(p.locator("[data-status=aegis]")).toHaveAccessibleName(
        "Aegis, 5 shield remaining",
      );
    if (spell === "smite")
      await expect(p.locator("#status")).toHaveText("Victory");
    await expect(p.locator("#warning")).toBeEmpty();
    expect(await exported(p)).toEqual(end);
    if (row) {
      const log = await exported(p, "#record");
      expect(log.actions[0]).toMatchObject({ ...action, actor: 0 });
      const other = await browser.newPage();
      try {
        await load(other, log);
        await check(other, end);
      } finally {
        await other.close();
      }
    }
  });
}
for (const spell of ["ruin", "siphon", "kindle", "grave_toll"]) {
  test("Warden · " + spell, async ({ page: p }) => {
    const s = equip(start(2, 40));
    s.actor = 1;
    Object.assign(s.fighters[1], spells[spell].cost, { hp: 30 });
    if (spell === "siphon") s.fighters[0].statuses.aegis = 1;
    if (spell === "ruin") s.fighters[0].hp = 20;
    const action = decide(s);
    expect(action.spell).toBe(spell);
    await load(p, s, "delay=950");
    await expect(button(p, spell)).toHaveClass(/casting/);
    await expect(p.locator("#detail")).toContainText(spells[spell].name);
    if (spell === "kindle")
      await expect(cell(p, action.target)).toHaveClass(/ai-target/);
    await cell(p, 0).click();
    await expect(cell(p, 0)).not.toHaveClass(/selected/);
    await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
    const end = settle(act(s, action).state).state;
    expect(await exported(p)).toEqual(end);
    await check(p, end);
    if (spell === "grave_toll")
      await expect(p.locator("#warning")).toContainText("Match yellow");
    if (spell === "kindle")
      await expect(p.locator("#status")).toContainText("Extra turn");
  });
}
test("edit a trial opponent, resume a paid cast and reject corrupt data", async ({
  page: p,
}) => {
  await p.goto("/?seed=2&paused&speed=0");
  await button(p, "smite").click();
  await expect(p.locator("#spell-tip")).toContainText("Need more mana");
  await expect(p.locator("#cast,#cancel")).toHaveCount(0);
  await p.click("#debug");
  await p.selectOption("#enemy", "sentinel");
  await p.fill("#f0Y", "6");
  await p.fill("#f1shield", "3");
  await p.click("#apply");
  await p.click("#step");
  await expect(p.locator("article").last().locator(".book button")).toHaveCount(
    2,
  );
  await p.keyboard.press("Escape");
  await button(p, "smite").first().click();
  const paid = await exported(p);
  expect(paid.pending.spell).toBe("smite");
  expect(paid.fighters[0].Y).toBe(0);
  await p.fill(
    "#json",
    JSON.stringify({ ...paid, pending: { spell: "invalid" } }),
  );
  await p.click("#load");
  await expect(p.locator("#notice")).toContainText("Invalid");
  await load(p, paid);
  await check(p, settle(paid).state);
  await expect(p.locator(".life span").last()).toHaveText("38 / 40");
});
test("default duel reaches a result with real mana collection, casts and restart", async ({
  page: p,
}) => {
  await p.goto("/?seed=2&speed=0&delay=60000");
  let s = equip(start(2, 40));
  await check(p, s);
  await p.click("#restart");
  await p.click("#quick");
  await expect(p.locator(".life span")).toHaveText(["30 / 30", "30 / 30"]);
  await p.click("#restart");
  await p.click("#full");
  await expect(p.locator(".life span")).toHaveText(["40 / 40", "40 / 40"]);
  await p.goto("/?seed=2&speed=0&delay=150");
  let casts = 0;
  while (s.phase === "ready") {
    const a = decide(s);
    if (!s.actor) {
      await expect(p.locator("#status")).toContainText("Your turn");
      if (a.spell) {
        casts++;
        await button(p, a.spell).click();
        if (a.target !== null) await cell(p, a.target * 8).click();
      } else {
        await cell(p, a.a).click();
        await cell(p, a.c).click();
      }
    } else if (a.spell) casts++;
    s = settle(act(s, a).state).state;
  }
  expect(casts).toBeGreaterThan(2);
  await check(p, s);
  await p.click("#retry");
  await check(p, equip(start(2, 40)));
});
test("keyboard Judgment triggers Ember and pays Grave Toll despite removing yellow", async ({
  page: p,
}) => {
  const s = equip(start(1, 40));
  Object.assign(s.fighters[0], { statuses: { grave_toll: 1 }, R: 6, Y: 3 });
  await load(p, s);
  await button(p, "judgment").press("Enter");
  for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowDown");
  await expect(cell(p, 24)).toBeFocused();
  await expect(p.locator("#cells .aim")).toHaveCount(8);
  await p.keyboard.press("Enter");
  await expect(p.locator(".life span")).toHaveText(["32 / 40", "32 / 40"]);
  await expect(p.locator("#status")).toHaveText("Warden’s turn");
  await p.click("#journal");
  await expect(p.locator("#entries")).toContainText("Ember Skull");
  await expect(p.locator("#entries")).toContainText("Grave Toll");
  await p.keyboard.press("Escape");
  await p.click("#debug");
  await p.click("#undo");
  expect(await exported(p)).toEqual(s);
});
test("portrait badge pulses on application and supports mouse and keyboard inspection", async ({
  page: p,
}) => {
  const s = equip(start(2, 40));
  Object.assign(s.fighters[0], spells.aegis.cost);
  await load(p, s, "delay=60000");
  await button(p, "aegis").click();
  const badge = p.locator(".badge.buff"),
    tip = badge.getByRole("tooltip");
  await expect(badge).toBeVisible();
  expect(await badge.evaluate((el) => el.getAnimations().length)).toBe(1);
  const portrait = await p.locator(".face").first().boundingBox(),
    rect = await badge.boundingBox();
  expect(rect.y).toBeGreaterThan(portrait.y);
  expect(rect.y + rect.height).toBeLessThanOrEqual(
    portrait.y + portrait.height + 1,
  );
  await badge.hover();
  await expect(tip).toContainText("Absorbs damage");
  await p.mouse.move(1, 1);
  await badge.press("Enter");
  await expect(tip).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
});

test("mouse on a touch laptop inspects both books and casts in one click", async ({
  page: p,
}) => {
  const s = equip(start(2, 40));
  s.fighters[0].Y = 6;
  s.fighters[1].statuses.aegis = 2;
  await load(p, s);
  const tip = p.locator("#spell-tip"),
    smite = button(p, "smite").first();
  await expect(p.locator(".book [title], #cast, #cancel")).toHaveCount(0);
  const enemy = p.locator(".book").last().locator("[data-spell]").first();
  await enemy.hover();
  await expect(tip).toContainText("Enemy spell");
  await enemy.click();
  await button(p, "aegis").first().hover();
  await expect(tip.locator(".short")).toHaveCount(2);
  await expect(tip).toContainText("Need more mana");
  await smite.hover();
  await expect(tip).toContainText("Smite · Attack");
  await expect(tip).toContainText("6 Air");
  await expect(tip).toContainText("HP lost: 3");
  await expect(tip).toContainText("Click to cast");
  await check(p, s);
  await smite.click();
  await expect(tip).toBeHidden();
  await expect(p.locator(".life span").last()).toHaveText("37 / 40");
});

for (const reduced of [false, true])
  test(
    "ready shimmer follows motion preference · reduced " + reduced,
    async ({ page: p }) => {
      await p.emulateMedia({
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      const s = equip(start(2, 40));
      s.fighters[0].Y = 3;
      await load(p, s, "delay=60000");
      const smite = button(p, "smite").first();
      await expect(smite).toHaveAttribute("data-ready", "false");
      await smite.evaluate((b) => {
        const observer = new MutationObserver(() => {
          if (b.dataset.ready === "true") {
            b.dataset.shimmer = String(
              b
                .getAnimations()
                .some((a) => a.effect.getTiming().duration === 540),
            );
            observer.disconnect();
          }
        });
        observer.observe(b, {
          attributes: true,
          attributeFilter: ["data-ready"],
        });
      });
      await cell(p, 12).click();
      await cell(p, 13).click();
      await expect(smite).toHaveAttribute("data-shimmer", String(!reduced));
      await expect(smite).toHaveClass(/charged/);
    },
  );
