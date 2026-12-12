import { chromium } from "@playwright/test";
import { preview } from "vite";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const dir = await mkdtemp(join(tmpdir(), "duel-"));
await cp(process.argv[2] ?? "dist", join(dir, "preview"), { recursive: true });
const server = await preview({
  build: { outDir: dir },
  preview: { host: "127.0.0.1", port: 4191, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto("http://127.0.0.1:4191/preview/?seed=1&speed=0");
  await page.locator("#cells button").first().waitFor();
  assert.equal(await page.locator("#cells button").count(), 64);
  await page.locator("#cells button").nth(9).click();
  await page.locator("#cells button").nth(10).click();
  await page.waitForFunction(
    () => document.querySelector("#turn").textContent !== "Turn 1",
  );
  assert.deepEqual(errors, []);
  console.log("Packaged preview passed");
} finally {
  await browser?.close();
  await server.close();
  await rm(dir, { recursive: true, force: true });
}
