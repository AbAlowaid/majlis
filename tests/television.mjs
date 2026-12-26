import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config as C } from "../config.ts";
const origin = process.env.URL || "http://localhost:8000";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--autoplay-policy=no-user-gesture-required",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(9000);
  const errors = [],
    network = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => network.push(req.url()));
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.waitForSelector("canvas[data-engine]");
  await page.waitForTimeout(1200);
  assert(
    !network.some((url) => url.includes("ytimg.com") || url.includes("surah-")),
  );
  assert(network.some((url) => url.endsWith("/audio/courtyard.mp3")));
  await page.getByLabel(C.ui.mute, { exact: true }).click();
  await page.getByLabel(C.ui.unmute, { exact: true }).waitFor();
  assert.equal((await page.locator("header .brand").innerText()).trim(), "");
  assert.equal(await page.locator("header .brand img").count(), 1);
  await page.touchscreen.tap(44, 285);
  assert.equal(
    await page.locator("canvas").getAttribute("data-last-action"),
    "tv",
  );
  const panel = page.locator(".television");
  await panel.waitFor();
  const watch = panel.locator(".tv-watch");
  await page.waitForTimeout(1600);
  const action = async (x, y, name) => {
    await page.touchscreen.tap(x, y);
    assert.equal(
      await page.locator("canvas").getAttribute("data-last-action"),
      name,
    );
  };
  await action(317, 292, "tvNext");
  assert.equal(
    await panel.locator(".tv-program strong").innerText(),
    C.television[1].name,
  );
  await action(317, 353, "tvPrev");
  assert.equal(
    await panel.locator(".tv-program strong").innerText(),
    C.television[0].name,
  );
  // Intercept the native link to check the exact destination without playing external media.
  await watch.evaluate((el) =>
    el.addEventListener("click", (e) => {
      e.preventDefault();
      window.chosenClip = el.href;
    }),
  );
  await action(154, 354, "tvWatch");
  assert.equal(
    await page.evaluate(() => window.chosenClip),
    await watch.getAttribute("href"),
  );
  for (const [index, show] of C.television.entries()) {
    if (index) await panel.getByLabel(C.ui.nextChannel).click();
    assert.equal(
      await panel.locator(".tv-program strong").innerText(),
      show.name,
    );
    for (const [k, clip] of show.clips.entries()) {
      if (k) await panel.getByText(C.ui.switchClip).click();
      const link = "https://www.youtube.com/watch?v=" + clip.id;
      assert.equal(await watch.getAttribute("href"), link);

      assert.equal(await watch.getAttribute("target"), "_blank");
      assert.equal(
        await panel.locator(".tv-program small").innerText(),
        clip.title,
      );
      await page.waitForFunction(
        (id) =>
          performance
            .getEntriesByType("resource")
            .some((e) => e.name.includes("ytimg.com/vi/" + id + "/")),
        clip.id,
      );
    }
  }
  assert(
    !network.some(
      (url) => url.includes("youtube.com/") || url.includes("googlevideo.com/"),
    ),
  );
  await panel.getByLabel(C.ui.nextChannel).click();
  assert.equal(
    await panel.locator(".tv-program strong").innerText(),
    C.television[0].name,
  );
  await page.mouse.move(256, 360);
  await page.mouse.down();
  await page.mouse.move(115, 362, { steps: 8 });
  await page.mouse.up();
  assert.equal(
    await panel.locator(".tv-program strong").innerText(),
    C.television[1].name,
  );
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  await page.getByLabel(C.ui.unmute, { exact: true }).waitFor();
  await page.getByLabel(C.ui.unmute, { exact: true }).click();
  await page.getByLabel(C.ui.mute, { exact: true }).waitFor();
  await page.goto(origin + "/?2d", { waitUntil: "networkidle" });
  await page.locator(".flat-tv").click();
  await panel.getByText(C.ui.exitTour, { exact: true }).click();
  assert.deepEqual(errors, []);
  console.log(
    "TV, 12 external destinations, thumbnail loading, autoplay, mute and 2D passed",
  );
} finally {
  await browser.close();
}
