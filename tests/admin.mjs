import { chromium } from "playwright";
import assert from "node:assert/strict";
const origin = process.env.URL || "http://localhost:8000";
if (new URL(origin).hostname !== "localhost") throw Error("Local preview only");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [390, 1366, 320, 768]) {
    const p = await browser.newPage({
      viewport: {
        width,
        height:
          width === 390
            ? 844
            : width === 320
              ? 720
              : width === 768
                ? 1024
                : 880,
      },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const admin = origin + "/api/admin";
    const api = async (action) =>
      p.request.post(admin, { headers: { Origin: origin }, data: { action } });
    assert.equal((await api("dashboard")).status(), 403);
    assert.deepEqual(await (await api("status")).json(), { signedIn: false });
    let signed = false,
      loginAttempts = 0;
    const now = Date.now(),
      room = "a".repeat(32);
    const data = {
      email: "admin.test@example.com",
      official: true,
      counts: {
        rooms: 321,
        gifts: 1952,
        opened: 0,
        qualified: 54,
        browsers: 899,
        clicks: 1128,
        conversions: 87,
      },
      settings: {
        ramadan: "2027-02-08T14:43:00Z",
        eid: "2027-03-10T14:53:00Z",
        coupon: "TEST",
        code: "",
        expires: "",
        pauseSend: "0",
        pauseCreate: "0",
      },
      daily: Array.from({ length: 30 }, (_, i) => ({
        day: now - (29 - i) * 86400000,
        rooms: 4 + (i % 7) * 4,
        gifts: 12 + ((i * 16) % 60),
      })),
      traffic: [
        { place: "picker", total: 985 },
        { place: "sent", total: 143 },
      ],
      top: [],
      rooms: [
        {
          name: "عبدالله بن عبدالرحمن سعد",
          id: room,
          created: now,
          paused: "0",
          total: 34,
        },
      ],
      offset: 0,
      search: "",
      history: [
        {
          id: "1",
          created: now,
          actor: "admin.test@example.com",
          action: "login",
          target: "",
        },
      ],
      reports: [
        { id: "rep", room, created: now, name: "عبدالله", sender: "نورة" },
      ],
      rewards: [
        {
          code: "ABC1234567890123",
          room,
          name: "محمد",
          total: 32,
          since: now - 86400000,
          latest: now,
          redeemed: null,
        },
      ],
    };
    await p.route("https://accounts.google.com/**", async (r) => {
      const url = new URL(r.request().url());
      assert.equal(
        url.searchParams.get("redirect_uri"),
        origin + "/api/google",
      );
      assert.equal(url.searchParams.get("nonce"), "nonce");
      await r.fulfill({
        contentType: "text/html",
        body:
          '<script>location.replace("' +
          origin +
          "/api/google#state=" +
          url.searchParams.get("state") +
          '&id_token=fixture")</script>',
      });
    });
    await p.route(admin, async (r) => {
      const b = r.request().postDataJSON();
      const send = (json) => r.fulfill({ json });
      if (b.action === "status") return send({ signedIn: signed });
      if (b.action === "begin")
        return send({ client: "fixture", nonce: "nonce" });
      if (b.action === "login") {
        assert.equal(b.credential, "fixture");
        if (!loginAttempts++)
          return r.fulfill({ status: 403, json: { error: "حساب غير مصرّح" } });
        signed = true;
        return send({ ok: true });
      }
      assert(signed);
      if (b.action === "logout") {
        signed = false;
        return send({ ok: true });
      }
      if (b.action === "pause") data.rooms[0].paused = "1";
      if (b.action === "contact")
        return send({ phone: "+966500000000", city: "الرياض" });
      if (b.action === "redeem") data.rewards[0].redeemed = now;
      if (b.action === "dismiss") data.reports = [];
      if (b.action === "save") {
        assert.equal(b.pauseSend, "1");
        assert.equal(b.coupon, "CHANGE");
        Object.assign(data.settings, b);
      }
      return send(data);
    });
    await p.goto(origin + "/admin");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    const login = () => click("الدخول باستخدام Google");
    const shot = async (name) => {
      await p.evaluate(() => document.fonts.ready);
      const issues = await p
        .locator(".console")
        .evaluate((root) =>
          [
            root,
            ...root.querySelectorAll(
              "aside,section,.workspace,form,.lookup,.title-line",
            ),
          ]
            .filter((e) => e.scrollWidth > e.clientWidth + 1)
            .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
        );
      await p.screenshot({ path: "qa/admin-" + name + "-" + width + ".png" });
      assert.deepEqual(issues, [], name);
    };
    await p.locator(".sign-in .primary:enabled").waitFor();
    await shot("login");
    await login();
    await p.getByText("حساب غير مصرّح").waitFor();
    assert.equal(await p.locator(".workspace").count(), 0);
    await login();
    await p.locator(".admin-chart").waitFor();
    assert.equal(p.url(), origin + "/admin");
    await shot("home");
    await click("٣٠ يوم");
    assert.equal(await p.locator(".admin-chart button").count(), 30);
    const file = p.waitForEvent("download");
    await click("تنزيل CSV");
    assert.match((await file).suggestedFilename(), /30-days/);
    p.on("dialog", (d) => d.accept());
    await click("المجالس");
    await shot("rooms");
    await click("إيقاف الإهداء");
    await p.getByText("استئناف الإهداء").waitFor();
    await click("الجوائز");
    await click("بيانات الاستلام");
    await p.getByText("+966500000000").waitFor();
    await shot("prize");
    await click("تأكيد التسليم");
    await p.getByText("تم تسجيل التسليم").waitFor();
    await click("البلاغات");
    await shot("reports");
    await click("إغلاق البلاغ");
    await p.getByText("تم إغلاق البلاغ").waitFor();
    await click("الإعدادات");
    await shot("settings");
    await p.locator('[name="coupon"]').fill("CHANGE");
    await p.locator('[name="pauseSend"]').check();
    await click("حفظ التغييرات");
    await p.getByText("تم حفظ الإعدادات").waitFor();
    await click("سجل الإدارة");
    await shot("history");
    await click("تسجيل الخروج");
    await p.locator(".sign-in").waitFor();
    assert.equal(await p.locator(".workspace").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      width,
      "admin, Google redirect, access denial, CSV, settings, reports, pause, claim, logout passed",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
