import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const origin = process.env.URL || "http://localhost:8000";
  const base = await (await p.request.get(origin + "/api/home")).json();
  const account = {
    client: "fake",
    signed: true,
    participant: null,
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
  await p.route("**/api/contact", (r) => {
    account.participant = r.request().postDataJSON();
    return r.fulfill({ json: { ok: true } });
  });
  await p.goto(origin);
  await p.getByText("حسابي", { exact: true }).first().tap();
  await p.locator("[name=name]").fill("نورة");
  await p.locator("[name=phone]").fill("0500000000");
  await p.locator("[name=city]").fill("الرياض");
  await p.screenshot({ path: "qa/profiling.png" });
  await p.getByText("احفظ بياناتي").tap();
  await p.locator(".contact-card").waitFor({ state: "hidden" });
  assert.equal(account.participant.marketing, false);
  room.owner = true;
  account.count = 30;
  account.claim = { code: "ABC123", redeemed: null };
  await p.reload();
  const link = p.locator(".contact-card a");
  await link.waitFor();
  const url = new URL(await link.getAttribute("href"));
  assert.equal(url.origin + url.pathname, "https://wa.me/966550077443");
  assert.match(url.searchParams.get("text"), /ABC123/);
  assert(!url.href.includes("owner="));
  await p.waitForTimeout(900);
  await p.screenshot({ path: "qa/rewards.png" });
  assert.deepEqual(errors, []);
  console.log("Profile and WhatsApp claim passed");
} finally {
  await browser.close();
}
