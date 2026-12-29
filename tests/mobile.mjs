import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { config as C } from "../config.ts";
const base = process.env.URL || "http://localhost:8787";
mkdirSync("qa", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const failures = [];
async function phone(app) {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    viewport: { width: 390, height: 844 },
    userAgent:
      "Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0.0.0 Mobile Safari/537.36 " +
      app,
  });
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => failures.push(e.message));
  return p;
}
const p = await phone("WhatsApp/2.24"),
  q = await phone("Snapchat/13.0");
async function shot(p, name) {
  await p.waitForTimeout(820);
  await p.screenshot({ path: "qa/" + name + ".png", scale: "css" });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
}
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).click();
const close = (p) => button(p, "إغلاق");
const cleanup = async (p) => {
  const id = new URL(p.url()).pathname.split("/")[2];
  if (!id || id === "example") return;
  const auth = await p.evaluate(
    (id) => localStorage.getItem("majlis:" + id),
    id,
  );
  if (auth)
    await p.request.post(base + "/api/delete/" + id, {
      headers: { Authorization: "Bearer " + auth, Origin: base },
      data: {},
    });
};
try {
  await p.goto(base, { waitUntil: "networkidle" });
  await shot(p, "home");
  await button(p, "افتح مجلسك");
  await p.getByPlaceholder(C.ui.nameHint).fill("سلمان");
  await p.locator(".customize > summary").click();
  await p.locator(".relative-name input").fill("فهد");
  await p.getByText(C.ui.avatar, { exact: true }).click();
  await button(p, "رجل");
  await button(p, "لحية");
  await shot(p, "avatar");
  await button(p, "جهّز رابط مجلسي");
  await p.locator(".promise .gold").click();
  const invite = p.getByLabel("رابط المجلس", { exact: true });
  await invite.waitFor();
  const link = await invite.inputValue();
  const chat = new URL(
    await p.getByText("مشاركة عبر واتساب").getAttribute("href"),
  );
  assert.equal(
    chat.searchParams.get("text"),
    "*ادخل مجلسي واكتب رسالة لي* 💌\n\nوماراح اعرف وش كتبت الا مع مغرب أول يوم من رمضان 🌙\n\n" +
      link,
  );
  await shot(p, "share");
  for (const [label, name] of [
    ["حفظ صورة الستوري", "story.png"],
    ["ذكّرني", "event.ics"],
  ]) {
    if (name === "story.png") {
      await p.locator(".make-invite").click();
      await p.locator(".postcard img").waitFor();
    }
    const dl = p.waitForEvent("download");
    await button(p, label);
    await (await dl).saveAs("qa/" + name);
    if (name === "story.png") await button(p, C.ui.back);
  }
  await close(p);
  await shot(p, "owner");
  await q.goto(link, { waitUntil: "networkidle" });
  const saved = await (
    await q.request.get(
      base + "/api/room/" + new URL(link).pathname.split("/").pop(),
    )
  ).json();
  assert.equal(saved.family[0].name, "فهد");
  await button(q, "اكتب رسالتك");
  await shot(q, "picker");
  for (let i = 1; i < 9; i++) {
    await q.locator(".shelf button").nth(i).click();
    await shot(q, "perfume-" + i);
  }
  await button(q, "العلبة");
  await button(q, "عسير");
  await button(q, "الشريطة");
  await button(q, "أبيض");
  await button(q, "الإضافة");
  await button(q, "وردة");
  await button(q, "البطاقة");
  await button(q, "من القلب");
  await shot(q, "box");
  await button(q, "اكتب رسالتك");
  await q.locator(".messages button").first().click();
  await q.locator("input").fill("نورة");
  await shot(q, "message");
  await button(q, "حط الهدية في المجلس");
  await q.getByText("افتح مجلسك أنت بعد").waitFor();
  await shot(q, "sent");
  await button(q, "افتح مجلسك أنت بعد");
  assert.equal(await q.getByPlaceholder(C.ui.nameHint).inputValue(), "نورة");
  await button(q, "جهّز رابط مجلسي");
  await q.locator(".promise .gold").click();
  await q.getByLabel("رابط المجلس", { exact: true }).waitFor();
  await p.addInitScript(() => (Date.now = () => 4102444800000));
  await p.reload({ waitUntil: "networkidle" });
  assert.equal(
    await p.locator(".hero-tools .kicker:first-child").innerText(),
    "1 هدية",
  );
  assert.equal(await p.getByText("افتح هداياك").count(), 0);
  await shot(p, "inbox");
  await cleanup(p);
  await cleanup(q);
  await p.goto(base + "/demo", { waitUntil: "networkidle" });
  await button(p, "تشغيل الصوت");
  await button(p, "افتح هداياك");
  await p.waitForTimeout(1000);
  await shot(p, "opened");
  for (let i = 1; i < 6; i++) await button(p, "الهدية التالية");
  await button(p, "شوف الملخص");
  await shot(p, "summary");
  await q.goto(base + "/?2d", { waitUntil: "networkidle" });
  await shot(q, "fallback");
  await button(q, "اكتب رسالتك");
  await shot(q, "flatpick");
  assert.deepEqual(failures, []);
  console.log(
    "Two mobile sessions, 9 bottles, delivery, clock tampering, calendar, story, summary and fallback passed.",
  );
} catch (e) {
  console.log(p.url(), q.url(), failures);
  await shot(p, "phone-error");
  await shot(q, "guest-error");
  throw e;
} finally {
  await cleanup(p);
  await cleanup(q);
  await browser.close();
}
