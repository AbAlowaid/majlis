import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.URL || "http://localhost:8000";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [],
    files = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().includes("/audio/")) files.push(new URL(r.url()).pathname);
  });
  await page.addInitScript(() => {
    const Base = Audio;
    window.Audio = class extends Base {
      constructor() {
        super();
        window.player = this;
      }
    };
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  assert.deepEqual(files, []);
  const waitPlaying = async (chapter) =>
    page.waitForFunction(
      (n) =>
        window.player?.currentSrc.endsWith("surah-" + n + ".mp3") &&
        !window.player.paused &&
        window.player.currentTime > 0.1,
      chapter,
      { timeout: 12000 },
    );
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await page.touchscreen.tap(335, 383);
  await waitPlaying(112);
  await page.screenshot({ path: "qa/radio.png" });
  await tap("إيقاف التلاوة مؤقتًا");
  const elapsed = await page.evaluate(() => player.currentTime);
  assert.ok(await page.evaluate(() => player.paused));
  await tap("متابعة التلاوة");
  await waitPlaying(112);
  await page.waitForFunction((t) => player.currentTime > t + 0.1, elapsed);
  for (const n of [113, 114, 105, 106, 107, 108, 109, 110, 111, 112]) {
    await page.evaluate(() => (player.currentTime = player.duration - 0.42));
    await waitPlaying(n);
    const title = page.locator(".recitation b");
    assert.ok(await title.evaluate((b) => b.scrollWidth <= b.clientWidth));
    console.log(n, await title.textContent());
  }
  await page.touchscreen.tap(335, 383);
  await waitPlaying(113);
  await tap("السورة التالية");
  await waitPlaying(114);
  await tap("كتم الصوت");
  assert.equal(await page.evaluate(() => player.paused), true);
  await tap("تشغيل الصوت");
  await waitPlaying(114);
  await tap("حط عطرك");
  assert.equal(await page.evaluate(() => player.paused), true);
  await tap("إغلاق");
  await tap("متابعة التلاوة");
  await waitPlaying(114);
  await tap("إطفاء الراديو");
  assert.ok(
    await page.evaluate(() => player.paused && !player.getAttribute("src")),
  );
  assert.ok(files.every((f) => f.includes("surah-")));
  assert.deepEqual(errors, []);
  console.log("Radio controls, lazy audio, and complete playlist passed", url);
} finally {
  await browser.close();
}
