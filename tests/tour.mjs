import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 140));
  });
  p.setDefaultTimeout(6000);
  const shot = async (n) => {
    await p.waitForTimeout(800);
    await p.screenshot({ path: "qa/" + n + ".png" });
  };
  await p.goto(process.env.URL || "http://localhost:8787/", {
    waitUntil: "networkidle",
  });
  await shot("jzl");
  assert.equal(await p.locator("h1").innerText(), "مجلس جزل");
  if (await p.getByLabel("تشغيل الصوت").count())
    await p.getByLabel("تشغيل الصوت").click();
  await p.locator(".tour-button").click();
  await shot("tour");
  await p.getByLabel("لف يمين").click();
  await shot("angle");
  await p.mouse.move(200, 270);
  await p.mouse.down();
  await p.mouse.move(120, 498, { steps: 9 });
  await p.mouse.up();
  await shot("high");
  await p.getByLabel("رجّع المنظر").click();
  await p.setViewportSize({ width: 1366, height: 768 });
  await shot("tour-desktop");
  await p.getByText("رجوع", { exact: true }).click();
  await shot("jzl-desktop");
  console.log(
    await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((e) => e.name.includes("/audio/"))
        .map((e) => [e.name, e.transferSize]),
    ),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
