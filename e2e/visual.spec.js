import { test, expect } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import { choose } from "../src/engine.js";
import { scenario } from "../src/fixtures.js";
test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
test("compare board, portrait and HUD visual baselines", async ({
  page,
}, info) => {
  const path = "e2e/reference.json";
  const update = process.env.UPDATE_VISUALS === "1" && !process.env.CI;
  const samples = update ? {} : JSON.parse(fs.readFileSync(path));
  for (const name of ["selected", "low-hp", "chain", "win", "loss", "mobile"]) {
    const which = ["selected", "mobile"].includes(name) ? "" : name;
    if (name === "mobile")
      await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(
      "/?seed=1&scenario=" + which + (name === "chain" ? "&paused" : ""),
    );
    const cells = page.locator("#cells button");
    await expect(cells).toHaveCount(64);
    await expect(page.locator("footer, #turn")).toHaveCount(0);
    await expect(
      page.getByText("Swap adjacent tiles · Match skulls to strike"),
    ).toHaveCount(0);
    await expect(page.locator("#debug")).toBeVisible();
    if (name === "selected") await cells.first().click();
    if (name === "win" || name === "chain") {
      const m = choose(scenario(name, 1));
      await cells.nth(m.a).click();
      await cells.nth(m.c).click();
    }
    if (["win", "loss"].includes(name))
      await expect(page.locator("#board")).toHaveAttribute(
        "data-phase",
        "over",
      );
    if (name === "chain")
      await expect(page.locator("#board")).toHaveAttribute(
        "data-phase",
        "resolve",
      );
    if (name === "low-hp")
      await expect(page.locator("article").first()).toHaveAttribute(
        "data-state",
        "wounded",
      );
    await page
      .locator("#arena img")
      .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
    const shot = await page.screenshot({ animations: "disabled" });
    await info.attach(name, { body: shot, contentType: "image/png" });
    const actual = await sharp(shot)
      .resize(64, 40, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer();
    if (update) samples[name] = actual.toString("base64");
    else {
      const ref = Buffer.from(samples[name], "base64");
      const diff =
        actual.reduce((t, v, i) => t + Math.abs(v - ref[i]), 0) / ref.length;
      expect(diff, name).toBeLessThan(5);
    }
  }
  if (update) fs.writeFileSync(path, JSON.stringify(samples, null, 2) + "\n");
});
test("gallery reports a missing portrait", async ({ page }) => {
  await page.route("**/mara-hit.webp", (r) => r.abort());
  await page.goto("/?gallery");
  await expect(page.locator("h1")).toHaveText("Missing art asset");
});
test("portrait framing remains fixed across all eight expressions", async ({
  page,
}, info) => {
  await page.goto("/?gallery");
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 820 });
    const faces = page.locator("#examples .face");
    const rect = await faces.first().boundingBox();
    for (const state of ["idle", "hit", "wounded", "defeated"]) {
      await page.selectOption("#expression", state);
      for (let i = 0; i < 2; i++) {
        await expect(faces.nth(i).locator("img")).toHaveAttribute(
          "src",
          new RegExp(state + ".webp"),
        );
        expect((await faces.nth(i).boundingBox()).height).toBe(rect.height);
      }
    }
    await info.attach("hud-" + w, {
      body: await page.locator("#examples").screenshot(),
      contentType: "image/png",
    });
  }
});
