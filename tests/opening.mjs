import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.URL || "http://localhost:8000";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw Error("Local test only");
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(6000);
  const demo = await (await p.request.get(base + "/api/home?preview=1")).json();
  assert.ok(demo.demo && demo.open);
  const id = "1".repeat(32);
  const owner = {
    ...demo,
    id,
    owner: true,
    demo: false,
    discount: "TEST",
    gifts: demo.gifts.slice(0, 3),
  };
  owner.gifts[0].message = "كل عام وأنتم بخير ".repeat(15);
  const saves = [];
  // This room exists only in the test. Use a real page shell instead of
  // relying on Chromium to render the 404 response for a missing room.
  const shell = await p.request.get(base + "/");
  assert.equal(shell.status(), 200);
  await p.route("**/m/" + id, (route) => route.fulfill({ response: shell }));
  await p.route("**/api/room/" + id, (route) => route.fulfill({ json: owner }));
  await p.route("**/api/open/" + id, async (route) => {
    const gift = route.request().postDataJSON().gift;
    saves.push(gift);
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (saves.length === 1)
      return route.fulfill({ status: 503, json: { error: "انقطع الاتصال" } });
    owner.gifts.find((g) => g.id === gift).opened = 1;
    return route.fulfill({ json: { ok: true } });
  });
  await p.goto(base + "/m/" + id, { waitUntil: "networkidle" });
  await p.waitForSelector("canvas[data-engine]");
  await p.evaluate(
    () => (window.sceneCanvas = document.querySelector("canvas")),
  );
  const bytes = await p.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .reduce((n, r) => n + r.transferSize, 0),
  );
  assert.ok(bytes < 2500000);
  const scene = p.locator("canvas[data-engine]");
  await p.waitForTimeout(1350);
  assert.equal(
    await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((r) => /\/(family|yard|najd|horizon)\.webp/.test(r.name)),
    ),
    false,
  );
  const tapObject = async (x, y, name) => {
    await p.touchscreen.tap(x, y);
    assert.equal(await scene.getAttribute("data-last-action"), name);
  };
  await tapObject(112, 255, "family0");
  await p.locator(".family-editor").waitFor();
  await p.locator(".paneltitle button").first().tap();
  await p.waitForTimeout(1000);
  await tapObject(195, 205, "door");
  await p.waitForTimeout(740);
  await p.screenshot({ path: "qa/open-door.png" });
  await tapObject(195, 205, "door");
  await tapObject(350, 365, "radio");
  assert.equal(await p.locator(".radio").getAttribute("aria-pressed"), "true");
  await tapObject(320, 428, "cat");
  await tapObject(335, 300, "coffee");
  await p.locator(".cta .gold").tap();
  await p.locator(".revealed .next").waitFor();
  await p.getByText("حاول تفتحها مرّة ثانية", { exact: true }).click();
  await p.waitForFunction(() => !document.querySelector(".next")?.disabled);
  await p.locator(".panel").evaluate((e) => (e.scrollTop = e.scrollHeight));
  await p.screenshot({ path: "qa/long-gift.png" });
  await p.locator(".next").tap();
  await p.locator(".next").evaluate((e) => {
    e.click();
    e.click();
  });
  assert.equal(await p.locator(".panel").evaluate((e) => e.scrollTop), 0);
  assert.equal(
    await p.locator("blockquote").textContent(),
    owner.gifts[1].message,
  );
  await p.locator(".next").tap();
  await p.getByText("شوف الملخص", { exact: true }).tap();
  await p.locator(".panel h3").first().waitFor();
  assert.deepEqual(saves, [owner.gifts[0].id, ...owner.gifts.map((g) => g.id)]);
  await p.locator(".paneltitle button").first().tap();
  await p.locator(".sub").tap();
  for (let i = 0; i < 6; i++) await p.locator(".tabs button").nth(i).tap();
  assert.ok(
    await p.evaluate(
      () => window.sceneCanvas === document.querySelector("canvas"),
    ),
  );
  assert.deepEqual(errors, []);
  console.log({ bytes, saves, errors });
} finally {
  await browser.close();
}
