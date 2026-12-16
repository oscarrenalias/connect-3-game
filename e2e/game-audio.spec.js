import { test, expect } from "@playwright/test";
import { equip, spells } from "../src/abilities.js";
import { start } from "../src/engine.js";

async function observeAudio(page) {
  // Observe the browser's real Web Audio nodes, leaving synthesis and output intact.
  await page.addInitScript(() => {
    const Context = window.AudioContext || window.webkitAudioContext;
    const oscillator = Context.prototype.createOscillator;
    const startBuffer = AudioBufferSourceNode.prototype.start;
    const connect = AudioNode.prototype.connect;
    const probe = (window.audioProbe = { tones: [], loops: [] });
    let output;
    probe.peak = () => {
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
    Context.prototype.createOscillator = function () {
      const node = oscillator.call(this);
      const tune = node.frequency.setValueAtTime.bind(node.frequency);
      const play = node.start.bind(node);
      let pitch;
      node.frequency.setValueAtTime = (frequency, when) => {
        pitch = Math.round(frequency);
        return tune(frequency, when);
      };
      node.start = (...args) => {
        probe.tones.push(pitch);
        return play(...args);
      };
      return node;
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) {
        const samples = this.buffer.getChannelData(0);
        probe.loops.push({
          duration: this.buffer.duration,
          fingerprint: Array.from({ length: 64 }, (_, i) =>
            Math.round(10000 * samples[Math.floor((i * samples.length) / 64)]),
          ),
        });
      }
      return startBuffer.apply(this, args);
    };
  });
}
const tile = (page, index) => page.locator("#cells button").nth(index);
const tones = (page) => page.evaluate(() => window.audioProbe.tones);

test("only an accepted swap plays the board cues and the cascade rises with motion off", async ({
  page,
}) => {
  await observeAudio(page);
  await page.goto("/?seed=0&speed=0&delay=60000");
  const board = page.locator("#board");
  await expect(board).toHaveAttribute("data-turn", "1");
  await tile(page, 0).click();
  await tile(page, 1).click();
  await expect(board).toHaveAttribute("data-turn", "1");
  expect(await tones(page)).toEqual([]);
  await tile(page, 11).click();
  await tile(page, 12).click();
  await expect(board).toHaveAttribute("data-turn", "2");
  await expect(page.locator("#status")).toContainText("Extra turn");
  await expect
    .poll(() => tones(page))
    .toEqual([238, 523, 784, 587, 880, 440, 587]);
  expect(await page.evaluate(() => window.audioProbe.loops)).toEqual([]);
});

test("a spell-driven row clear has no swap, false match, or combat cue", async ({
  page,
}) => {
  await observeAudio(page);
  await page.goto("/?seed=1&debug&speed=0&delay=60000");
  const duel = equip(start(1, 40));
  Object.assign(duel.fighters[0], spells.judgment.cost);
  await page.fill("#json", JSON.stringify(duel));
  await page.click("#load");
  await page.keyboard.press("Escape");
  await page.click("[data-spell=judgment]");
  await tile(page, 24).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await tones(page)).toEqual([]);
});

test.describe("phone audio", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 660 } });

  test("only the main menu has two independent persistent audio switches", async ({
    page,
  }) => {
    await observeAudio(page);
    const loops = () => page.evaluate(() => window.audioProbe.loops);
    const peak = () => page.evaluate(() => window.audioProbe.peak());
    await page.goto("/");
    const controls = page.locator(".audio-controls");
    const effects = controls.getByRole("checkbox", { name: "Sounds" });
    const music = controls.getByRole("checkbox", { name: "Music" });
    await expect(controls.locator("input")).toHaveCount(2);
    await expect(effects).toBeChecked();
    await expect(music).toBeChecked();
    await effects.tap();
    await expect.poll(loops).toHaveLength(1);
    await expect.poll(peak).toBeGreaterThan(0.002);
    const [hall] = await loops();
    await page.getByRole("button", { name: "The Gauntlet", exact: true }).tap();
    await expect(page.locator(".atlas")).toBeVisible();
    await expect(controls).toHaveCount(0);
    await page.getByRole("link", { name: "Return to hall" }).tap();
    await expect(effects).not.toBeChecked();
    await expect.poll(loops).toEqual([hall]);
    await music.tap();
    await expect.poll(peak).toBeLessThan(0.0001);
    await page.reload();
    await expect(music).not.toBeChecked();
    await expect(effects).not.toBeChecked();
    await effects.tap();
    await expect(effects).toBeChecked();
    expect(await loops()).toEqual([]);
    await music.tap();
    await expect.poll(peak).toBeGreaterThan(0.002);
  });
});

test("a previous master mute disables both switches, including board cues", async ({
  page,
}) => {
  await observeAudio(page);
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "wardens-hall.audio.v1",
      JSON.stringify({ music: 52, effects: 68, muted: true }),
    ),
  );
  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: "Sounds" }),
  ).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Music" })).not.toBeChecked();
  await page.goto("/?seed=0&speed=0&delay=60000");
  await tile(page, 11).click();
  await tile(page, 12).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await tones(page)).toEqual([]);
  await page.locator("#restart").click();
  await expect(page.locator(".audio-controls")).toHaveCount(0);
});
