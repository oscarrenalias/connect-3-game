import { newRun, enter } from "../src/run.js";
import { encounter } from "../src/progression.js";
import { newHero } from "../src/progression.js";
import { test, expect } from "@playwright/test";
import sharp from "sharp";
import { equip, spells } from "../src/abilities.js";
import { start } from "../src/engine.js";
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
});
async function open(p, s, query = "delay=60000") {
  await p.goto("/?seed=2&debug&" + query);
  await p.fill("#json", JSON.stringify(s));
  await p.click("#load");
  await expect(p.locator("#notice")).toHaveText("Done");
  await p.keyboard.press("Escape");
  await expect(p.locator("#panel")).not.toBeVisible();
}
test("mobile portraits, all counters and spell costs paint without background images", async ({
  page: p,
}, info) => {
  const s = equip(start(2, 40));
  Object.assign(s.fighters[0], { hp: 16, R: 10, B: 6, G: 3, Y: 0, P: 6, C: 9 });
  s.fighters[1].hp = 32;
  await open(p, s);
  await p.addStyleTag({
    content: "#arena .face,#arena .icon {background-image:none!important}",
  });
  await expect(p.locator(".face img")).toHaveCount(2);
  await expect(p.locator(".stat img:visible")).toHaveCount(10);
  const gold = p.locator(".battle-gold");
  await expect(gold).toHaveText("9");
  await expect(gold.locator("img")).toHaveAccessibleName("Gold");
  for (const panel of await p.locator("article").all()) {
    const icons = panel.locator(".stat img:visible");
    await expect(icons).toHaveCount(5);
    expect(
      new Set(
        await icons.evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect().top),
        ),
      ).size,
    ).toBe(1);
  }
  await expect(p.locator(".price img")).toHaveCount(14);
  const boxes = await p
    .locator("#arena article img:visible, .battle-gold img")
    .evaluateAll(async (images) => {
      await Promise.all(images.map((i) => i.decode()));
      return images.map((i) => {
        const b = i.getBoundingClientRect();
        return {
          left: Math.ceil(b.x),
          top: Math.ceil(b.y),
          width: Math.floor(b.width) - 1,
          height: Math.floor(b.height) - 1,
        };
      });
    });
  const shot = await p.screenshot({ scale: "css" });
  await info.attach("mobile-hud", { body: shot, contentType: "image/png" });
  for (const box of boxes) {
    expect(box.width).toBeGreaterThan(10);
    const pixels = await sharp(shot)
      .extract(box)
      .removeAlpha()
      .raw()
      .toBuffer();
    expect(Math.max(...pixels) - Math.min(...pixels)).toBeGreaterThan(48);
  }
});
for (const [id, stats, label] of [
  ["lay_hands", { hp: 38 }, "+2 HP"],
  ["aegis", {}, "+5 shield"],
  ["aegis", { statuses: { aegis: 3 } }, "+2 shield"],
  ["lay_hands", { statuses: { grave_toll: 1 } }, "Cleansed"],
]) {
  test(
    id + " shows " + label + " over Mara without board particles",
    async ({ page: p }) => {
      const s = equip(start(2, 40));
      Object.assign(s.fighters[0], stats, spells[id].cost);
      await open(p, s);
      const bounds = () =>
        p.locator("#board").evaluate((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [x + scrollX, y + scrollY, width, height];
        });
      const before = await bounds();
      await p.locator('[data-spell="' + id + '"]').tap();
      expect(await bounds()).toEqual(before);
      await p.evaluate(() => {
        const canvas = document.querySelector("canvas");
        const image = canvas.toDataURL();
        window.changed = false;
        function watch() {
          if (canvas.toDataURL() !== image) window.changed = true;
          if (document.querySelector("#board").dataset.turn === "1")
            requestAnimationFrame(watch);
        }
        watch();
      });
      await p
        .locator('article:first-child [data-spell][aria-pressed="true"]')
        .tap();
      const feedback = p
        .locator("article")
        .first()
        .locator(".face .restoration");
      await expect(feedback).toHaveText(label);
      await expect(feedback).toBeVisible();
      await expect(p.locator("#board")).toHaveAttribute("data-turn", "2");
      expect(await p.evaluate(() => window.changed)).toBe(false);
      expect(await bounds()).toEqual(before);
      await p.click("#debug");
      await p.click("#undo");
      await expect(p.locator(".restoration")).toHaveCount(0);
    },
  );
}
test("reduced motion shows only the HP actually siphoned over the Warden", async ({
  page: p,
}) => {
  const s = equip(start(2, 40));
  s.actor = 1;
  Object.assign(s.fighters[1], spells.siphon.cost, { hp: 30 });
  s.fighters[0].statuses.aegis = 1;
  await p.emulateMedia({ reducedMotion: "reduce" });
  await open(p, s, "delay=100");
  const notice = p.locator("article").last().locator(".face .restoration");
  await expect(notice).toHaveText("+2 HP");
  expect(await notice.evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(p.locator(".life span")).toHaveText(["38 / 40", "32 / 40"]);
  await expect(notice).toHaveCount(0);
});
test("tap the Warden's actual curse, inspect the escape and cleanse it", async ({
  page: p,
}) => {
  const s = equip(start(2, 40));
  s.actor = 1;
  Object.assign(s.fighters[1], spells.grave_toll.cost);
  Object.assign(s.fighters[0], spells.lay_hands.cost);
  await open(p, s, "delay=100&speed=0");
  const mark = p.locator("article").first().locator("[data-status=grave_toll]");
  await expect(mark).toHaveAccessibleName("Grave Toll, 1 turn remaining");
  await expect(mark.locator("b")).toHaveText("1");
  expect(await mark.evaluate((el) => el.getAnimations().length)).toBe(0);
  const b = await mark.boundingBox();
  const stats = await p.locator(".stats").first().boundingBox();
  const book = await p.locator(".book").first().boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(stats.x);
  expect(b.y).toBeGreaterThanOrEqual(stats.y);
  expect(b.y + b.height).toBeLessThanOrEqual(stats.y + stats.height + 1);
  await expect(mark.locator(".badge-name")).toBeHidden();
  expect(b.y + b.height).toBeLessThanOrEqual(book.y + 1);
  await mark.tap();
  const tip = mark.getByRole("tooltip");
  await expect(tip).toContainText("8 damage");
  await expect(tip).toContainText("Match yellow");
  await mark.tap();
  await expect(tip).toBeHidden();
  await p.locator('[data-spell="lay_hands"]').tap();
  await p
    .locator('article:first-child [data-spell][aria-pressed="true"]')
    .tap();
  await expect(mark).toHaveCount(0);
  await expect(p.locator("#warning")).toBeEmpty();
  // Verify the exact post-cleanse decision boundary, even if the AI has
  // already played its next skull match by the time the tap completes.
  await p.click("#debug");
  await p.click("#record");
  const { actions } = JSON.parse(await p.inputValue("#json"));
  expect(actions[1].spell).toBe("lay_hands");
  expect(JSON.parse(actions[1].after).fighters[0]).toMatchObject({
    hp: 40,
    statuses: {},
  });
});
test("multiple badges update, survive replay and restore on undo", async ({
  page: p,
}) => {
  const s = equip(start(2, 40));
  Object.assign(s.fighters[0], { statuses: { aegis: 3, grave_toll: 2 }, Y: 6 });
  s.fighters[1].statuses = { aegis: 5 };
  await open(p, s, "delay=60000&speed=0");
  const mara = p.locator("article").first(),
    enemy = p.locator("article").last();
  await expect(mara.locator(".badge")).toHaveCount(2);
  const mark = mara.locator(".debuff");
  await expect(mark.locator("b")).toHaveText("2");
  await mark.tap();
  const tip = mark.getByRole("tooltip");
  await expect(tip).toBeVisible();
  expect(
    await tip.evaluate((el) => {
      const b = el.getBoundingClientRect();
      return (
        b.right <= innerWidth &&
        b.left >= 0 &&
        el.contains(document.elementFromPoint(b.right - 12, b.top + 24))
      );
    }),
  ).toBe(true);
  await mark.tap();
  await enemy.locator(".buff").tap();
  await expect(enemy.getByRole("tooltip")).toContainText("5 shield remaining");
  await enemy.locator(".buff").tap();
  await p.locator('[data-spell="smite"]').tap();
  await p
    .locator('article:first-child [data-spell][aria-pressed="true"]')
    .tap();
  await expect(enemy.locator(".badge")).toHaveCount(0);
  await expect(mark.locator("b")).toHaveText("1");
  await expect(mara.locator(".buff b")).toHaveText("3");
  await p.click("#debug");
  await p.click("#record");
  const log = JSON.parse(await p.inputValue("#json"));
  await p.click("#undo");
  await expect(mark.locator("b")).toHaveText("2");
  await open(p, log, "delay=60000&speed=0");
  await expect(mark.locator("b")).toHaveText("1");
  await p.click("#debug");
  await p.fill("#f0cursed", "100");
  await p.click("#apply");
  await expect(p.locator("#notice")).toContainText("Invalid");
  await p.fill("#f0cursed", "3");
  await p.click("#apply");
  await expect(mark.locator("b")).toHaveText("3");
});
test.describe("Desktop combat", () => {
  test.use({
    viewport: { width: 1280, height: 800 },
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
  });
  test("both gold counters stay visible and effects overlay the portrait", async ({
    page: p,
  }) => {
    const s = equip(start(2, 40));
    s.fighters[0].statuses = { grave_toll: 2, aegis: 3 };
    await open(p, s, "delay=60000&speed=0");
    const mara = p.locator("article").first(),
      mark = mara.locator(".debuff");
    await expect(mark).toBeVisible();
    await expect(p.locator(".stat img:visible")).toHaveCount(12);
    await expect(p.locator(".battle-gold")).toBeHidden();
    const face = await mara.locator(".face").boundingBox();
    const badge = await mark.boundingBox();
    expect(badge.y + badge.height).toBeLessThanOrEqual(face.y + face.height);
  });
});
test("touch selection and a five-match show a ring, the bonus payout and one short award", async ({
  page: p,
}) => {
  await p.goto("/?seed=4&delay=60000");
  const cells = p.locator("#cells button");
  await cells.nth(40).tap();
  await expect(cells.nth(40)).toHaveClass(/selected/);
  expect(
    await cells
      .nth(40)
      .evaluate((el) => getComputedStyle(el, "::before").borderRadius),
  ).toBe("50%");
  await p.evaluate(() => {
    window.messages = [];
    new MutationObserver((rs) => {
      for (const r of rs)
        for (const el of r.addedNodes) {
          const box = el.getBoundingClientRect();
          window.messages.push({
            text: el.textContent,
            visible: box.width > 0 && box.left >= 0 && box.right <= innerWidth,
          });
        }
    }).observe(document.querySelector(".rewards"), { childList: true });
  });
  await cells.nth(41).tap();
  await expect(p.locator("#status")).toContainText("Extra turn");
  expect(await p.evaluate(() => window.messages)).toEqual([
    { text: "+7", visible: true },
    { text: "5 of a kindTake another turn", visible: true },
  ]);
  await expect(p.locator(".rewards > *")).toHaveCount(0);
  await expect(p.locator(".selected,.pressed,.exchanging")).toHaveCount(0);
});

test("mobile adventure art, roster and relic slots fit the portrait viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const landscape = page.waitForResponse((r) =>
    r.url().endsWith("/art/hall.webp"),
  );
  await page.goto("/");
  expect((await landscape).ok()).toBe(true);
  await page.getByText("New character", { exact: true }).click();
  await page.getByText("Begin adventure").click();
  await expect(page.locator(".foe img")).toHaveCount(5);
  await page
    .locator(".foe img")
    .evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())));
  await page.locator(".frost").click();
  await expect(page.locator(".trinkets button")).toHaveCount(2);
  await expect(
    page.locator("article").last().locator(".portrait"),
  ).toHaveAttribute("src", /frost.webp/);
  await expect(page.locator("#board")).toBeInViewport({ ratio: 0.99 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("Venom paints a pointed green drop with a round base and tappable duration", async ({
  page: p,
}, info) => {
  await p.goto("/?adventure&seed=2&speed=0&delay=0");
  await p.getByText("New character", { exact: true }).tap();
  await p.getByText("Begin adventure").tap();
  await p.locator(".witch").tap();
  for (const i of [38, 46]) await p.locator("#cells button").nth(i).tap();
  const mark = p.locator("[data-status=poison]");
  await expect(mark).toHaveAccessibleName("Poison, 3 turns remaining");
  const shape = mark.locator("img");
  await expect(shape).toHaveAttribute("src", "./art/mark-poison.webp");
  expect(
    await shape.evaluate(async (img) => {
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 32;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, 32, 32);
      return [
        [16, 5],
        [11, 4],
        [10, 21],
        [21, 21],
        [16, 27],
        [8, 28],
      ].map(([x, y]) => {
        const [, g, b, a] = ctx.getImageData(x, y, 1, 1).data;
        return a > 128 && g > b;
      });
    }),
  ).toEqual([true, false, true, true, true, false]);
  await mark.screenshot({ path: info.outputPath("poison.png") });
  await mark.tap();
  await expect(mark.getByRole("tooltip")).toContainText(
    "2 damage after each action",
  );
});
test("cathedral frames align with empty and full sockets and show the build", async ({
  page: p,
}) => {
  const sha = process.env.GITHUB_SHA ?? "local";
  const label = "Build " + sha.slice(0, 8);
  for (const full of [false, true]) {
    if (full) p.once("dialog", (dialog) => dialog.accept());
    await p.goto("/?adventure&seed=48");
    await expect(p.locator("meta[name=build-revision]")).toHaveAttribute(
      "content",
      sha,
    );
    await p.getByText("Manage save", { exact: true }).click();
    await expect(p.locator("#hall .build-id")).toHaveText(label);
    const hero = newHero(full ? "Willemina Aurora" : "Mara");
    if (full) {
      hero.wins = 2;
      hero.collection = hero.relics = ["ash", "time"];
    }
    await p
      .getByLabel("Save JSON")
      .fill(JSON.stringify({ version: 1, hero, battle: null }));
    await p.getByText("Import", { exact: true }).click();
    await p.getByText("Continue", { exact: true }).click();
    await p.locator(".warden").click();
    await expect(p.locator(".trinkets .medal")).toHaveCount(2);
    await expect(p.locator(".trinkets img")).toHaveCount(full ? 2 : 0);
    await expect(p.locator(".book").first().locator("button")).toHaveCount(
      full ? 5 : 4,
    );
    await p
      .locator("#arena img")
      .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
    expect(
      await p
        .locator("#board")
        .evaluate((el) => getComputedStyle(el, "::after").borderImageSource),
    ).toContain("frame.webp");
    await expect(p.locator(".trinkets .medal").first()).toHaveCSS(
      "background-image",
      /mark-socket.webp/,
    );
    for (const [width, height] of [
      [390, 844],
      [1280, 800],
    ]) {
      await p.setViewportSize({ width, height });
      for (const selector of [".face", ".stats h3", ".life", ".book"]) {
        const [a, b] = await p
          .locator("#arena " + selector)
          .evaluateAll((nodes) =>
            nodes.map((el) => el.getBoundingClientRect().toJSON()),
          );
        expect(Math.abs(a.top - b.top), selector).toBeLessThan(1);
        expect(Math.abs(a.bottom - b.bottom), selector).toBeLessThan(1);
      }
    }
    await p.locator("#journal").click();
    await expect(p.locator("#history .build-id")).toHaveText(label);
    await expect(p.locator("#history .build-id")).toBeVisible();
    await p.setViewportSize({ width: 390, height: 844 });
  }
});
test("Gauntlet touch navigation, isolated save and encounter art", async ({
  page: p,
}) => {
  await p.goto("/?run&seed=90");
  await p.locator(".available").tap();
  await expect(p.locator("#cells button")).toHaveCount(64);
  await expect(p.locator("article h3").last()).toHaveText("Boneguard");
  const tray = p.locator(".book").last();
  expect((await tray.locator("button").boundingBox()).height).toBeLessThan(
    (await tray.boundingBox()).height * 0.75,
  );
  await p
    .locator(".portrait")
    .last()
    .evaluate((i) => i.decode());
  await expect(p.locator("#board")).toBeInViewport({ ratio: 0.99 });
  await p.locator(".relic-list").tap();
  await expect(p.getByRole("heading", { name: "Active relics" })).toBeVisible();
  await expect(p.locator(".run-panel")).toContainText("Fortitude");
  await expect(p.locator(".run-panel")).toContainText("Defeat elites");
  await p.locator(".run-panel button").first().tap();
  await p.locator("#restart").tap();
  await p.locator("#leave").tap();
  await p.getByText("The Gauntlet", { exact: true }).tap();
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "1");
  expect(
    await p.evaluate(() => localStorage.getItem("wardens-hall.v1")),
  ).toBeNull();
});
test("Lay on Hands cleanses all debuffs and preserves the shield at full health", async ({
  page: p,
}) => {
  for (const statuses of [
    { poison: 3, burn: 2, grave_toll: 1 },
    { poison: 2 },
    { burn: 1 },
  ]) {
    const s = encounter(newHero("Mara"), "witch", 2);
    Object.assign(s.fighters[0], spells.lay_hands.cost, {
      statuses: { ...statuses, aegis: 4 },
    });
    await open(p, s, "speed=0&delay=60000");
    const mara = p.locator("article").first();
    await expect(mara.locator(".debuff")).toHaveCount(
      Object.keys(statuses).length,
    );
    await mara.locator("[data-spell=lay_hands]").tap();
    await expect(p.locator("#spell-tip")).toContainText(
      "Heal 6 HP and cleanse all debuffs.",
    );
    await p
      .locator('article:first-child [data-spell][aria-pressed="true"]')
      .tap();
    await expect(mara.locator(".restoration")).toHaveText("Cleansed");
    await expect(mara.locator(".debuff")).toHaveCount(0);
    await expect(mara.locator("[data-status=aegis] b")).toHaveText("4");
    await expect(mara.locator(".life span")).toHaveText("40 / 40");
  }
});
for (const [width, height] of [
  [390, 660],
  [430, 735],
  [375, 630],
  [390, 844],
]) {
  test.describe(`Portrait ${width} × ${height}`, () => {
    // Start at the target size so WebKit has applied the viewport before layout.
    test.use({ viewport: { width, height } });
    test("Ashfall keeps the last row tappable above mobile browser controls", async ({
      page: p,
    }) => {
      const r = newRun(90);
      r.hero.wins = 1;
      r.hero.relics = r.hero.collection = ["ash"];
      enter(r, "0-0");
      r.battle.fighters[1].loadout = ["crush", "ruin"];
      await p.goto("/");
      let original;
      for (const effects of [false, true]) {
        if (effects) r.battle.fighters[0].statuses = { aegis: 4, burn: 2 };
        await p.evaluate(
          (r) => localStorage.setItem("gauntlet.v1", JSON.stringify(r)),
          r,
        );
        await p.goto("/?run&speed=0&delay=60000");
        await expect(p.locator("[data-spell=ash]")).toBeVisible();
        await expect(p.locator(".badge")).toHaveCount(effects ? 2 : 0);
        const board = p.locator("#board");
        await expect(board).toBeInViewport({ ratio: 0.999 });
        const box = await board.boundingBox();
        if (effects) expect(box).toEqual(original);
        else original = box;
        expect(box.y + box.height).toBeLessThanOrEqual(height - 6);
        expect(Math.abs(box.width - box.height)).toBeLessThan(1);
        expect(box.width / 8).toBeGreaterThanOrEqual(32);
        expect(
          await p
            .locator(".book button")
            .evaluateAll((nodes) =>
              nodes.every(
                (el) =>
                  el.clientHeight >= 42 && el.scrollWidth <= el.clientWidth + 1,
              ),
            ),
        ).toBe(true);
        const last = p.locator("#cells button").last();
        await last.tap();
        await expect(last).toHaveClass(/selected/);
        expect(await p.evaluate(() => scrollY)).toBe(0);
        await last.tap();
      }
    });
  });
}
test("Manage save offers isolated practice and the King triggers Eclipse on the next action", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  const hall = JSON.stringify({
    version: 1,
    hero: newHero("Elena"),
    battle: null,
  });
  await p.goto("/");
  await p.evaluate((raw) => localStorage.setItem("wardens-hall.v1", raw), hall);
  await p.reload();
  await p.getByText("Manage save", { exact: true }).tap();
  await expect(p.getByLabel("Save JSON")).toHaveValue(hall);
  await expect(p.locator("#hall")).toContainText(
    "Gauntlet run is saved separately",
  );
  await p.getByLabel("Practice champion").selectOption("rhea");
  await p.getByText("Full battle", { exact: true }).tap();
  await expect(p.locator("article h3").first()).toHaveText("Rhea");
  await expect(p.locator("article h3").last()).toHaveText("Hollow King");
  await p.locator("#restart").tap();
  await p.getByText("Watch Eclipse", { exact: true }).tap();
  await expect(p.locator("#entries")).toContainText("Eclipse · 7 damage", {
    timeout: 20000,
  });
  await p.goto("/?practice=eclipse");
  await expect(p.locator("#entries")).toContainText("Eclipse · 10 damage", {
    timeout: 20000,
  });
  await expect(p.locator(".eclipse-clock")).toHaveAttribute(
    "data-remaining",
    "3",
    { timeout: 10000 },
  );
  for (const hero of ["cael", "orin"]) {
    await p.goto("/?practice=eclipse&hero=" + hero + "&speed=0");
    await expect(p.locator("#entries")).toContainText("Eclipse · 10 damage", {
      timeout: 15000,
    });
  }
  expect(await p.evaluate(() => localStorage.getItem("wardens-hall.v1"))).toBe(
    hall,
  );
  expect(
    await p.evaluate(() => localStorage.getItem("gauntlet.v1")),
  ).toBeNull();
});
test("Playtest jumps to a later King and keeps the live run separate", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  await p.goto("/");
  await p.evaluate(() => localStorage.setItem("gauntlet.v1", "untouched"));
  await p.getByText("Manage save", { exact: true }).click();
  await p.getByText("Playtest", { exact: true }).click();
  await p.getByLabel("Run +").fill("2");
  await p.getByRole("combobox", { name: "Champion" }).selectOption("orin");
  await p.getByLabel("Level", { exact: true }).fill("12");
  await p.locator("summary").filter({ hasText: "Starting relics" }).click();
  await p.locator('[value="ash"]').check();
  await p.getByText("Start practice", { exact: true }).click();
  await expect(p.locator(".eclipse-clock")).toHaveAttribute(
    "data-remaining",
    "3",
  );
  await expect(p.locator("h1").first()).toHaveText("Practice +2");
  const run = await p.evaluate(() =>
    JSON.parse(sessionStorage.getItem("practice.gauntlet.v1")),
  );
  expect(run.battle.fighters[1].hp).toBe(52);
  expect(run.hero).toMatchObject({
    level: 12,
    classId: "orin",
    relics: ["ash"],
  });
  await p.locator("#restart").click();
  await p.getByText("Gauntlet saves", { exact: true }).click();
  await expect(p.locator("#hall [role=status]")).toContainText("Hollow King");
  await p.getByText("Playtest", { exact: true }).click();
  await p.getByLabel("Run +").fill("1");
  await p.getByLabel("Start on the map").check();
  await p.getByText("Start practice", { exact: true }).click();
  await expect(p.locator(".journey")).toContainText("Practice +1");
  await expect(p.locator(".unspent")).toContainText("21 pts");
  expect(await p.evaluate(() => localStorage.getItem("gauntlet.v1"))).toBe(
    "untouched",
  );
});
test("live spell, poison tick and shield break render in order without changing combat", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  const s = encounter(newHero("Mara"), "warden", 2);
  Object.assign(s.fighters[0], {
    ...spells.smite.cost,
    statuses: { poison: 1 },
  });
  s.fighters[1].statuses = { aegis: 2 };
  await open(p, s);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.evaluate(() => {
    window.cues = [];
    const layer = document.querySelector(".combat-art");
    new MutationObserver(() => {
      if (layer.dataset.effect) window.cues.push(layer.dataset.effect);
    }).observe(layer, { attributes: true, attributeFilter: ["data-effect"] });
  });
  await p.locator('[data-spell="smite"]').first().tap();
  await p
    .locator('article:first-child [data-spell][aria-pressed="true"]')
    .tap();
  await expect(p.locator("#board")).toHaveAttribute("data-turn", "2", {
    timeout: 20000,
  });
  expect(await p.evaluate(() => window.cues)).toEqual([
    "holy",
    "tick",
    "break",
  ]);
  await expect(p.locator(".combat-art")).toBeHidden();
  await expect(p.locator(".life span").first()).toHaveText("38 / 40");
  expect(errors).toEqual([]);
});
test("Ashfall casts from the relic slot and deals six damage", async ({
  page: p,
}) => {
  const r = newRun(90);
  r.hero.wins = 1;
  r.hero.collection = r.hero.relics = ["ash"];
  enter(r, "0-0");
  r.battle.fighters[0].R = 6;
  await p.goto("/");
  await p.evaluate(
    (run) => localStorage.setItem("gauntlet.v1", JSON.stringify(run)),
    r,
  );
  await p.goto("/?run&delay=60000");
  await p.locator("[data-spell=ash]").tap();
  await p
    .locator('article:first-child [data-spell][aria-pressed="true"]')
    .tap();
  await expect(p.locator('.combat-art[data-effect="ashfall"]')).toBeVisible();
  await expect(p.locator("article").last().locator(".life span")).toHaveText(
    "2 / 8",
  );
});

test("touch preview stays in bounds, switches safely and confirms only the selected spell", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 600 });
  const s = encounter(newHero("Mara"), "witch", 2);
  s.fighters[0].stats.sorcery = 8;
  s.fighters[0].Y = 6;
  s.fighters[1].statuses.aegis = 2;
  await open(p, s, "delay=60000&speed=0");
  const b = p.locator("[data-spell=smite]").first(),
    tip = p.locator("#spell-tip");
  await expect(p.locator("footer, #turn")).toHaveCount(0);
  await b.tap();
  await expect(tip).toContainText("Tap again to cast");
  await expect(tip).toContainText("Total damage: 7 (5 + 2 Sorcery)");
  await expect(tip).toContainText("HP lost: 5");
  const r = await tip.boundingBox(),
    a = await b.boundingBox();
  expect(
    r.x >= 0 && r.x + r.width <= 320 && r.y >= 0 && r.y + r.height <= 600,
  ).toBeTruthy();
  expect(r.y + r.height <= a.y || r.y >= a.y + a.height).toBeTruthy();
  await p.locator("[data-spell=aegis]").first().tap();
  await expect(tip).toContainText("Need more mana");
  await b.tap();
  await p.locator(".life").first().tap();
  await expect(tip).toBeHidden();
  await b.tap();
  await expect(b).toHaveAttribute("aria-pressed", "true");
  await expect(p.locator(".life span").last()).toHaveText("38 / 38");
  await b.tap();
  await expect(tip).toBeHidden();
  await expect(p.locator(".life span").last()).toHaveText("33 / 38");
});
