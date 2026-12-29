import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.URL;
const local = /^http:\/\/localhost:\d+$/.test(url);
if (!local && !/^https:\/\/[a-z-]+\.trycloudflare\.com$/.test(url))
  throw Error("Use a Quick Tunnel URL");
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const visitor = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
let room;
try {
  await page.goto(url, { waitUntil: "networkidle" });
  assert.equal(await page.title(), "مجلس جزل");
  await page.screenshot({ path: "qa/public.png" });
  for (const path of ["/admin", "/api/admin"])
    assert.equal(
      (await page.request.get(url + path)).status(),
      local && path === "/admin" ? 200 : 404,
    );
  const sample = await (
    await page.request.get(url + "/api/home?preview=1")
  ).json();
  assert.equal(sample.local, local);
  assert.equal(sample.open, true);
  assert.ok(sample.demo && sample.gifts.length > 0);
  await page.getByRole("link", { name: "جرّب الفتح" }).click();
  await page.waitForURL(url + "/demo");
  await page
    .getByRole("button", { name: "افتح هداياك" })
    .click({ timeout: 11000 });
  await page.locator(".revealed blockquote").waitFor();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "qa/public-open.png" });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByText("افتح مجلسك", { exact: true }).click();
  await page.locator("input").first().fill("تجربة");
  await page.getByText("جهّز رابط مجلسي").click();
  const input = page.getByLabel("رابط المجلس", { exact: true });
  await input.waitFor({ timeout: 9000 });
  room = await input.inputValue();
  assert.equal(new URL(room).origin, url);
  await visitor.goto(room, { waitUntil: "networkidle" });
  assert.ok(
    (
      await visitor.locator('meta[property="og:image"]').getAttribute("content")
    ).startsWith(url + "/og/"),
  );
  await visitor.getByText("اكتب رسالتك", { exact: true }).click();
  await visitor.getByText("اكتب رسالتك", { exact: true }).click();
  await visitor.locator(".messages button").first().click();
  await visitor.locator("input").fill("اختبار");
  await visitor.getByText("حط الهدية في المجلس").click();
  await visitor.getByText("افتح مجلسك أنت بعد").waitFor({ timeout: 9000 });
  await page.reload({ waitUntil: "networkidle" });
  // Reloading on the share page must not lose the coupon popup.
  await page.locator(".promise").waitFor();
  await page.getByRole("button", { name: "إغلاق", exact: true }).click();
  assert.equal(
    await page.locator(".hero-tools button").first().innerText(),
    "1 هدية",
  );
  const locked = await page.evaluate(async () => {
    const id = location.pathname.split("/")[2];
    return (
      await fetch("/api/room/" + id + "?preview=1", {
        headers: {
          Authorization: "Bearer " + localStorage.getItem("majlis:" + id),
        },
      })
    ).json();
  });
  assert.equal(locked.open, false);
  assert.equal(locked.owner, true);
  assert.equal(locked.gifts.length, 1);
  assert.ok(!("message" in locked.gifts[0]) && !("perfume" in locked.gifts[0]));
  console.log(
    "Verified public trial, personal lock, homepage, admin restrictions, shared link, OG and delivery.",
  );
} finally {
  if (room) {
    const id = new URL(room).pathname.split("/").pop();
    const removed = await page.evaluate(
      async (id) =>
        (
          await fetch("/api/delete/" + id, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + localStorage.getItem("majlis:" + id),
            },
            body: "{}",
          })
        ).status,
      id,
    );
    console.log("Test room cleanup", removed);
  }
  await browser.close();
}
