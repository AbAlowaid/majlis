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
      hasTouch: true,
    });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const origin = process.env.URL || "http://localhost:8000";
    const base = await (await p.request.get(origin + "/api/home")).json();
    const account = {
      coupon: "",
      participant: false,
      sent: false,
      count: 0,
      claim: null,
    };
    const room = {
      ...base,
      account,
      demo: false,
      local: false,
      owner: false,
      official: false,
      gifts: [],
      sitekey: "",
    };
    await p.route("**/api/home", (r) => r.fulfill({ json: room }));
    let form;
    await p.route("**/api/contact/*", (r) => {
      form = r.request().postDataJSON();
      account.participant = true;
      return r.fulfill({ json: { ok: true } });
    });
    await p.goto(origin);
    assert.equal(await p.getByText(/Google|دخول/).count(), 0);
    room.owner = true;
    account.count = 9;
    await p.reload();
    await p.locator(".milestone").waitFor();
    assert.equal(await p.locator(".ticket").count(), 0);
    account.count = 10;
    account.coupon = "TEST-ONLY";
    await p.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await p.locator(".ticket .gold").click();
    assert.equal(await p.locator(".tear strong").innerText(), "TEST-ONLY");
    await p.waitForTimeout(450);
    await p.screenshot({ path: "qa/coupon-" + width + ".png" });
    await p.reload();
    await p.locator(".coupon-link").click();
    await p.locator(".tear").waitFor();
    account.count = 30;
    await p.reload();
    await p.locator("[name=name]").fill("نورة");
    await p.locator("[name=phone]").fill("0500000000");
    await p.locator("[name=city]").fill("الرياض");
    await p.screenshot({ path: "qa/profiling-" + width + ".png" });
    await p.getByText("احفظ بياناتي").tap();
    await p.locator(".contact-card button.gold").waitFor();
    await p.locator("[name=phone]").waitFor({ state: "hidden" });
    assert.equal(form.marketing, false);
    account.claim = { code: "ABC123", redeemed: null };
    await p.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    const link = p.locator(".contact-card a");
    await link.waitFor();
    const url = new URL(await link.getAttribute("href"));
    assert.equal(url.origin + url.pathname, "https://wa.me/966550077443");
    assert.match(url.searchParams.get("text"), /ABC123/);
    assert(!url.href.includes("owner="));
    await p.waitForTimeout(900);
    await p.screenshot({ path: "qa/rewards-" + width + ".png" });
    assert.deepEqual(errors, []);
    await p.close();
    console.log(width, "Coupon, profile and WhatsApp claim passed");
  }
} finally {
  await browser.close();
}
