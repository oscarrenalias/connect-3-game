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
  await expect(p.locator(".stat img")).toHaveCount(12);
  await expect(p.locator(".price img")).toHaveCount(14);
  const boxes = await p
    .locator("#arena article img")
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
  ["aegis", { shield: 3 }, "+2 shield"],
  ["lay_hands", { cursed: true }, "Cleansed"],
]) {
  test(
    id + " shows " + label + " over Mara without board particles",
    async ({ page: p }) => {
      const s = equip(start(2, 40));
      Object.assign(s.fighters[0], stats, spells[id].cost);
      await open(p, s);
      await p.locator('[data-spell="' + id + '"]').tap();
      await p.evaluate(() => {
        const canvas = document.querySelector("canvas");
        const image = canvas.toDataURL();
        window.changed = false;
        function watch() {
          if (canvas.toDataURL() !== image) window.changed = true;
          if (document.querySelector("#turn").textContent === "Turn 1")
            requestAnimationFrame(watch);
        }
        watch();
      });
      await p.locator("#cast").tap();
      const feedback = p
        .locator("article")
        .first()
        .locator(".face .restoration");
      await expect(feedback).toHaveText(label);
      await expect(feedback).toBeVisible();
      await expect(p.locator("#turn")).toHaveText("Turn 2");
      expect(await p.evaluate(() => window.changed)).toBe(false);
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
  s.fighters[0].shield = 1;
  await p.emulateMedia({ reducedMotion: "reduce" });
  await open(p, s, "delay=100");
  const notice = p.locator("article").last().locator(".face .restoration");
  await expect(notice).toHaveText("+2 HP");
  expect(await notice.evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(p.locator(".life span")).toHaveText(["38 / 40", "32 / 40"]);
  await expect(notice).toHaveCount(0);
});
