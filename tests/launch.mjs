import { chromium } from "playwright";
import assert from "node:assert/strict";
const origin = process.env.URL || "http://localhost:8000";
if (new URL(origin).hostname !== "localhost")
  throw Error("Use a local preview");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [320, 720],
    [390, 844],
    [768, 1024],
    [1366, 768],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 600,
      isMobile: width < 600,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(origin);
    const create = p.locator(".cta .secondary");
    await create.waitFor();
    const cookie = (await p.context().cookies()).find(
      (c) => c.name === "__Host-majlis-v2",
    );
    assert(cookie?.httpOnly && cookie.secure && cookie.sameSite === "Lax");
    await create.press("Enter");
    await p.locator("#sheet-title:focus").waitFor();
    assert.equal(await p.locator(".family-editor").isVisible(), false);
    await p.locator(".panel input").first().fill("سلمان");
    await p.waitForTimeout(900);
    await p.screenshot({ path: "qa/launch-" + width + ".png" });
    await p.keyboard.press("Escape");
    await p.locator(".cta .secondary:focus").waitFor();
    await p.locator(".cta .secondary").click();
    await p.locator(".customize > summary").click();
    await p.locator(".region-select select").selectOption("1");
    await p.locator(".members button").nth(1).click();
    assert.equal(await p.locator(".region-select select").inputValue(), "1");
    assert(
      await p
        .locator(".panel")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    );
    await p.keyboard.press("Escape");
    await p.locator(".cta .secondary").waitFor();
    assert.deepEqual(errors, []);
    assert.equal(
      (await p.context().cookies()).find((c) => c.name === "__Host-majlis-v2")
        ?.value,
      cookie.value,
    );
    await p.close();
    console.log(
      width,
      "name-only creation, focus return, custom region and session passed",
    );
  }
} finally {
  await browser.close();
}
