import { test, expect } from "@playwright/test";
import { generateMap } from "../src/gauntlet.js";
import { newRun } from "../src/run.js";

function beforeStop(type) {
  const run = newRun(90);
  function pathTo(nodes) {
    for (const node of nodes) {
      if (node.type === type) return [node.id];
      const tail = pathTo(node.next);
      if (tail) return [node.id, ...tail];
    }
    return null;
  }
  run.path = pathTo(generateMap(run.seed)[0]).slice(0, -1);
  return run;
}

async function observeMusic(page) {
  await page.addInitScript(() => {
    const Context = window.AudioContext || window.webkitAudioContext;
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    const connect = AudioNode.prototype.connect;
    const tracks = new Map();
    const events = (window.screenMusic = []);
    let output;
    window.screenMusicPeak = () => {
      if (!output) return 0;
      const samples = new Float32Array(output.fftSize);
      output.getFloatTimeDomainData(samples);
      return Math.max(...samples.map(Math.abs));
    };
    AudioNode.prototype.connect = function (target, ...args) {
      if (
        target === this.context.destination &&
        this.context instanceof Context
      ) {
        output = this.context.createAnalyser();
        connect.call(this, output);
      }
      return connect.call(this, target, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (
      when = 0,
      offset = 0,
      ...args
    ) {
      if (this.loop) {
        const id = tracks.size;
        tracks.set(this, id);
        events.push({
          event: "start",
          id,
          when,
          duration: (this.loopEnd || this.buffer.duration) - this.loopStart,
        });
      }
      return start.call(this, when, offset, ...args);
    };
    AudioBufferSourceNode.prototype.stop = function (when = 0) {
      if (tracks.has(this))
        events.push({ event: "stop", id: tracks.get(this), when });
      return stop.call(this, when);
    };
  });
}

const events = (page) => page.evaluate(() => window.screenMusic);
const peak = (page) => page.evaluate(() => window.screenMusicPeak());

async function openMap(page, stop) {
  await observeMusic(page);
  await page.goto("/");
  await page.evaluate(
    (run) => localStorage.setItem("gauntlet.v1", JSON.stringify(run)),
    beforeStop(stop),
  );
  const local = page.waitForResponse((response) =>
    new URL(response.url()).pathname.endsWith("/music/fire.mp3"),
  );
  await page.locator("#hall .audio-controls summary").tap();
  expect((await local).ok()).toBe(true);
  await expect.poll(() => events(page)).toHaveLength(1);
  await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
  expect((await events(page))[0].duration).toBeCloseTo(64, 3);
  await page.getByRole("button", { name: "The Gauntlet", exact: true }).tap();
  await expect(
    page.getByRole("region", { name: "Gauntlet route" }),
  ).toBeVisible();
}

test.describe("screen music on a touch viewport", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 660 } });
  test.describe.configure({ timeout: 60000 });

  test("menu, map, and vendor retain one uninterrupted Fire loop", async ({
    page,
  }) => {
    await openMap(page, "Merchant");
    const initial = await events(page);
    await page.locator(".stop.available.merchant").first().tap();
    await expect(
      page.getByRole("heading", { name: "The Merchant" }),
    ).toBeVisible();
    await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
    expect(await events(page)).toEqual(initial);
    await page.getByRole("button", { name: "Leave shop", exact: true }).tap();
    await expect(
      page.getByRole("region", { name: "Gauntlet route" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Return to hall" }).tap();
    await expect(
      page.getByRole("button", { name: "The Gauntlet", exact: true }),
    ).toBeVisible();
    expect(await events(page)).toEqual(initial);
    await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
  });

  test("camp switches to Sleep Talking and returns to Fire with serialized fades", async ({
    page,
  }) => {
    await openMap(page, "Camp");
    const local = page.waitForResponse((response) =>
      new URL(response.url()).pathname.endsWith("/music/sleep.mp3"),
    );
    await page.locator(".stop.available.camp").first().tap();
    await expect(
      page.getByRole("heading", { name: "The Encampment" }),
    ).toBeVisible();
    expect((await local).ok()).toBe(true);
    await expect.poll(() => events(page)).toHaveLength(3);
    const [, fireStops, sleepStarts] = await events(page);
    expect(fireStops).toMatchObject({ event: "stop", id: 0 });
    expect(sleepStarts.when).toBe(fireStops.when);
    expect(sleepStarts.duration).toBeCloseTo(30.72, 3);
    await page
      .getByRole("button", { name: "Rest · +40% HP", exact: true })
      .tap();
    await expect(
      page.getByRole("region", { name: "Gauntlet route" }),
    ).toBeVisible();
    await expect.poll(() => events(page)).toHaveLength(5);
    const [, , , sleepStops, fireStarts] = await events(page);
    expect(sleepStops).toMatchObject({ event: "stop", id: 1 });
    expect(fireStarts.when).toBe(sleepStops.when);
    expect(fireStarts.duration).toBeCloseTo(64, 3);
    const controls = page.locator(".audio-controls");
    await controls.locator("summary").tap();
    await controls.getByRole("checkbox", { name: "Mute all" }).check();
    await expect.poll(() => peak(page)).toBeLessThan(0.0001);
  });
});
