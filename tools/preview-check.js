import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const [source = "dist", revision] = process.argv.slice(2);
const live = /^https?:\/\//.test(source);
let dir, server, browser;
try {
  let base;
  if (live) {
    base = new URL(source);
    if (!base.pathname.endsWith("/")) base.pathname += "/";
    assert(revision, "Expected deployment revision required");
  } else {
    dir = await mkdtemp(join(tmpdir(), "duel-"));
    await cp(source, join(dir, "preview"), { recursive: true });
    server = await preview({
      // Reproduce a cold portrait fetch in the downloaded build. Serve the
      // actual file after a delay so navigating too early cancels its request.
      plugins: [
        {
          name: "slow-portrait",
          configurePreviewServer(host) {
            host.middlewares.use(
              "/preview/art/mara-idle.webp",
              (_req, _res, next) => setTimeout(next, 750),
            );
          },
        },
      ],
      build: { outDir: dir },
      preview: { host: "127.0.0.1", port: 4191, strictPort: true },
    });
    base = new URL("http://127.0.0.1:4191/preview/");
  }
  if (revision) {
    const marker = new URL("revision.txt", base);
    marker.searchParams.set("build", revision);
    // Allow time for the Pages edge to serve the new deployment.
    await expect
      .poll(
        async () => {
          const response = await fetch(marker, {
            signal: AbortSignal.timeout(10000),
          });
          return response.ok
            ? (await response.text()).trim().slice(0, 80)
            : String(response.status);
        },
        {
          timeout: live ? 90000 : 3000,
          intervals: [1000, 3000, 5000],
          message: "Unexpected published revision",
        },
      )
      .toBe(revision);
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("requestfailed", (r) =>
    errors.push(r.url() + " " + r.failure()?.errorText),
  );
  page.on("response", (r) => {
    if (r.status() >= 400 || !r.url().startsWith(base.href))
      errors.push(r.url());
  });
  // Unlock music before leaving each screen. A cold download can otherwise
  // be cancelled by the next navigation, especially when entering combat.
  async function checkMusic() {
    await expect(page.locator(".audio-controls summary:visible")).toBeVisible();
    const loaded = page.waitForResponse(new URL("music/fire.mp3", base).href);
    await page.keyboard.press("Shift");
    const music = await loaded;
    assert(music.ok());
    assert((await music.body()).length > 0);
  }
  const castle = page.waitForResponse(
    (r) => r.url() === new URL("art/hall.webp", base).href,
  );
  await page.goto(
    revision ? new URL("?adventure&build=" + revision, base).href : base.href,
  );
  if (revision)
    await expect(page.locator('meta[name="build-revision"]')).toHaveAttribute(
      "content",
      revision,
    );
  const landscape = await castle;
  assert(landscape.ok());
  await landscape.finished();
  await checkMusic();
  await page.getByText("New character", { exact: true }).click();
  await page.locator("#hall img.mini").evaluate((img) => img.decode());
  await page.getByText("Begin adventure").click();
  await expect(page.locator(".foe img")).toHaveCount(5);
  await page
    .locator(".foe img")
    .evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())));
  const url = new URL("?seed=1&speed=0&delay=60000", base);
  if (revision) url.searchParams.set("build", revision);
  await page.goto(url.href);
  const cells = page.locator("#cells button");
  await expect(cells).toHaveCount(64, { timeout: 15000 });
  for (const side of [0, 1])
    await expect(
      page.locator("article").nth(side).locator(".book button"),
    ).toHaveCount(4);
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "1");
  await cells.nth(9).click();
  await cells.nth(10).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  await expect(page.locator("#board")).toHaveAttribute("data-phase", "ready");
  await expect(page.locator("#arena img.portrait")).toHaveCount(2);
  await expect(page.locator("#arena .stat img.icon")).toHaveCount(12);
  await expect(page.locator("#arena .price img.icon")).toHaveCount(14);
  await page
    .locator("#arena img")
    .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
  const mapUrl = new URL("?map&seed=42", base);
  if (revision) mapUrl.searchParams.set("build", revision);
  await page.goto(mapUrl.href);
  await page.locator(".stop.available").click();
  await expect(page.locator(".journey")).toContainText("Step 1 / 17");
  await page
    .locator(".atlas img")
    .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
  const runUrl = new URL("?run&seed=90", base);
  if (revision) runUrl.searchParams.set("build", revision);
  await page.goto(runUrl.href);
  // Entering combat reloads the map. Finish the cold chooser request first.
  const choice = page.locator(".select-hero img");
  await expect(choice).toHaveAttribute("src", /mara-idle\.webp/);
  await choice.evaluate((img) => img.decode());
  await checkMusic();
  await page.locator(".stop.available").click();
  await expect(page.locator("article h3").last()).toHaveText("Boneguard");
  const portraits = page.locator("#arena img.portrait");
  await expect(portraits).toHaveCount(2);
  await portraits.evaluateAll((imgs) =>
    Promise.all(imgs.map((i) => i.decode())),
  );
  await expect(page.locator("#cells button")).toHaveCount(64);
  assert.deepEqual(errors, []);
  console.log(
    "Preview passed",
    base.href,
    revision ?? "local",
    "64 cells, 8 spells, seed 1 reached turn 2",
  );
} finally {
  await browser?.close();
  await server?.close();
  if (dir) await rm(dir, { recursive: true, force: true });
}
