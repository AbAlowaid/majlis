import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config as C } from "../config.ts";
const origin = process.env.URL || "http://localhost:8000";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--autoplay-policy=no-user-gesture-required",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(9000);
  const errors = [],
    network = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => network.push(req.url()));
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.waitForSelector("canvas[data-engine]");
  await page.waitForTimeout(1200);
  assert(
    !network.some((url) => url.includes("ytimg.com") || url.includes("surah-")),
  );
  assert(network.some((url) => url.endsWith("/audio/courtyard.mp3")));
  await page.getByLabel(C.ui.mute, { exact: true }).click();
  await page.getByLabel(C.ui.unmute, { exact: true }).waitFor();
  assert.equal((await page.locator("header .brand").innerText()).trim(), "");
  assert.equal(await page.locator("header .brand img").count(), 1);
  await page.touchscreen.tap(44, 285);
  assert.equal(
    await page.locator("canvas").getAttribute("data-last-action"),
    "tv",
  );
  const panel = page.locator(".television");
  await panel.waitFor();
  const watch = panel.locator(".tv-watch");
  await page.waitForTimeout(1600);
  const action = async (x, y, name) => {
    await page.touchscreen.tap(x, y);
    assert.equal(
      await page.locator("canvas").getAttribute("data-last-action"),
      name,
    );
  };
  await action(317, 292, "tvNext");
  assert.equal(
    await panel.locator(".tv-program strong").innerText(),
    C.television[1].name,
  );
  await action(317, 353, "tvPrev");
  assert.equal(
    await panel.locator(".tv-program strong").innerText(),
    C.television[0].name,
  );
  assert.equal(await page.locator("iframe").count(), 0);
  assert.equal(C.television.length, 6);
  const ids = C.television.flatMap((s) => s.clips.map((c) => c.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const show of C.television) {
    assert(show.clips.length > 10);
    assert(show.clips.every((c) => c.title && /^[\w-]{11}$/.test(c.id)));
  }
  const screen = page.locator(".tv-player iframe");
  const verifyClip = async (channel, clip) => {
    const id = C.television[channel].clips[clip].id;
    await page.waitForSelector('iframe[src*="/embed/' + id + '"]');
    assert.equal(await screen.count(), 1);
    const url = new URL(await screen.getAttribute("src"));
    assert.equal(url.origin, "https://www.youtube-nocookie.com");
    assert.equal(url.searchParams.get("playsinline"), "1");
    assert.equal(url.searchParams.get("origin"), origin);
    assert.equal(
      await panel.locator(".tv-program small").innerText(),
      C.television[channel].clips[clip].title,
    );
    assert.equal(page.context().pages().length, 1);
  };
  await action(154, 354, "tvWatch");
  await verifyClip(0, 0);
  const first = await screen.elementHandle();
  const frame = await first.contentFrame();
  const currentTime = () =>
    frame.evaluate(() =>
      document.querySelector("#movie_player").getCurrentTime(),
    );
  await frame.waitForFunction(
    () => document.querySelector("#movie_player")?.getCurrentTime?.() > 0.3,
    null,
    { timeout: 18000 },
  );
  const started = await currentTime();
  assert.equal(
    await frame.evaluate(() =>
      document.querySelector("#movie_player").isMuted(),
    ),
    true,
  );
  await panel.locator(".tv-back").tap();
  await page.waitForTimeout(1500);
  assert((await screen.boundingBox()).width < 80);
  assert((await currentTime()) > started);
  await page.getByLabel(C.ui.unmute, { exact: true }).click();
  await frame.waitForFunction(
    () => !document.querySelector("#movie_player").isMuted(),
    null,
    { timeout: 5000 },
  );
  await page.locator(".cta .gold").tap();
  await page.waitForTimeout(1100);
  assert((await screen.boundingBox()).width > 75);
  const inEditor = await currentTime();
  await page.getByLabel(C.ui.close, { exact: true }).first().click();
  await page.waitForTimeout(1500);
  await page.touchscreen.tap(44, 285);
  await panel.waitFor();
  await page.waitForTimeout(1400);
  assert((await currentTime()) > inEditor);
  assert.equal(
    await screen.evaluate((f, initial) => f === initial, first),
    true,
  );
  assert((await screen.boundingBox()).width > 235);
  await action(346, 268, "tvNext");
  await verifyClip(1, 0);
  await action(346, 338, "tvPrev");
  await verifyClip(0, 0);
  await panel.getByLabel(C.ui.prevClip).tap();
  await verifyClip(0, 11);
  await panel.getByText(C.ui.switchClip).tap();
  await verifyClip(0, 0);
  await panel.getByLabel(C.ui.tvStop).tap();
  await screen.waitFor({ state: "detached" });
  await watch.waitFor();
  await page.waitForTimeout(1100);
  await page.mouse.move(256, 360);
  await page.mouse.down();
  await page.mouse.move(115, 362, { steps: 8 });
  await page.mouse.up();
  assert.equal(
    await panel.locator(".tv-program strong").innerText(),
    C.television[1].name,
  );
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  await page.goto(origin + "/?2d", { waitUntil: "networkidle" });
  await page.locator(".flat-tv").tap();
  await panel.locator(".tv-static").tap();
  await verifyClip(0, 0);
  await panel.locator(".tv-back").tap();
  await page.locator(".flat-radio").tap();
  await screen.waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log(
    "TV passed on " +
      origin +
      ": " +
      ids.length +
      " distinct IDs, playback, zoom, gifts, mute, knobs, power, swipes, 2D and radio handover",
  );
} finally {
  await browser.close();
}
