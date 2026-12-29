import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config as C } from "../config.ts";
const origin = process.env.URL || "http://localhost:8000";
if (new URL(origin).hostname !== "localhost") throw Error("Local only");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [390, 1366, 320]) {
    const p = await browser.newPage({
      viewport: {
        width,
        height: width === 390 ? 844 : width === 320 ? 720 : 768,
      },
      isMobile: width < 400,
      hasTouch: width < 400,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const room = await (
      await p.request.get(origin + "/api/home?preview=1")
    ).json();
    const gifts = Array.from({ length: 30 }, (_, i) => ({
      ...room.gifts[i % room.gifts.length],
      id: "gift" + i,
      sender:
        i === 25
          ? "أَحمد"
          : i === 0
            ? "عبدالله بن عبدالرحمن سعد"
            : "سارة " + (i + 1),
    }));
    Object.assign(room, {
      gifts,
      owner: true,
      open: false,
      demo: false,
      official: false,
      account: {
        count: 30,
        sent: false,
        coupon: "TEST",
        claim: { redeemed: 123 },
      },
    });
    await p.route("**/api/home", (r) => r.fulfill({ json: room }));
    await p.addInitScript(
      (id) => localStorage.setItem("majlis:كوبون المتجر" + id, "1"),
      room.id,
    );
    await p.goto(origin + "/?2d");
    const open = () => p.locator(".hero-tools .kicker").first().click();
    const fit = async () =>
      assert(
        await p
          .locator(".panel")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
    await open();
    const search = p.getByLabel("ابحث باسم المُهدي");
    const more = p.locator(".more-gift");
    assert.equal(await more.count(), 30);
    assert(await p.locator(".gift-sender").first().isDisabled());
    await fit();
    await p.screenshot({ path: "qa/gifts-" + width + ".png" });
    await search.fill("احمد");
    assert.equal(await more.count(), 1);
    await more.click();
    await p.getByRole("button", { name: C.ui.remove, exact: true }).click();
    await p.getByText("أَحمد", { exact: true }).waitFor();
    await p.getByRole("button", { name: C.ui.cancel, exact: true }).click();
    await p.locator(".row.picked").waitFor();
    assert(
      await p
        .locator(".row.picked")
        .evaluate((el) => el.getBoundingClientRect().top < innerHeight),
    );
    await search.fill("غريب");
    await p.getByText(/ما لقينا/).waitFor();
    await p.getByLabel("مسح البحث").click();
    await more.last().click();
    await fit();
    await p.getByRole("button", { name: C.ui.close }).click();
    await p.locator(".milestone").click();
    await p.getByText("جائزة مميزة!", { exact: true }).waitFor();
    await p.screenshot({ path: "qa/levels-" + width + ".png" });
    await fit();
    await p.getByRole("button", { name: "كوبوني" }).click();
    await p.locator(".ticket .gold").click();
    await p.locator(".tear").click();
    await p.getByText("تم نسخ كود الخصم").waitFor();
    room.owner = false;
    room.account.coupon = "";
    await p.reload();
    await open();
    await more.first().click();
    assert.equal(await p.locator(".row .actions button").count(), 1);
    room.open = true;
    room.demo = true;
    await p.reload();
    await open();
    await search.fill("احمد");
    await p.locator(".gift-sender").click();
    await p.locator(".revealed blockquote").waitFor();
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      width,
      "search, sender confirmation, guest permissions and opening passed",
    );
  }
} finally {
  await browser.close();
}
