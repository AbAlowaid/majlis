import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [390, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 768 },
      isMobile: width === 390,
      hasTouch: width === 390,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.goto(process.env.URL || "http://localhost:8000");
    await p.locator("canvas[data-engine]").waitFor();
    await p.getByText("أهل المجلس", { exact: true }).first().click();
    await p.locator(".members button").first().click();
    const tab = (t) =>
      p.locator(".wardrobe").getByText(t, { exact: true }).click();
    const select = (label, value) =>
      p
        .locator(".family-fields label")
        .filter({ hasText: label })
        .locator("select")
        .selectOption(String(value));
    await select("الحجم", 2);
    await tab("اللبس");
    await select("طراز اللبس", 2);
    await select("فوق الثوب", 2);
    await p.getByLabel("القماش 9", { exact: true }).click();
    await p.waitForTimeout(500);
    await p.screenshot({ path: "qa/editor-" + width + ".png" });
    await tab("الغطاء");
    await select("غطاء الرأس", 6);
    await tab("الشعر");
    await select("التسريحة", 2);
    await select("اللحية", 3);
    await tab("الإضافات");
    await select("النظارة", 2);
    await select("في اليد", 4);
    await select("الحلي", 2);
    await p.locator(".members button").nth(3).click();
    assert.equal(await p.locator(".wardrobe").getByText("الشعر").count(), 0);
    await p.locator(".members button").first().click();
    await tab("الشعر");
    assert.equal(
      await p.locator(".family-fields select").last().inputValue(),
      "3",
    );
    assert(
      await p
        .locator(".panel")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    );
    await p.getByText("طبّق عندي").click();
    await p.waitForTimeout(800);
    assert.deepEqual(errors, []);
    await p.close();
    console.log(width, "wardrobe passed");
  }
} finally {
  await browser.close();
}
