import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const sampler = pathToFileURL(resolve("public/Audio-Sampler.html")).href;

async function observeOutput(page) {
  // Observe the real output bus and loop sources without replacing their behavior.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    const loops = [];
    let analyser;
    AudioNode.prototype.connect = function (target, ...args) {
      if (
        target instanceof AudioDestinationNode &&
        this.context instanceof
          (window.AudioContext || window.webkitAudioContext)
      ) {
        analyser = this.context.createAnalyser();
        analyser.fftSize = 1024;
        connect.call(this, analyser);
      }
      return connect.call(this, target, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) loops.push({ source: this, stopping: false });
      return start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      const loop = loops.find(({ source }) => source === this);
      if (loop) loop.stopping = true;
      return stop.apply(this, args);
    };
    window.samplerOutput = {
      peak() {
        if (!analyser) return 0;
        const samples = new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(samples);
        return Math.max(...samples.map(Math.abs));
      },
      loops() {
        return loops.map(({ source, stopping }) => {
          const samples = source.buffer.getChannelData(0);
          return {
            duration: source.buffer.duration,
            fingerprint: Array.from({ length: 64 }, (_, i) =>
              Math.round(
                10000 * samples[Math.floor((i * samples.length) / 64)],
              ),
            ).join(","),
            seam: Math.abs(samples.at(-1) - samples[0]),
            stopping,
          };
        });
      },
    };
  });
}

test("all takes and sequences produce sound offline, and mute and stop silence the mix", async ({
  page,
  context,
}) => {
  await observeOutput(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  await context.setOffline(true);
  await page.goto(sampler);
  const status = page.getByRole("status");
  const peak = () => page.evaluate(() => window.samplerOutput.peak());
  expect(await peak()).toBe(0);
  for (const name of [
    "Swap A",
    "Swap B",
    "Match A",
    "Match B",
    "Extra turn A",
    "Extra turn B",
    "Spell cast",
    "Spell impact",
    "Skull damage",
    "Healing",
    "Shield break",
    "Eclipse",
    "Cascade",
    "Short encounter",
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(status).toHaveText(name);
    await expect
      .poll(peak, { intervals: [20, 30, 45], timeout: 2000 })
      .toBeGreaterThan(0.001);
    await page.getByRole("button", { name: "Stop all" }).click();
    await expect(status).toHaveText("Ready");
    await expect.poll(peak).toBeLessThan(0.0001);
  }
  await page.getByRole("button", { name: "Mute all" }).click();
  await page.getByRole("button", { name: "Short encounter" }).click();
  await expect(status).toHaveText("Short encounter");
  expect(await peak()).toBeLessThan(0.0001);
  await page.getByRole("button", { name: "Mute all" }).click();
  await expect.poll(peak).toBeGreaterThan(0.001);
  expect(errors).toEqual([]);
});

test("loop drafts crossfade, keep a continuous seam and play under the Eclipse demo", async ({
  page,
}) => {
  await observeOutput(page);
  await page.goto("/Audio-Sampler.html");
  const status = page.getByRole("status");
  for (const name of ["The Hall", "Gauntlet map", "Combat"]) {
    const track = page.getByRole("button", { name, exact: true });
    await track.click();
    await expect(track).toHaveAttribute("aria-pressed", "true");
    await expect(status).toHaveText(name + " · looping");
  }
  const loops = await page.evaluate(() => window.samplerOutput.loops());
  expect(loops).toHaveLength(3);
  expect(loops.map(({ stopping }) => stopping)).toEqual([true, true, false]);
  for (const loop of loops) {
    expect(loop.duration).toBeGreaterThan(20);
    expect(loop.seam).toBeLessThan(0.015);
  }
  const music = page.getByRole("slider", { name: "Music" });
  const peak = () => page.evaluate(() => window.samplerOutput.peak());
  await expect.poll(peak).toBeGreaterThan(0.002);
  await music.press("Home");
  await expect.poll(peak).toBeLessThan(0.0001);
  await page.getByRole("button", { name: "Eclipse over music" }).click();
  await expect(status).toHaveText("Combat · looping / Eclipse over music");
  await expect
    .poll(() => page.evaluate(() => window.samplerOutput.peak()))
    .toBeGreaterThan(0.002);
  await expect(status).toHaveText("Combat · looping");
  await expect.poll(peak).toBeLessThan(0.0001);
  expect(await page.evaluate(() => window.samplerOutput.loops())).toHaveLength(
    3,
  );
  await page.getByRole("button", { name: "Combat", exact: true }).click();
  await expect(status).toHaveText("Ready");
});

test("the six regional battles have distinct offline loops and Eclipse keeps the selected region", async ({
  page,
  context,
}) => {
  await observeOutput(page);
  await context.setOffline(true);
  await page.goto(sampler);
  const status = page.getByRole("status");
  const region = page.getByRole("region", { name: "Biome combat loops" });
  const peak = () => page.evaluate(() => window.samplerOutput.peak());
  const selection = [
    "Ashen Village",
    "Blackwood",
    "Forgotten Cemetery",
    "Sunken Abbey",
    "Frozen Pass",
    "Obsidian Keep",
  ];
  await expect(region.getByRole("button")).toHaveCount(selection.length);
  for (const name of selection) {
    await region.getByRole("button", { name, exact: true }).click();
    await expect(status).toHaveText(name + " · looping");
    await expect(region.getByRole("button", { pressed: true })).toHaveCount(1);
    await expect.poll(peak).toBeGreaterThan(0.002);
  }
  await page.getByRole("button", { name: "Eclipse over music" }).click();
  await expect(status).toHaveText(
    "Obsidian Keep · looping / Eclipse over music",
  );
  const loops = await page.evaluate(() => window.samplerOutput.loops());
  expect(loops).toHaveLength(selection.length);
  expect(new Set(loops.map(({ fingerprint }) => fingerprint)).size).toBe(
    selection.length,
  );
  for (const { seam } of loops) expect(seam).toBeLessThan(0.015);
  await page.getByRole("button", { name: "Gauntlet map", exact: true }).click();
  await expect(status).toHaveText("Gauntlet map · looping");
  await expect(region.getByRole("button", { pressed: true })).toHaveCount(0);
});

test.describe("phone sampler", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 660 } });

  test("first tap plays audio and each mix control persists through reload", async ({
    page,
  }) => {
    await observeOutput(page);
    await page.goto("/Audio-Sampler.html");
    const music = page.getByRole("slider", { name: "Music" });
    const effects = page.getByRole("slider", { name: "Effects" });
    const mute = page.getByRole("button", { name: "Mute all" });
    const status = page.getByRole("status");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await expect(music).toHaveValue("52");
    await expect(effects).toHaveValue("68");
    await page.getByRole("button", { name: "The Hall", exact: true }).tap();
    await expect(status).toHaveText("The Hall · looping");
    await expect
      .poll(() => page.evaluate(() => window.samplerOutput.peak()))
      .toBeGreaterThan(0.001);
    await music.press("End");
    await effects.press("Home");
    await mute.tap();
    await page.reload();
    await expect(music).toHaveValue("100");
    await expect(effects).toHaveValue("0");
    await expect(mute).toHaveAttribute("aria-pressed", "true");
    await expect(status).toHaveText("Ready");
  });
});
