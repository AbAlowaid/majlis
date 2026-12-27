import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config } from "../config.ts";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(9000);
  await p.goto(process.env.URL || "http://localhost:8000", {
    waitUntil: "networkidle",
  });
  const scene = p.locator("canvas[data-engine]");
  await scene.waitFor();
  await p.waitForTimeout(1250);
  for (const [x, y, id] of [
    [198, 445, "lantern"],
    [276, 83, "cannon"],
    [161, 264, "family1"],
  ]) {
    await p.touchscreen.tap(x, y);
    assert.equal(await scene.getAttribute("data-last-action"), id);
    await p.waitForTimeout(400);
  }
  await p.locator(".family-editor").waitFor();
  await p.waitForTimeout(900);
  assert.match(
    await p.locator(".members button[aria-pressed=true]").innerText(),
    /2/,
  );
  await p.screenshot({ path: "qa/closeup.png" });
  for (let i = 0; i < 3; i++) await p.getByLabel("احذف الفرد").tap();
  await p.waitForTimeout(800);
  assert.equal(await p.getByLabel("احذف الفرد").count(), 0);
  for (let i = 0; i < 5; i++) await p.getByLabel("أضف فرد").tap();
  await p.waitForTimeout(800);
  assert.equal(await p.getByLabel("أضف فرد").count(), 0);
  await p.getByText("طبّق عندي").tap();
  await p.locator(".cta .gold").tap();
  for (const [i, perfume] of config.perfumes.entries()) {
    await p.locator(".shelf button").nth(i).tap();
    const link = p.locator(".product-photo");
    assert.equal(await link.getAttribute("href"), "/go/" + i + "/picker");
    assert.equal(await link.locator("img").getAttribute("src"), perfume.image);
    await link.locator("img").evaluate((img) => img.decode());
    if ([9, 11, 14, 16, 24].includes(i)) {
      await p.waitForTimeout(550);
      await p.screenshot({ path: "qa/prod" + i + ".png" });
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed courtyard taps, 1–6 family members and all picker links and photos",
  );
} finally {
  await b.close();
}
