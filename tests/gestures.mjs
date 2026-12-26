import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  });
  page.setDefaultTimeout(6000);
  const cdp = await page.context().newCDPSession(page);
  await page.goto(process.env.URL || "http://localhost:8000/", {
    waitUntil: "networkidle",
  });
  assert.equal(await page.title(), "مجلس جزل");
  assert.equal(
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((t) => t.name.includes("/audio/")),
    ),
    false,
  );
  const canvas = page.locator(".world canvas");
  await canvas.waitFor();
  await page.waitForTimeout(1150);
  await canvas.press("ArrowRight");
  await page.waitForTimeout(750);
  await page.touchscreen.tap(240, 192);
  assert.equal(await canvas.getAttribute("data-last-action"), "door");
  await page.waitForTimeout(800);
  await page.screenshot({ path: "qa/side-door.png" });
  await page.locator(".tour-button").tap();
  await page.waitForSelector("canvas[data-engine]");
  await page.waitForTimeout(850);
  const touch = (type, d) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: d
        ? [
            { x: 195 - d, y: 425, id: 1 },
            { x: 195 + d, y: 425, id: 2 },
          ]
        : [],
    });
  await touch("touchStart", 43);
  for (let d = 44; d < 95; d += 7) await touch("touchMove", d);
  await touch("touchEnd");
  await page.waitForTimeout(740);
  assert.equal(await page.locator(".gift-caption").count(), 0);
  await page.screenshot({ path: "qa/pinch.png" });
  await page.getByLabel("رجّع المنظر").tap();
  await page.waitForTimeout(700);
  await page.touchscreen.tap(195, 436);
  await page.locator(".gift-caption").waitFor();
  await page.screenshot({ path: "qa/selected.png" });
  console.log("Tapped gift", await page.locator(".gift-caption").innerText());
  await page.locator(".gift-caption").tap();
  assert.equal(await page.locator(".row").count(), 6);
  await page.getByLabel("إغلاق").tap();
  await page.getByText("رجوع", { exact: true }).tap();
  console.log("Gesture tests passed");
} finally {
  await browser.close();
}
