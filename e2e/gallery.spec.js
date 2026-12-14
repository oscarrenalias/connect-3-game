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
  for (const count of [24, 46]) {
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
