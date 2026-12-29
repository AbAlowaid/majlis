import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("qa", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const origin = process.env.URL || "http://localhost:8000";
const errors = [];
try {
  for (const width of [390, 1366]) {
    const mobile = width === 390;
    const p = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 768 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    let region = 0;
    await p.addInitScript(() => {
      localStorage.setItem(
        "majlis-time",
        new URL(location.href).searchParams.get("period") || "1",
      );
      window.greetings = [];
      const proto = CanvasRenderingContext2D.prototype,
        fill = proto.fillText;
      proto.fillText = function (...args) {
        if (this.canvas.width === 1024 && this.canvas.height === 288)
          window.sign = args[0];
        if (this.canvas.width === 384 && this.canvas.height === 132)
          window.greetings.push(args[0]);
        return fill.apply(this, args);
      };
    });
    await p.route("**/api/home*", async (route) => {
      const response = await route.fetch(),
        data = await response.json();
      data.region = region;
      data.name = region === 4 ? "عبدالله بن عبدالرحمن سعد" : "جزل";
      if (region === 1)
        while (data.gifts.length < 30)
          data.gifts.push({ ...data.gifts[0], id: "test" + data.gifts.length });
      await route.fulfill({ json: data });
    });
    for (region = 0; region < 5; region++) {
      await p.goto(origin + "/?period=" + [0, 3, 1, 2, 1][region]);
      const scene = p.locator("canvas[data-engine]");
      await scene.waitFor();
      await p.waitForFunction(() => window.sign);
      assert.equal(
        await p.evaluate(() => window.sign),
        region === 4 ? "مجلس عبدالله بن عبدالرحمن سعد" : "مجلس جزل",
      );
      await p.waitForTimeout(1650);
      const greetings = await p.evaluate(() => window.greetings);
      assert(greetings.includes("السلام عليكم"));
      assert(greetings.includes("عساكم بخير؟"));
      assert(!greetings.includes("جزل"));
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({
        path: "qa/region-" + region + "-" + width + ".png",
      });
      if (region === 4 || region === 2) {
        for (let i = 0; i < 9; i++) await scene.press("ArrowRight");
        await scene.press("ArrowUp");
        await scene.press("ArrowUp");
        await p.waitForTimeout(850);
        await p.screenshot({
          path: "qa/reverse-" + region + "-" + width + ".png",
        });
      }
      console.log(width, region, "rendered");
    }
    await p.emulateMedia({ reducedMotion: "reduce" });
    region = 0;
    await p.goto(origin);
    await p.locator("canvas[data-engine]").waitFor();
    for (const id of ["door", "window", "cannon", "camel"]) {
      await p.locator(".keyboard-scene ." + id).evaluate((el) => el.click());
      assert.equal(
        await p.locator("canvas[data-engine]").getAttribute("data-last-action"),
        id,
      );
    }
    await p.getByText("افتح مجلسك", { exact: true }).click();
    await p.locator(".panel input").first().fill("نورة");
    await p.waitForFunction(() => window.sign === "مجلس نورة");
    await p.waitForTimeout(750);
    await p.screenshot({ path: "qa/naming-" + width + ".png" });
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Five regions, long and live signs, phone, desktop and reduced motion passed",
  );
} finally {
  await browser.close();
}
