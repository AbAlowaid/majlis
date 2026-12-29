import { chromium } from "playwright";
import assert from "node:assert/strict";
import { inviteText } from "../config.ts";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [390, 1366]) {
    const mobile = width === 390,
      height = mobile ? 844 : 768;
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      ...(mobile
        ? {
            userAgent:
              "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/128.0 Mobile Safari/537.36",
          }
        : {}),
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.URL || "http://localhost:8000");
    const canvas = page.locator("canvas[data-engine]");
    await canvas.waitFor();
    await page.getByLabel("إخفاء تفاصيل المجلس").click();
    await page.waitForTimeout(1300);
    assert.equal(await page.locator(".invitation").count(), 0);
    assert.equal(Math.round((await canvas.boundingBox()).height), height);
    await page.screenshot({ path: "qa/explore-" + width + ".png" });
    if (!mobile) {
      await page.mouse.move(470, 450);
      await page.mouse.down();
      await page.mouse.move(990, 564, { steps: 24 });
      await page.mouse.up();
      await page.mouse.wheel(0, -100);
      await page.waitForTimeout(600);
      await page.screenshot({ path: "qa/drag.png" });
      await canvas.press("Home");
    }
    await page.getByLabel("إظهار تفاصيل المجلس").click();
    await page.getByText("أهل المجلس", { exact: true }).first().click();
    const input = page.locator(".relative-name input");
    await input.fill("سلمان");
    await page.locator(".members button").nth(1).click();
    await input.fill("فهد");
    await page.waitForTimeout(900);
    await page.screenshot({ path: "qa/names-" + width + ".png" });
    await page.getByText("طبّق عندي").click();
    await page.waitForTimeout(1300);
    await page.screenshot({ path: "qa/named-" + width + ".png" });
    await page.locator("nav .share").click();
    const link = new URL(
      await page.getByText("مشاركة عبر واتساب").getAttribute("href"),
    );
    assert.equal(
      link.hostname,
      mobile ? "api.whatsapp.com" : "web.whatsapp.com",
    );
    assert.equal(link.pathname, "/send");
    assert(!link.searchParams.has("phone"));
    const address = await page
      .getByLabel("رابط المجلس", { exact: true })
      .inputValue();
    const text = link.searchParams.get("text");
    assert(text.endsWith("\n\n" + address));
    for (const [room, lines] of [
      [
        { owner: true },
        [
          "*ادخل مجلسي واكتب رسالة لي* 💌",
          "وماراح اعرف وش كتبت الا مع مغرب أول يوم من رمضان 🌙",
        ],
      ],
      [{ owner: true, open: true }, ["*ادخل مجلسي واكتب رسالة لي* 💌"]],
      [
        { owner: false, season: "eid" },
        [
          "*ادخل مجلس نورة واكتب رسالة* 💌",
          "وماراح تنفتح الا مع مغرب أول أيام العيد 🌙",
        ],
      ],
    ])
      assert.equal(
        inviteText({ name: "نورة", season: "ramadan", open: false, ...room }),
        lines.join("\n\n"),
      );
    assert(!link.href.includes("owner"));
    assert.deepEqual(errors, []);
    console.log(width, "explore, names, WhatsApp link passed");
    await page.close();
  }
} finally {
  await browser.close();
}
