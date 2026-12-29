import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID, createHash, randomBytes } from "node:crypto";
import { unstable_dev } from "wrangler";
import { config } from "../config.ts";

let app, origin;
const admin = randomBytes(32).toString("hex"),
  directory = ".wrangler/test-" + randomUUID();
before(async () => {
  execFileSync(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      "d1",
      "execute",
      "majlis",
      "--local",
      "--file=schema.sql",
      "--persist-to",
      directory,
    ],
    { stdio: "pipe" },
  );
  const key = createHash("sha256").update(admin).digest("hex");
  execFileSync(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      "d1",
      "execute",
      "majlis",
      "--local",
      "--persist-to",
      directory,
      "--command",
      "INSERT INTO admin_accounts VALUES(1,'first@example.com'); INSERT INTO sessions VALUES('admin:" +
        key +
        "','first@example.com'," +
        (Date.now() + 3600000) +
        ")",
    ],
    { stdio: "pipe" },
  );
  app = await unstable_dev("worker/index.ts", {
    config: "wrangler.jsonc",
    local: true,
    port: 0,
    inspectorPort: 0,
    persist: true,
    persistTo: directory,
    logLevel: "error",
    vars: { LOCAL_PREVIEW: "1", GOOGLE_CLIENT_ID: "local-test" },
    experimental: { disableExperimentalWarning: true, watch: false },
  });
  origin = "http://127.0.0.1:" + app.port;
});
after(async () => {
  await app?.stop();
});
async function request(path, body, key = "", status = 200) {
  const cookie =
    body && (path === "create" || path.startsWith("send/"))
      ? (await fetch(origin + "/api/home")).headers
          .get("set-cookie")
          .split(";")[0]
      : "";
  const r = await fetch(origin + "/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      cookie: key === admin ? "__Host-majlis-admin=" + key : cookie,
      Authorization: "Bearer " + key,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  assert.equal(
    r.status,
    status,
    path + " " + r.status + " " + (data.error || ""),
  );
  return data;
}
const look = { name: "محمد", avatar: 0, outfit: 1, hair: 2 };
const gift = {
  sender: "خالد",
  message: "رسالة محجوبة",
  city: 2,
  perfume: 2,
  bottle: 3,
  card: 0,
  ribbon: 1,
  extra: 2,
};
function schedule(day) {
  return request(
    "admin",
    {
      action: "save",
      ramadan: day,
      eid: day,
      code: "LOCAL",
      expires: "2099-12-01",
    },
    admin,
  );
}
test("server lock, sender attribution, moderation, owner rights and actual schedule change", async () => {
  await schedule("2099-02-08");
  const family = [{ kind: 2, skin: 3, dress: 2, hair: 1, extra: 2 }];
  const { id, secret } = await request("create", {
    ...look,
    family,
    region: 3,
  });
  assert.deepEqual((await request("room/" + id)).family, family);
  await request("profile/" + id, { family, region: 1 }, "", 403);
  await request("profile/" + id, { family, region: 1 }, secret);
  assert.equal((await request("room/" + id)).region, 1);
  const dressed = [
    {
      ...family[0],
      name: "سلمان",
      style: 5,
      head: 4,
      cover: 10,
      cut: 3,
      tone: 5,
      trim: 7,
      dress: 12,
      face: 3,
      hold: 6,
      wear: 5,
      jewel: 4,
      size: 2,
      eyes: 3,
    },
  ];
  await request("profile/" + id, { family: dressed, region: 4 }, secret);
  assert.deepEqual((await request("room/" + id)).family, dressed);
  await request(
    "profile/" + id,
    { family: [{ ...dressed[0], tone: 6 }], region: 4 },
    secret,
    400,
  );
  await request("profile/" + id, { family, region: 7 }, secret, 400);
  await request(
    "profile/" + id,
    { family: [{ ...family[0], name: "<invalid>" }], region: 0 },
    secret,
    400,
  );
  const { claim } = await request("send/" + id, gift);
  const next = await request("create", { ...look, claim });
  for (const auth of ["", secret, next.secret]) {
    const data = await request(
      "room/" + id + "?preview=1&now=9999999999999",
      undefined,
      auth,
    );
    assert.equal(data.open, false);
    assert.equal(data.gifts[0].sender, gift.sender);
    assert.deepEqual(Object.keys(data.gifts[0]).sort(), [
      "card",
      "city",
      "extra",
      "id",
      "opened",
      "ribbon",
      "sender",
    ]);
    assert.ok(!JSON.stringify(data).includes(gift.message));
  }
  const gid = (await request("room/" + id)).gifts[0].id;
  await request("open/" + id, { gift: gid }, secret, 403);
  await request("remove/" + id, { gift: gid }, next.secret, 403);
  await request("delete/" + id, {}, "", 403);
  await request("admin", {}, "wrong", 403);
  await request("report/" + id, { gift: gid });
  const locked = await request("admin", {}, admin);
  assert.equal(locked.reports[0].message, undefined);
  assert.deepEqual(locked.top, []);
  assert.equal(locked.counts.conversions, 1);
  await schedule("2020-02-08");
  const reader = await request("room/" + id, undefined, secret);
  assert.equal(reader.discount, "LOCAL");
  assert.equal(reader.gifts[0].perfume, 2);
  assert.equal(reader.gifts[0].message, gift.message);
  assert.equal(reader.gifts[0].reply, next.id);
  assert.equal((await request("room/" + id)).gifts[0].message, undefined);
  await request("open/" + id, { gift: gid }, secret);
  assert.equal((await request("room/" + id)).gifts[0].opened, 1);
  const html = await (await fetch(origin + "/m/" + id)).text();
  assert.match(html, /مجلس محمد/);
  assert.match(html, /noindex/);
  assert.ok(!html.includes(secret));
  const image = await fetch(origin + "/og/" + id + ".png");
  assert.equal(image.headers.get("content-type"), "image/png");
  await request("remove/" + id, { gift: gid }, secret);
  assert.equal((await request("admin", {}, admin)).reports.length, 0);
  await request("delete/" + id, {}, secret);
  await request("room/" + id, undefined, "", 404);
});
test("same-origin JSON objects only, private responses and frame protection", async () => {
  const page = await fetch(origin + "/");
  assert.equal(page.headers.get("x-frame-options"), "DENY");
  assert.match(
    page.headers.get("content-security-policy"),
    /object-src 'none'/,
  );
  const home = await fetch(origin + "/api/home");
  assert.match(home.headers.get("cache-control"), /no-store/);
  assert.equal(home.headers.get("cross-origin-resource-policy"), "same-origin");
  for (const [from, type, value, status] of [
    ["", "application/json", {}, 403],
    ["https://example.invalid", "application/json", {}, 403],
    [origin, "text/plain", {}, 400],
    [origin, "application/json", [], 400],
  ]) {
    const res = await fetch(origin + "/api/admin", {
      method: "POST",
      headers: { "Content-Type": type, ...(from ? { Origin: from } : {}) },
      body: JSON.stringify(value),
    });
    assert.equal(res.status, status);
  }
});
test("invisible names, inflated store clicks and repeated image renders", async () => {
  for (const name of ["\u3164", "\u00ad\u2060", "\u061c\ufeff"])
    await request("create", { ...look, name }, "", 400);
  const { id } = await request("create", { ...look, name: "نو\u00adرة" });
  assert.equal((await request("room/" + id)).name, "نو رة");
  // Its own address, so this test can't use up another test's allowance.
  const headers = { "CF-Connecting-IP": "203.0.113.9" };
  const total = async () =>
    (await request("admin", { action: "dashboard" }, admin)).counts.clicks;
  const before = await total();
  for (let i = 0; i < 36; i++) {
    const res = await fetch(origin + "/go/0/catalog", {
      redirect: "manual",
      headers,
    });
    assert.equal(res.status, 302);
  }
  const counted = (await total()) - before;
  // A run can cross into the next minute, which allows a second window.
  assert(counted === 30 || counted === 36, "counted " + counted);
  const image = await fetch(origin + "/og/home.jpg", { headers });
  assert.equal(image.status, 200);
  assert.match(image.headers.get("cache-control"), /s-maxage/);
  let refused = false;
  for (let i = 0; i < 125 && !refused; i++)
    refused =
      (await fetch(origin + "/og/" + "0".repeat(32) + ".jpg", { headers }))
        .status === 429;
  assert(refused);
});
test("invalid text, unknown choices and excessive requests", async () => {
  const { id } = await request("create", look);
  for (const bad of [
    { message: "<script>alert(1)</script>" },
    { message: "x".repeat(281) },
    { sender: "كلب" },
    { perfume: 99 },
    { city: -1 },
  ])
    await request("send/" + id, { ...gift, ...bad }, "", 400);
  for (let n = 0; n < 4; n++) await request("send/" + id, gift);
  await request("send/" + id, gift, "", 429);
});
test("production mode rejects demo unlock and fails closed without Turnstile", async () => {
  const prod = await unstable_dev("worker/index.ts", {
    config: "wrangler.jsonc",
    local: true,
    port: 0,
    inspectorPort: 0,
    persist: true,
    persistTo: directory,
    logLevel: "error",
    vars: { LOCAL_PREVIEW: "0", GOOGLE_CLIENT_ID: "local-test" },
    experimental: { disableExperimentalWarning: true, watch: false },
  });
  try {
    const url = "http://127.0.0.1:" + prod.port;
    await schedule("2099-02-08");
    const trial = await fetch(url + "/demo");
    assert.equal(trial.status, 404);
    const welcome = await fetch(url + "/api/home?preview=1");
    const r = await welcome.json();
    assert.equal(r.local, false);
    assert.equal(r.demo, false);
    assert.equal(r.official, true);
    assert.match(r.id, /^[a-f0-9]{32}$/);
    assert.deepEqual(r.gifts, []);
    for (const path of ["/api/room/example", "/og/example.png"]) {
      assert.equal((await fetch(url + path)).status, 404);
    }
    assert.equal(
      (await fetch(url + "/m/example", { redirect: "manual" })).status,
      302,
    );
    const sample = await request("home");
    assert.equal(sample.demo, true);
    assert.equal(sample.gifts.length, config.copy.demoSenders.length);
    assert.equal((await (await fetch(url + "/api/home")).json()).id, r.id);
    const result = await fetch(url + "/api/send/example", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: url },
      body: JSON.stringify(gift),
    });
    assert.equal(result.status, 404);
    assert.equal(r.open, false);
    assert.ok(r.gifts.every((g) => !("message" in g) && !("perfume" in g)));
    const post = await fetch(url + "/api/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: url,
        cookie: welcome.headers.get("set-cookie").split(";")[0],
      },
      body: JSON.stringify(look),
    });
    assert.equal(post.status, 403);
  } finally {
    await prod.stop();
  }
});
test("every perfume redirects to its own product and source", async () => {
  for (const [i, item] of config.perfumes.entries())
    for (const point of ["sent", "open", "catalog", "picker"]) {
      const res = await fetch(origin + "/go/" + i + "/" + point, {
        redirect: "manual",
      });
      const dest = new URL(res.headers.get("location"));
      assert.equal(dest.searchParams.get("utm_medium"), point);
      assert.equal(dest.searchParams.get("utm_content"), item.name);
      assert.equal(dest.pathname, new URL(item.url).pathname);
      assert.equal(dest.origin, new URL(item.url).origin);
    }
});
