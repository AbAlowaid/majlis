import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const skip of [false, true]) {
    const p = await b.newPage(
      skip
        ? {
            viewport: { width: 390, height: 844 },
            isMobile: true,
            hasTouch: true,
          }
        : {},
    );
    const base = "https://majlisjzl.vercel.app",
      local = process.env.URL || "http://localhost:8000";
    const room = await (await p.request.get(local + "/api/home")).json();
    const account = {
      client: "example.apps.googleusercontent.com",
      signed: false,
      participant: null,
      count: 0,
      sent: false,
    };
    let attempts = 0,
      valid = true;
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", async (route) => {
      const u = new URL(route.request().url());
      if (u.origin === "https://accounts.google.com") {
        assert.equal(u.searchParams.get("nonce"), "test-nonce");
        assert.equal(u.searchParams.get("redirect_uri"), base + "/api/google");
        const state = valid ? u.searchParams.get("state") : "wrong-state";
        return route.fulfill({
          contentType: "text/html",
          body:
            "<script>location.replace(" +
            JSON.stringify(
              base + "/api/google#state=" + state + "&id_token=test-credential",
            ) +
            ")</script>",
        });
      }
      if (u.origin !== base) return route.abort();
      if (u.pathname === "/api/nonce")
        return route.fulfill({ json: { nonce: "test-nonce" } });
      if (u.pathname === "/api/login") {
        assert.equal(
          route.request().postDataJSON().credential,
          "test-credential",
        );
        attempts++;
        account.signed = true;
        if (!skip) account.participant = { name: "زائر" };
        return route.fulfill({ json: {} });
      }
      if (u.pathname === "/api/home")
        return route.fulfill({
          json: {
            ...room,
            account,
            demo: false,
            local: false,
            official: true,
            owner: false,
            sitekey: "",
          },
        });
      return route.fulfill({
        response: await p.request.get(
          local + (u.pathname === "/api/google" ? "/" : u.pathname),
        ),
      });
    });
    await p.goto(base, { waitUntil: "domcontentloaded" });
    await p.locator(".cta .gold").click();
    await p.locator(".shelf button").nth(3).click();
    await p.locator(".panel>.gold").last().click();
    await p.locator("textarea").fill("هدية خاصة");
    await p.locator(".panel input").first().fill("جزل");
    await p.locator(".panel>.gold").last().click();
    await p.locator(".google-login").click();
    if (skip) {
      await p.getByText("بيانات التواصل (اختياري)").waitFor();
      await p.getByText("تخطّي ومتابعة").click();
      await p.locator(".panel>.gold").last().waitFor();
    }
    await p.locator("textarea").waitFor({ timeout: 13000 });
    assert.equal(await p.locator("textarea").inputValue(), "هدية خاصة");
    assert.equal(await p.locator(".panel input").first().inputValue(), "جزل");
    assert.equal(attempts, 1);
    assert.equal(
      await p.evaluate(() => sessionStorage.getItem("majlis:google-return")),
      null,
    );
    assert.equal(p.url(), base + "/");
    account.signed = false;
    account.participant = null;
    valid = false;
    await p.goto(base, { waitUntil: "domcontentloaded" });
    await p.getByText("دخول", { exact: true }).click();
    await p.locator(".google-login").click();
    await p.getByText(/انتهت مهلة/).waitFor();
    assert.equal(attempts, 1);
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      skip ? "Phone contact skip passed" : "Desktop saved profile passed",
    );
  }
} finally {
  await b.close();
}
