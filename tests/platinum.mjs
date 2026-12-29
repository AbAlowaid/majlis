import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config as C, platinumAt } from "../config.ts";
const base = process.env.URL || "http://localhost:8000";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw Error("Local test only");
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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  const room = await (await page.request.get(base + "/api/home")).json();
  let count = 29;
  await page.route("**/api/home*", (route) =>
    route.fulfill({
      json: {
        ...room,
        gifts: Array.from({ length: count }, (_, i) => ({
          ...room.gifts[i % room.gifts.length],
          id: "gift" + i,
        })),
      },
    }),
  );
  for (count of [29, 30, 31]) {
    await page.goto(base + (count === 31 ? "/?2d" : "/"), {
      waitUntil: "networkidle",
    });
    if (count !== 31) await page.locator("canvas[data-engine]").waitFor();
    else {
      await page.locator(".flat.platinum-family").waitFor();
      assert.equal(await page.locator(".flatWater,.chandelier").count(), 0);
      const scene = page.locator(".scenery");
      const image = () =>
        scene.evaluate((el) => getComputedStyle(el).backgroundImage);
      assert.match(await image(), /flat-platinum\.webp/);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(650);
      assert.match(await image(), /wide-platinum\.webp/);
      await page.screenshot({ path: "qa/platinum-desktop.png" });
      await page.setViewportSize({ width: 390, height: 844 });
    }
    await page.waitForTimeout(1350);
    const reward = page.locator(".milestone");
    assert.match(
      await reward.innerText(),
      new RegExp(count < platinumAt ? C.ui.oneMore : C.ui.platinum),
    );
    if (count >= platinumAt)
      assert.match(await reward.innerText(), /جائزة مميزة!/);
    await page.screenshot({ path: "qa/milestone" + count + ".png" });
    await reward.click();
    const level = page.locator(".line.platinum");
    assert.equal(
      await level.locator("small").count(),
      count < platinumAt ? 0 : 1,
    );
    assert.ok(
      (await level.innerText()).includes(
        count < platinumAt ? C.stages.at(-1)[1] : C.ui.platinum,
      ),
    );
    await page.waitForTimeout(500);
    await page.screenshot({ path: "qa/platinum" + count + ".png" });
  }
  assert.deepEqual(errors, []);
  console.log("Locked at 29, platinum at 30, 2D phone and desktop at 31");
} finally {
  await browser.close();
}
