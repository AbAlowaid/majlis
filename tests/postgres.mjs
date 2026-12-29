import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import { PGlite } from "@electric-sql/pglite";
import { database } from "../server/postgres.mjs";
import { randomUUID } from "node:crypto";

test("private PostgreSQL schema and server-side release across the whole gift flow", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec("create role anon; create role authenticated;");
  await pg.exec(
    await readFile(
      "supabase/migrations/20261226210948_majlis_private.sql",
      "utf8",
    ),
  );
  await pg.exec(
    await readFile(
      "supabase/migrations/20261227000100_verified_gifts.sql",
      "utf8",
    ),
  );
  for (const role of ["anon", "authenticated"]) {
    await pg.exec("set role " + role);
    await assert.rejects(
      pg.query("select * from majlis.gifts"),
      /permission denied/,
    );
    await assert.rejects(
      pg.query("select * from majlis.participants"),
      /permission denied/,
    );
    await pg.exec("reset role");
  }
  await pg.exec("set role majlis_app");
  const query = pg.query.bind(pg);
  const DB = database({
    query,
    connect: async () => ({ query, release() {} }),
  });
  const compiled = await build({
    entryPoints: ["worker/index.ts"],
    bundle: true,
    platform: "node",
    target: "node22",
    format: "cjs",
    loader: {
      ".wasm": "binary",
      ".ttf": "binary",
      ".jpg": "binary",
      ".png": "binary",
    },
    write: false,
  });
  const mod = { exports: {} };
  const { createRequire } = await import("node:module");
  new Function("module", "require", compiled.outputFiles[0].text)(
    mod,
    createRequire(import.meta.url),
  );
  const worker = mod.exports.default;
  const admin = randomUUID();
  const env = {
    DB,
    ADMIN_PASSWORD: admin,
    LOCAL_PREVIEW: "1",
    ASSETS: { fetch: () => new Response("<title>Majlis</title>") },
  };
  let session = "";
  async function visit() {
    const response = await worker.fetch(
      new Request("http://localhost/api/home", {
        headers: { cookie: "__Host-majlis=obsolete" },
      }),
      env,
    );
    const value = response.headers.get("set-cookie");
    assert.match(
      value,
      /^__Host-majlis-v2=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=15552000$/,
    );
    return value.split(";")[0];
  }
  async function request(path, body, key = "", status = 200) {
    const r = await worker.fetch(
      new Request("http://localhost/api/" + path, {
        method: body ? "POST" : "GET",
        body: body ? JSON.stringify(body) : undefined,
        headers: {
          "Content-Type": "application/json",
          cookie: session,
          "CF-Connecting-IP": session || "local",
          Authorization: "Bearer " + key,
        },
      }),
      env,
    );
    assert.equal(r.status, status, path);
    return r.json();
  }
  const schedule = (day) =>
    request("admin", { action: "save", ramadan: day, eid: day }, admin);
  await schedule("2099-01-01");
  const locked = await worker.fetch(
    new Request("https://majlis.example/api/home?preview=1"),
    env,
  );
  const home = await locked.json();
  assert.equal(home.open, false);
  assert.equal(home.local, false);
  assert.equal(home.demo, false);
  assert.equal(home.official, true);
  assert.equal(home.name, "جزل");
  assert.deepEqual(home.gifts, []);
  const production = async (path, token = "", body, expected = 200) => {
    const res = await worker.fetch(
      new Request("https://majlis.example/api/" + path, {
        method: body ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          cookie: locked.headers.get("set-cookie").split(";")[0],
          Authorization: "Bearer " + token,
        },
        body: body ? JSON.stringify(body) : undefined,
      }),
      env,
    );
    assert.equal(res.status, expected, path);
    return res.json();
  };
  await production("admin", "wrong", { action: "brand" }, 403);
  const official = await production("admin", admin, { action: "brand" });
  assert.equal(official.id, home.id);
  assert.notEqual(official.secret, admin);
  assert.match(official.secret, /^[a-f0-9]{32}$/);
  await production("delete/" + home.id, official.secret, {}, 403);
  assert.equal((await production("admin", admin, {})).counts.rooms, 0);
  const look = { name: "محمد", avatar: 0, outfit: 1, hair: 2 };
  const family = [{ kind: 2, skin: 3, dress: 2, hair: 1, extra: 2 }];
  session = await visit();
  const { id, secret } = await request("create", {
    ...look,
    family,
    region: 3,
  });
  session = await visit();
  assert.deepEqual((await request("room/" + id)).family, family);
  await request("profile/" + id, { family, region: 1 }, "", 403);
  await request("profile/" + id, { family, region: 1 }, secret);
  assert.equal((await request("room/" + id)).region, 1);
  await request("profile/" + id, { family, region: 7 }, secret, 400);
  const gift = {
    sender: "أحمد",
    message: "رسالة خاصة",
    city: 0,
    perfume: 2,
    bottle: 0,
    card: 0,
    ribbon: 1,
    extra: 0,
  };
  await production("send/" + home.id, "", gift, 403);
  // Local verification bypass is used only for the write in this isolated database.
  await request("send/" + home.id, gift);
  for (const auth of ["", official.secret]) {
    const saved = await production("home?preview=1", auth);
    assert.equal(saved.owner, !!auth);
    assert.equal(saved.open, false);
    assert.equal(saved.gifts.length, 1);
    assert.equal(saved.gifts[0].sender, gift.sender);
    assert.ok(!("message" in saved.gifts[0]) && !("perfume" in saved.gifts[0]));
  }
  const { claim } = await request("send/" + id, gift);
  const sender = await request("create", { ...look, claim });
  const room = () => request("room/" + id + "?preview=1", undefined, secret);
  const g = (await room()).gifts[0];
  assert.ok(!("message" in g) && !("perfume" in g));
  await request("open/" + id, { gift: g.id }, secret, 403);
  await request("report/" + id, { gift: g.id });
  await request("report/" + id, { gift: g.id });
  const lockedAdmin = await request("admin", {}, admin);
  assert.equal(lockedAdmin.reports.length, 1);
  assert.equal(lockedAdmin.reports[0].message, undefined);
  assert.equal(lockedAdmin.counts.conversions, 1);
  const share = await worker.fetch(
    new Request("https://majlis.example/m/" + id),
    env,
  );
  const markup = await share.text();
  assert.match(markup, /مجلس محمد/);
  const path = "/og/" + id + ".jpg";
  assert.ok(markup.includes(path));
  const card = await worker.fetch(
    new Request("https://majlis.example" + path),
    env,
  );
  assert.equal(card.headers.get("content-type"), "image/jpeg");
  const bytes = new Uint8Array(await card.arrayBuffer());
  assert.ok(bytes.length < 300 * 1024);
  assert.deepEqual([...bytes.slice(0, 2)], [255, 216]);
  const image = await worker.fetch(
    new Request("https://majlis.example/og/" + id + ".png"),
    env,
  );
  assert.equal(image.headers.get("content-type"), "image/png");
  const shop = () =>
    worker.fetch(new Request("https://majlis.example/go/2/open"), env);
  assert.equal((await shop()).status, 302);
  assert.equal((await shop()).status, 302);
  const unlocked = await schedule("2020-01-01");
  assert.equal(unlocked.top[0].perfume, 2);
  assert.equal(unlocked.counts.clicks, 2);
  assert.equal((await production("home")).gifts[0].message, undefined);
  const received = await production("room/" + home.id, official.secret);
  assert.equal(received.gifts[0].message, gift.message);
  await production("remove/" + home.id, official.secret, {
    gift: received.gifts[0].id,
  });
  assert.deepEqual((await production("home")).gifts, []);
  const revealed = (await room()).gifts[0];
  assert.equal(revealed.reply, sender.id);
  assert.equal(revealed.message, gift.message);
  assert.equal((await request("room/" + id)).gifts[0].message, undefined);
  await request("open/" + id, { gift: g.id }, secret);
  assert.equal((await room()).gifts[0].opened, 1);
  await request("delete/" + id, {}, secret);
  await request("room/" + id, undefined, "", 404);
  session = "";
  await request("create", look, "", 401);
  await request("send/" + sender.id, gift, "", 401);
  await request("login", { credential: "bad" }, "", 404);
  await request(
    "admin",
    {
      action: "save",
      ramadan: "2099-01-01",
      eid: "2099-01-01",
      coupon: "TEST-ONLY",
    },
    admin,
  );
  session = await visit();
  const sid = session;
  const win = await request("create", look);
  await request("send/" + win.id, gift, "", 403);
  const contact = {
    name: "محمد",
    city: "الرياض",
    phone: "0501234567",
    marketing: false,
  };
  await request("contact/" + win.id, contact, "", 403);
  for (let i = 0; i < 30; i++) {
    session = await visit();
    await request("send/" + win.id, gift);
    await request("send/" + win.id, { ...gift, sender: "بديل" }, "", 409);
    if (i === 8 || i === 9) {
      assert.equal((await request("room/" + win.id)).account.coupon, "");
      session = sid;
      const own = await request("room/" + win.id);
      assert.equal(own.account.coupon, i === 9 ? "TEST-ONLY" : "");
      assert.equal(own.gifts[0].message, undefined);
      assert.equal(own.gifts[0].perfume, undefined);
    }
  }
  await request("claim/" + win.id, {}, "", 403);
  session = "";
  const visitor = await request("room/" + win.id);
  assert.equal(visitor.account.count, 30);
  assert.equal(visitor.account.participant, false);
  assert(!JSON.stringify(visitor).includes("501234567"));
  session = sid;
  await request("contact/" + win.id, contact);
  assert(
    !JSON.stringify(await request("room/" + win.id)).includes("501234567"),
  );
  const voucher = await request("claim/" + win.id, {});
  assert.equal((await request("claim/" + win.id, {})).code, voucher.code);
  const reward = (await request("admin", {}, admin)).rewards[0];
  assert.equal(reward.code, voucher.code);
  await request("admin", { action: "redeem", id: voucher.code }, admin);
  await request("admin", { action: "redeem", id: voucher.code }, admin, 409);
  await query("DELETE FROM majlis.sessions");
  assert.equal((await request("room/" + win.id)).owner, false);
});
