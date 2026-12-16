import { test, expect } from "@playwright/test";
for (const mobile of [false, true]) {
  test.describe(mobile ? "touch" : "desktop", () => {
    test.setTimeout(60000);
    test.use({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 800 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    test("preview a complete seeded route, restart, regenerate and reproduce without save writes", async ({
      page: p,
    }, info) => {
      await p.goto("/?map&seed=42");
      const input = p.getByLabel("Map seed"),
        next = p.locator(".stop.available"),
        status = p.locator(".journey");
      await expect(input).toHaveValue("42");
      await p
        .locator(".atlas img")
        .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
      const layout = () =>
        p
          .locator(".terrain")
          .evaluate((el) =>
            Array.from(el.querySelectorAll("button,path")).map(
              (n) => n.getAttribute("d") || n.title + " " + n.style.left,
            ),
          );
      const first = await layout();
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(mobile ? 390 : 1280);
      await expect(p.locator(".stop.boss")).toBeDisabled();
      await p.locator("#zoom").click();
      await expect(next).toBeInViewport();
      await p.locator("#zoom").click();
      for (let i = 0; i < 17; i++) {
        const choice = mobile ? next.last() : next.first();
        await expect(choice).toBeInViewport();
        if (mobile) await choice.tap();
        else await choice.click();
        await expect(status).toContainText("Step " + (i + 1) + " / 17");
        if (i === 5)
          await info.attach("route", {
            body: await p.screenshot(),
            contentType: "image/png",
          });
      }
      await expect(status).toContainText("Gauntlet complete");
      await expect(p.locator(".walked")).toHaveCount(16);
      await expect(next).toHaveCount(0);
      await p.locator("#reset-map").click();
      await expect(next).toHaveCount(1);
      expect(await layout()).toEqual(first);
      await p.locator("#generate").click();
      await expect(input).not.toHaveValue("42");
      expect(await layout()).not.toEqual(first);
      await input.fill("42");
      await p.getByRole("button", { name: "Load", exact: true }).click();
      await expect(p).toHaveURL(/map&seed=42$/);
      expect(await layout()).toEqual(first);
      expect(await p.evaluate(() => localStorage.length)).toBe(0);
      await p.getByText("Return to hall").click();
      await expect(
        p.getByRole("button", { name: "Duel", exact: true }),
      ).toBeVisible();
    });
  });
}
