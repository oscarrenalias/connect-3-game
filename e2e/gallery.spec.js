import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const url = pathToFileURL(resolve("Spell-Gallery.html")).href;
test("standalone gallery renders every preset and spell offline", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await context.setOffline(true);
  await page.setViewportSize({ width: 1024, height: 750 });
  await page.goto(url);
  await expect(page.locator("#problem")).toBeHidden();
  const list = page.locator(".list button");
  for (const count of [25, 46]) {
    if (count === 46) await page.locator("#spells").click();
    await expect(list).toHaveCount(count);
    for (const button of await list.all()) {
      await button.click();
      await expect(page.locator("#title")).toHaveText(await button.innerText());
      await page.locator("#time").fill("450");
      await expect(page.locator("#pause")).toHaveText("Resume");
      const lit = await page.locator("canvas").evaluateAll((canvases) =>
        canvases.some((el) => {
          const probe = document.createElement("canvas");
          probe.width = 128;
          probe.height = 70;
          const c = probe.getContext("2d");
          c.drawImage(el, 0, 0, 128, 70);
          return c
            .getImageData(0, 0, 128, 70)
            .data.some((v, i) => i % 4 === 3 && v > 12);
        }),
      );
      expect(lit, await button.innerText()).toBe(true);
    }
  }
  await expect(page.locator("#caster")).toHaveValue("Hollow King");
  await page.locator("#reference").click();
  await expect(page.locator("#title")).toHaveText("Eclipse");
  await page.locator("#time").fill("500");
  await page.locator("#reference").click();
  await expect(page.locator("#title")).toHaveText("Grave Toll");
  expect(errors).toEqual([]);
});
test("gallery supports mobile playback, reverse casts and loop", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await page.locator("#speed").selectOption(".25");
  await page.locator("#caster").selectOption("Hollow King");
  await page.locator("#replay").click();
  await expect
    .poll(() => page.locator("#time").inputValue().then(Number))
    .toBeGreaterThan(0);
  await page.locator("#pause").click();
  await expect(page.locator("#pause")).toHaveText("Resume");
  await page.locator("#time").fill("990");
  await page.locator("#speed").selectOption("2");
  await page.locator("#loop").check();
  await expect
    .poll(() => page.locator("#time").inputValue().then(Number))
    .toBeLessThan(990);
  await page.locator("#loop").uncheck();
  await expect(page.locator("#pause")).toHaveText("Play");
  await page.getByText("Ignition", { exact: true }).click();
  await expect(page.locator("#stage")).toBeInViewport({ ratio: 0.95 });
  await page.locator("#spells").click();
  await page.getByRole("button", { name: "Sting", exact: true }).click();
  await expect(page.locator("#ally img")).toHaveAttribute("alt", "Rhea");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("portrait effects stay anchored and Tithe leaves the board clear", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 1320, height: 840 });
  await page.goto(url);
  // Sample both transparent layers without counting the dimmed backdrop or artwork.
  async function sample(name, ms, region) {
    await page.getByRole("button", { name, exact: true }).click();
    await page.locator("#time").fill(String(ms));
    return page
      .locator("#stage canvas")
      .evaluateAll((layers, [left, top, w, h]) => {
        const scratch = document.createElement("canvas");
        scratch.width = 800;
        scratch.height = 440;
        const ctx = scratch.getContext("2d");
        for (const layer of layers) ctx.drawImage(layer, 0, 0, 800, 440);
        const data = ctx.getImageData(left, top, w, h).data;
        let lit = 0,
          warm = 0,
          lime = 0,
          white = 0,
          ivory = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i],
            g = data[i + 1],
            b = data[i + 2];
          if (data[i + 3] < 135) continue;
          lit++;
          if (r > 195 && g < 170 && b < 95) warm++;
          if (g > 150 && g > r + 15 && b < 120) lime++;
          if (b > 235 && g > 230 && r > 190) white++;
          if (r > 180 && g > 135 && r > b + 35) ivory++;
        }
        return { lit, warm, lime, white, ivory };
      }, region);
  }
  const pool = [620, 320, 160, 12];
  expect((await sample("Burn", 510, pool)).warm).toBeGreaterThan(200);
  expect((await sample("Burn", 510, [620, 218, 160, 92])).warm).toBeGreaterThan(
    400,
  );
  expect((await sample("Poison tick", 480, pool)).lime).toBeGreaterThan(180);
  expect(
    (await sample("Poison tick", 480, [620, 230, 160, 78])).lime,
  ).toBeGreaterThan(90);
  await page.locator("#spells").click();
  const hero = [0, 125, 200, 190];
  expect((await sample("Ice Veil", 550, hero)).white).toBeGreaterThan(500);
  expect((await sample("Bone Ward", 500, hero)).ivory).toBeGreaterThan(1200);
  expect((await sample("Tithe", 270, [20, 245, 160, 85])).warm).toBeGreaterThan(
    50,
  );
  expect((await sample("Tithe", 700, [290, 140, 220, 160])).lit).toBe(0);
  expect(
    (await sample("Tithe", 700, [600, 130, 200, 190])).lit,
  ).toBeGreaterThan(800);
});
test("the built Playtest menu opens the gallery", async ({ page }) => {
  await page.goto("/?adventure=practice");
  await page.getByRole("link", { name: "Spell Gallery" }).click();
  await expect(page.locator(".list button")).toHaveCount(25);
  await page.getByRole("button", { name: "Burn", exact: true }).click();
  await expect(page.locator("#title")).toHaveText("Burn");
});
test("Ashfall descends over the target without crossing the board", async ({
  page,
}) => {
  await page.goto(url);
  await page.getByRole("button", { name: "Ashfall", exact: true }).click();
  async function center(time) {
    await page.locator("#time").fill(String(time));
    return page
      .locator("#stage canvas")
      .last()
      .evaluate((layer) => {
        const ctx = layer.getContext("2d"),
          { width: w, height: h } = layer;
        const pixels = ctx.getImageData(0, 0, w, h).data;
        let x = 0,
          y = 0,
          count = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (
            pixels[i] > 200 &&
            pixels[i + 1] < 190 &&
            pixels[i + 2] < 110 &&
            pixels[i + 3] > 100
          ) {
            count++;
            x += (i / 4) % w;
            y += Math.floor(i / 4 / w);
          }
        }
        return [x / count / w, y / count / h];
      });
  }
  const early = await center(320),
    late = await center(560);
  expect(early[0]).toBeGreaterThan(0.76);
  expect(late[0]).toBeGreaterThan(0.76);
  expect(late[1] - early[1]).toBeGreaterThan(0.11);
  await page.locator("#caster").selectOption("Hollow King");
  expect((await center(450))[0]).toBeLessThan(0.24);
});
