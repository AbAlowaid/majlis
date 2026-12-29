import { chromium } from "playwright";
import assert from "node:assert/strict";
import jsQR from "jsqr";
const origin = process.env.URL || "http://localhost:8000";
if (new URL(origin).hostname !== "localhost") throw Error("Local preview only");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [390, 1366, 320]) {
    const mobile = width !== 1366;
    const page = await browser.newPage({
      viewport: {
        width,
        height: width === 390 ? 844 : width === 320 ? 720 : 768,
      },
      isMobile: mobile,
      hasTouch: mobile,
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const room = await (await page.request.get(origin + "/api/home")).json();
    room.id = "b".repeat(32);
    const roomURL = origin + "/m/" + room.id;
    const secret = "c".repeat(32);
    await page.route("**/api/room/*", (route) =>
      route.fulfill({
        json: {
          ...room,
          name: "عبدالله بن عبدالرحمن سعد",
          region: 1,
          owner: true,
          demo: false,
          official: false,
          open: false,
          account: {
            sent: false,
            count: 6,
            participant: false,
            coupon: "",
            claim: null,
          },
        },
      }),
    );
    await page.route(roomURL + "*", async (route) => {
      if (route.request().resourceType() === "document")
        return route.fulfill({ response: await route.fetch({ url: origin }) });
      return route.continue();
    });
    await page.addInitScript((native) => {
      window.calls = [];
      const create = URL.createObjectURL.bind(URL);
      window.previewFiles = new Map();
      URL.createObjectURL = (blob) => {
        const src = create(blob);
        window.previewFiles.set(src, blob);
        return src;
      };
      Object.defineProperties(navigator, {
        canShare: {
          value: (data) =>
            native &&
            data.files.length === 1 &&
            data.files[0].type === "image/png",
        },
        share: {
          value: async (data) => {
            const file = data.files[0];
            window.calls.push({
              active: navigator.userActivation.isActive,
              keys: Object.keys(data),
              name: file.name,
              size: file.size,
            });
            if (window.failure)
              throw new DOMException("cancel", window.failure);
          },
        },
      });
    }, width !== 320);
    if (width === 320) {
      await page.addInitScript(
        ([id, key]) => localStorage.setItem("majlis:" + id, key),
        [room.id, secret],
      );
      await page.goto(roomURL + "?2d");
      await page.locator(".flatroom").waitFor();
    } else {
      await page.goto(roomURL + "#owner=" + secret);
      await page.locator(".world canvas").waitFor();
    }
    await page.getByRole("button", { name: "صورة دعوة" }).click();
    const photo = page.locator(".postcard img");
    for (const [app, height] of [
      ["سناب", 1920],
      ["إنستغرام", 1920],
      ["واتساب", 1350],
    ]) {
      await page.getByRole("button", { name: app, exact: true }).click();
      await page.waitForFunction(
        (h) => document.querySelector(".postcard img")?.naturalHeight === h,
        height,
      );
      const result = await photo.evaluate(async (img) => {
        const c = document.createElement("canvas");
        c.width = 360;
        c.height = 340;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, img.naturalHeight === 1920 ? -1340 : -1010);
        return {
          width: img.naturalWidth,
          bytes: Array.from(ctx.getImageData(0, 0, 360, 340).data),
          size: window.previewFiles.get(img.src).size,
        };
      });
      assert.equal(result.width, 1080);
      assert.equal(
        jsQR(Uint8ClampedArray.from(result.bytes), 360, 340)?.data,
        roomURL,
      );
      await page.screenshot({
        path: "qa/invite-" + width + "-" + height + ".png",
      });
      assert(
        await page
          .locator(".panel")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      const button = page.locator(".image-share .gold");
      if (width !== 320) {
        await button.click();
        const payload = await page.evaluate(() => window.calls.at(-1));
        assert.deepEqual(payload, {
          active: true,
          keys: ["files"],
          name: height === 1920 ? "majlis-story.png" : "majlis-invite.png",
          size: result.size,
        });
      } else {
        const downloading = page.waitForEvent("download");
        await button.click();
        assert.match((await downloading).suggestedFilename(), /majlis-.*\.png/);
      }
    }
    if (width !== 320) {
      const button = page.locator(".image-share .gold");
      await page.evaluate(() => (window.failure = "AbortError"));
      await button.click();
      await page.getByText("شارك الصورة", { exact: true }).waitFor();
      await page.evaluate(() => (window.failure = "NotAllowedError"));
      await button.click();
      await page.getByText("حفظ صورة الدعوة", { exact: true }).waitFor();
    }
    await page.keyboard.press("Escape");
    await page.locator(".cta .secondary").waitFor();
    await page.goto(origin);
    await page.locator(".cta a.secondary").waitFor();
    assert.equal(
      await page.locator(".cta a.secondary").getAttribute("href"),
      "/m/" + room.id,
    );
    await page.getByRole("button", { name: "مشاركة", exact: true }).click();
    await page.locator(".own-invite").click();
    const address = page.locator("#invite-link");
    await address.waitFor();
    assert.equal(await address.inputValue(), roomURL);
    assert(
      await address.evaluate(
        (e) =>
          e.scrollHeight <= e.clientHeight + 1 &&
          e.scrollWidth <= e.clientWidth + 1,
      ),
    );
    await page.locator(".make-invite").click();
    await page.locator(".postcard img").waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, "story, photo, QR and device handoff passed");
  }
} finally {
  await browser.close();
}
