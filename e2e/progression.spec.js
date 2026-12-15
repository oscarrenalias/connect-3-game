import { test, expect } from "@playwright/test";
import { spells } from "../src/abilities.js";
import { encounter, newHero } from "../src/progression.js";
const button = (p, name) => p.getByRole("button", { name, exact: true });
async function create(p, seed) {
  await p.goto("/?adventure&speed=0&delay=0&seed=" + seed);
  await button(p, "New character").click();
  await p.getByLabel("Character name").fill("Elena");
  await button(p, "Begin adventure").click();
  await expect(p.locator(".foe")).toHaveCount(5);
}
async function swap(p, a, c) {
  for (const i of [a, c]) await p.locator("#cells button").nth(i).click();
}
async function load(p, hero, seed, delay = 60000) {
  await p.goto("/?adventure&speed=0&seed=" + seed + "&delay=" + delay);
  await button(p, "Manage save").click();
  await p
    .getByLabel("Save JSON")
    .fill(JSON.stringify({ version: 1, hero, battle: null }));
  await button(p, "Import").click();
  await button(p, "Continue").click();
}
test("create, resume, win, spend, equip and protect progress from standalone play", async ({
  page: p,
}) => {
  await create(p, 48);
  await p.locator(".warden").click();
  await swap(p, 12, 20);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
  const tiles = () =>
    p
      .locator("#cells button")
      .evaluateAll((bs) => bs.map((b) => b.dataset.tile).join(""));
  const before = await tiles();
  await button(p, "Menu").click();
  await p.getByText("Duel snapshot", { exact: true }).click();
  await expect(p.getByLabel("Duel snapshot")).toHaveValue(/"version":5/);
  await button(p, "Save and exit").click();
  await expect(p.locator("#hall")).toContainText("In battle");
  await button(p, "Continue").click();
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await tiles()).toBe(before);
  await swap(p, 59, 60);
  await expect(p.locator(".victory")).toBeVisible();
  for (const text of [
    "3 matched + 30 bonus",
    "2 matched + 10 bonus",
    "3 / 40 XP",
    "Bloodstone",
    "Sun Lance",
    "3 points available",
    "Damage dealt32",
  ])
    await expect(p.locator(".outcome")).toContainText(text);
  await button(p, "Character").click();
  await p.locator(".increase").first().click();
  await expect(p.locator(".library")).toContainText(
    "2 unspent points · 44 maximum HP",
  );
  await button(p, "Relics").click();
  await p.locator(".entry").first().click();
  await button(p, "Spellbook").click();
  await p.locator(".entry").filter({ hasText: "Sun Lance" }).click();
  await button(p, "Main menu").click();
  await button(p, "Manage save").click();
  const json = p.getByLabel("Save JSON");
  const value = await json.inputValue();
  expect(JSON.parse(value).hero).toMatchObject({
    level: 2,
    gold: 12,
    wins: 1,
    relics: ["blood"],
    stats: { vitality: 1 },
  });
  const file = p.waitForEvent("download");
  await button(p, "Download").click();
  expect((await file).suggestedFilename()).toBe("wardens-hall.json");
  await json.fill("");
  await p.locator("#hall input").setInputFiles(await (await file).path());
  await expect(json).toHaveValue(value);
  await json.fill("{}");
  await button(p, "Import").click();
  await expect(p.locator("#hall [role=alert]")).toContainText("Invalid save");
  await button(p, "Back").click();
  await button(p, "Standalone duel").click();
  await expect(p.locator("#debug")).toBeVisible();
  await p.goto("/?adventure=home");
  await button(p, "Continue").click();
  await p.locator(".warden").click();
  await expect(p.locator("article").first()).toContainText("Elena");
  await expect(p.locator("article").first()).toContainText("44 / 44");
  await expect(p.locator("[data-spell=lance]")).toHaveCount(1);
  await p.locator(".trinkets button").first().click();
  await expect(p.locator("#detail")).toContainText("Heal 2 HP");
});
test("poison, defeat retains matches, rematch starts fresh, reload cannot pay twice", async ({
  page: p,
}) => {
  await create(p, 2);
  await p.locator(".witch").click();
  for (const [turn, a, c] of [
    [1, 38, 46],
    [3, 26, 27],
    [5],
    [7, 24, 25],
    [11, 34, 35],
    [13, 38, 39],
    [15, 5, 13],
    [17, 26, 34],
    [19, 24, 25],
  ]) {
    await expect(p.locator("#board")).toHaveAttribute(
      "data-turn",
      String(turn),
    );
    if (turn === 3) {
      const drop = p.locator("[data-status=poison]");
      await expect(drop).toHaveAccessibleName("Poison, 3 turns remaining");
      await expect(drop.locator("img")).toHaveAttribute(
        "src",
        "./art/mark-poison.webp",
      );
      await drop.click();
      await expect(drop.getByRole("tooltip")).toContainText("2 damage");
      await drop.click();
    }
    if (turn === 5)
      await expect(p.locator("[data-status=poison] b")).toHaveText("2");
    if (a === undefined) {
      await p.locator("article").first().locator("[data-spell=aegis]").click();
    } else await swap(p, a, c);
  }
  await expect(p.locator(".defeat")).toBeVisible();
  await expect(p.locator(".loot")).toHaveCount(0);
  await expect(p.locator(".outcome")).toContainText("6 / 30 XP · 3 gold");
  await button(p, "Rematch").click();
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "1");
  await p.reload();
  await button(p, "Menu").click();
  p.once("dialog", (d) => d.accept());
  await button(p, "Abandon").click();
  await expect(p.locator(".lineup")).toBeVisible();
  await expect(p.locator("#hall")).toContainText("6 / 30 XP · 3 gold");
});
test("relic spell, two slots, personal counter, active battle reload and cast", async ({
  page: p,
}) => {
  const h = newHero("Elena");
  h.wins = 4;
  h.collection = ["ash", "time", "seal", "dawn"];
  await load(p, h, 5);
  await button(p, "Character").click();
  await button(p, "Relics").click();
  for (const name of ["Grimoire", "Hourglass"])
    await p.locator(".entry").filter({ hasText: name }).click();
  await button(p, "Encounters").click();
  await p.locator(".revenant").click();
  await expect(
    p.locator("article").first().locator(".book button"),
  ).toHaveCount(5);
  await swap(p, 43, 44);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
  await p.goto("/?adventure=battle&speed=0&delay=0");
  await expect(p.locator("[data-spell=ash]")).toHaveClass(/charged/);
  await p.locator("[data-spell=ash]").click();

  await p.locator("#journal").click();
  await expect(p.locator("#entries")).toContainText("Ashfall");
});
test("corrupt save recovery and unlocked spell damage", async ({ page: p }) => {
  await p.goto("/?adventure=home");
  await p.evaluate(() => localStorage.setItem("wardens-hall.v1", "invalid"));
  await p.reload();
  await expect(p.locator("#hall")).toContainText("Cannot read local save");
  const h = newHero("Elena");
  h.level = 2;
  h.book[0] = "lance";
  h.wins = 2;
  h.relics = h.collection = ["time", "dawn"];
  p.once("dialog", (d) => d.accept());
  await load(p, h, 2, 0);
  await p.locator(".warden").click();
  await swap(p, 12, 13);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "3");
  await expect(p.locator(".trinkets button").last().locator("b")).toHaveText(
    "2",
  );
  await expect(p.locator("[data-status=aegis]")).toBeVisible();
  await p.locator("[data-spell=lance]").click();

  await p.locator("#journal").click();
  await expect(p.locator("#entries")).toContainText("The Warden -9 HP");
});
test("sandbox snapshots exercise advanced spell casts, relics, counters and enemy effects", async ({
  page: p,
}) => {
  await p.goto("/?duel&speed=0&delay=60000");
  const h = newHero("Elena");
  h.level = 12;
  h.wins = 2;
  h.book = ["benediction", "radiance", "tempest", "lance"];
  async function open(state) {
    await p.locator("#debug").click();
    await p.locator("#json").fill(JSON.stringify(state));
    await p.locator("#load").click();
    await expect(p.locator("#notice")).toHaveText("Done");
    await p.keyboard.press("Escape");
  }
  for (const spell of h.book.slice(0, 3)) {
    const s = encounter(h, "demon", 5);
    Object.assign(
      s.fighters[0],
      { hp: 20, statuses: { burn: 1 } },
      spells[spell].cost,
    );
    await open(s);
    await p.locator('[data-spell="' + spell + '"]').click();

    await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
    if (spell === "benediction")
      await expect(p.locator(".life span").first()).toHaveText("25 / 62");
    if (spell === "radiance")
      await expect(p.locator(".life span").first()).toHaveText("20 / 62");
    if (spell === "tempest")
      await expect(p.locator("#status")).toContainText("Extra turn");
  }
  for (const [items, hp, loss] of [
    [["blood", "crown"], 22, 7],
    [["ember", "seal"], 23, 4],
  ]) {
    h.relics = h.collection = items;
    const s = encounter(h, "warden", 129);
    s.fighters[0].hp = 20;
    await open(s);
    await swap(p, 34, 42);
    await expect(p.locator(".life span")).toHaveText([
      hp + " / 62",
      54 - loss + " / 54",
    ]);
  }
  h.relics = h.collection = ["inferno", "deep"];
  for (const [i, a, c] of [
    [0, 43, 44],
    [1, 28, 29],
  ]) {
    await open(encounter(h, "warden", 5));
    await swap(p, a, c);
    await expect(p.locator(".stat").nth(i)).toHaveText("6");
  }
  h.relics = h.collection = ["saint"];
  const final = encounter(h, "warden", 129);
  final.fighters[0].hp = 1;
  final.actor = 1;
  await open(final);
  await p.locator("#debug").click();
  await p.locator("#step").click();
  await expect(p.locator(".trinkets b").first()).toHaveText("✓");
  await expect(p.locator(".life span").first()).toHaveText("1 / 62");
});
test("Revenant spends six blue, an ordinary skull line pierces Spikes and both guards stay on cooldown", async ({
  page: p,
}) => {
  await create(p, 17);
  await p.locator(".revenant").click();
  const spikes = p.locator("[data-spell=iron_spikes]"),
    guard = p.locator("[data-spell=bulwark]");
  await expect(spikes).toHaveAccessibleName(
    /6 Water.*Gain 2 shield.*Need more mana/,
  );
  await expect(guard).toHaveAccessibleName(/6 Water \+ 6 Earth/);
  await swap(p, 1, 2);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "3");
  await expect(spikes).toHaveClass(/charged/);
  await swap(p, 5, 6);
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "5");
  await expect(p.locator("[data-status=aegis] b")).toHaveText("2");
  await expect(
    p.locator("article").last().locator(".resources .stat").nth(1),
  ).toHaveText("0");
  await expect(p.locator(".life span").last()).toHaveText("43 / 46");
  await p.reload();
  await guard.click();
  await expect(p.locator("#spell-tip")).toContainText(
    "Guard cooldown · 2 actions left",
  );
  await swap(p, 19, 27);
  // Seed 17 grants the Revenant a retained turn. Both actions count.
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "8");
  await expect(p.locator(".life span")).toHaveText(["38 / 40", "42 / 46"]);
  await expect(p.locator("[data-status=aegis]")).toHaveCount(0);
  for (const b of [spikes, guard])
    await expect(b).toHaveAccessibleName(/Need more mana/);
});
test("equip a victory reward immediately and keep it through reload", async ({
  page: p,
}) => {
  await create(p, 48);
  await p.locator(".warden").click();
  await swap(p, 12, 20);
  await swap(p, 59, 60);
  await expect(p.locator(".loot")).toContainText("Collected · Not equipped");
  await expect(p.locator(".loot img")).toHaveAttribute(
    "src",
    "./art/mark-blood.webp",
  );
  await button(p, "Equip now").click();
  await expect(p.locator(".loot")).toContainText(
    "Equipped for your next battle",
  );
  await button(p, "Rematch").click();
  const badge = p.locator(".trinkets img");
  await expect(badge).toBeVisible();
  await p.reload();
  await expect(badge).toHaveAttribute("src", "./art/mark-blood.webp");
  await badge.click();
  await expect(p.locator("#detail")).toContainText("Heal 2 HP");
});
test("a full pair requires a slot choice before replacing a relic", async ({
  page: p,
}) => {
  const h = newHero("Elena");
  h.wins = 2;
  h.relics = h.collection = ["seal", "time"];
  await load(p, h, 48, 0);
  await p.locator(".warden").click();
  await swap(p, 12, 20);
  await swap(p, 59, 60);
  await button(p, "Choose a slot").click();
  const slots = p.locator(".pair").first().locator("button");
  await expect(slots.locator("img")).toHaveCount(2);
  await expect(slots.last().locator("img")).toHaveAttribute(
    "src",
    "./art/mark-time.webp",
  );
  await slots.last().click();
  await p
    .locator(".entry")
    .filter({ hasText: "Equip", hasNotText: "Unequip" })
    .first()
    .click();
  await expect(slots.first().locator("img")).toHaveAttribute(
    "src",
    "./art/mark-seal.webp",
  );
  await expect(slots.last().locator("img")).not.toHaveAttribute(
    "src",
    "./art/mark-time.webp",
  );
});
