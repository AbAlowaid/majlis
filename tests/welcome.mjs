// The 10-gift coupon popup: once, right after creation, for the owner only.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const origin = process.env.URL || "http://localhost:8000";
if (new URL(origin).hostname !== "localhost") throw Error("Local preview only");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const viewport = { width: 390, height: 844 };
const owner = await browser.newContext({ viewport });
const guest = await browser.newContext({ viewport });
let id;
try {
  const p = await owner.newPage();
  p.setDefaultTimeout(9000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(origin);
  await p.locator(".cta .secondary").click();
  await p.locator(".panel input").first().fill("نورة");
  await p.getByRole("button", { name: "جهّز رابط مجلسي" }).click();
  const popup = p.locator(".promise");
  const close = () =>
    p.getByRole("button", { name: "إغلاق", exact: true }).click();
  // The share page comes first and stays free of the popup.
  await p.locator("#invite-link").waitFor();
  id = new URL(p.url()).pathname.split("/")[2];
  await p.waitForTimeout(1200);
  assert.equal(await popup.count(), 0);
  await close();
  await popup.waitFor();
  assert.equal(await popup.locator(".slots span").count(), 10);
  await p.waitForTimeout(700);
  await p.screenshot({ path: "qa/welcome-sparkle.png" });
  // Going back to share and closing again doesn't repeat it.
  await popup.getByRole("button", { name: "شارك مجلسي" }).click();
  await p.locator("#invite-link").waitFor();
  await close();
  await p.locator(".cta").waitFor();
  await p.waitForTimeout(1200);
  assert.equal(await popup.count(), 0);
  await p.reload();
  await p.locator(".cta").waitFor();
  await p.waitForTimeout(1200);
  assert.equal(await popup.count(), 0);
  // A reload on the share page keeps it due.
  const due = (page) =>
    page.evaluate((id) => localStorage.setItem("majlis:goal" + id, "1"), id);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await due(p);
    await p.reload();
    await popup.waitFor();
    await p.waitForTimeout(2400);
    await p.screenshot({ path: "qa/welcome-" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const button = popup.locator(".gold");
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    assert(box.y >= 0 && box.y + box.height <= height, "button " + width);
  }
  const q = await guest.newPage();
  await q.goto(origin + "/m/" + id);
  await due(q);
  await q.reload();
  await q.locator(".cta").waitFor();
  await q.waitForTimeout(1200);
  assert.equal(await q.locator(".promise").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Coupon popup passed at four sizes, once and for the owner only.",
  );
} finally {
  if (id)
    await owner.request.post(origin + "/api/delete/" + id, {
      headers: { Origin: origin },
      data: {},
    });
  await browser.close();
}
