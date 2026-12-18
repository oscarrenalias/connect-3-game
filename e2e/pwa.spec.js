import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { preview } from "vite";

test.use({
  serviceWorkers: "allow",
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
});
test.describe.configure({ timeout: 60000 });

const button = (page, name) => page.getByRole("button", { name, exact: true });
const build = (page) => page.locator('meta[name="build-revision"]');
const saved = (page) =>
  page.evaluate(() => localStorage.getItem("gauntlet.v1"));

test("Home Screen metadata and icons launch a playable offline game", async ({
  page,
  context,
  request,
}) => {
  await page.goto("/?seed=1&speed=0&delay=60000");
  const home = new URL("./", page.url()).href;
  const manifestUrl = await page
    .locator("link[rel=manifest]")
    .evaluate((link) => link.href);
  const manifest = await (await request.get(manifestUrl)).json();
  expect(manifest.display).toBe("standalone");
  for (const key of ["scope", "start_url", "id"])
    expect(new URL(manifest[key], manifestUrl).href).toBe(home);
  await expect(
    page.locator("meta[name=apple-mobile-web-app-capable]"),
  ).toHaveAttribute("content", "yes");
  await expect(
    page.locator("meta[name=apple-mobile-web-app-title]"),
  ).toHaveAttribute("content", manifest.short_name);
  const touch = await page
    .locator("link[rel=apple-touch-icon]")
    .evaluate((link) => link.href);
  expect(manifest.icons.map((icon) => icon.sizes)).toEqual([
    "192x192",
    "512x512",
  ]);
  for (const { src, sizes } of [
    ...manifest.icons,
    { src: touch, sizes: "180x180" },
  ]) {
    const response = await request.get(new URL(src, manifestUrl).href);
    expect(await sharp(await response.body()).metadata()).toMatchObject({
      format: "png",
      width: parseInt(sizes),
      height: parseInt(sizes),
      hasAlpha: false,
    });
  }
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  for (const id of [
    "metal-tap",
    "raise-knock",
    "fire-flick",
    "blade-swish",
    "holy-strike",
    "mana-shimmer",
    "dark-pull",
    "collapse",
    "falling-fire",
    "poison-cast",
    "wet-hit",
    "cleanse",
    "row-sweep",
  ])
    expect(
      await page.evaluate(
        async (id) => (await fetch("./sfx/" + id + ".wav")).ok,
        id,
      ),
    ).toBe(true);
  await page.reload();
  const cells = page.locator("#cells button");
  await expect(cells).toHaveCount(64);
  await cells.nth(9).tap();
  await cells.nth(10).tap();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  await page.goto(home);
  await button(page, "The Gauntlet").tap();
  await expect(page.locator(".atlas")).toBeVisible();
  await page.locator(".stop.available").first().tap();
  await expect(cells).toHaveCount(64);
  await page
    .locator("article .portrait")
    .first()
    .evaluate((img) => img.decode());
});

test("a new release waits for the main menu and preserves the saved encounter", async ({
  page,
  context,
}) => {
  const root = await mkdtemp(join(tmpdir(), "hall-pwa-"));
  const game = join(root, "connect-3-game");
  let server;
  try {
    await cp("dist", game, { recursive: true });
    server = await preview({
      build: { outDir: root },
      preview: { host: "127.0.0.1", port: 4193 },
    });
    const home = server.resolvedUrls.local[0] + "connect-3-game/";
    await page.goto(home + "?run&seed=90");
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    expect(
      await page.evaluate(
        async () => (await navigator.serviceWorker.ready).scope,
      ),
    ).toBe(home);
    await page.locator(".stop.available").first().tap();
    await expect(page.locator("#cells button")).toHaveCount(64);
    const before = await saved(page);
    expect(JSON.parse(before).phase).toBe("fight");
    const initial = await build(page).getAttribute("content");
    const next = "b".repeat(40);
    await page.evaluate(() => caches.open("other-site").then(() => {}));
    // Deploy another actual Vite build at the same path while this page is open.
    execFileSync(
      process.execPath,
      [
        "node_modules/vite/bin/vite.js",
        "build",
        "--base=./",
        "--outDir",
        game,
        "--emptyOutDir",
      ],
      {
        env: { ...process.env, GITHUB_SHA: next },
        stdio: "pipe",
      },
    );
    // A successful HTTP response with the wrong bytes must fail installation.
    const path = join(game, "art", "tiles.png");
    const tiles = await readFile(path);
    await writeFile(path, "incomplete");
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      registration.addEventListener(
        "updatefound",
        () => {
          window.candidate = registration.installing;
        },
        { once: true },
      );
    });
    await context.setOffline(true);
    await context.setOffline(false);
    await page.waitForFunction(() => window.candidate?.state === "redundant");
    await context.setOffline(true);
    await page.reload();
    await expect(build(page)).toHaveAttribute("content", initial);
    await expect(page.locator("#cells button")).toHaveCount(64);
    expect(await saved(page)).toBe(before);

    await writeFile(path, tiles);
    await context.setOffline(false);
    await page.waitForFunction(
      async () => !!(await navigator.serviceWorker.ready).waiting,
    );
    await expect(build(page)).toHaveAttribute("content", initial);
    await button(page, "Menu").tap();
    await button(page, "Save and exit").tap();
    await expect(build(page)).toHaveAttribute("content", next, {
      timeout: 15000,
    });
    await expect(button(page, "Duel")).toBeVisible();
    expect(await saved(page)).toEqual(before);
    await expect
      .poll(() => page.evaluate(async () => (await caches.keys()).length))
      .toBe(2);
    expect(await page.evaluate(() => caches.has("other-site"))).toBe(true);
    await button(page, "The Gauntlet").tap();
    await expect(page.locator("#cells button")).toHaveCount(64);
    expect(await saved(page)).toEqual(before);
  } finally {
    await server?.close();
    await rm(root, { recursive: true, force: true });
  }
});
