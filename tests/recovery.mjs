// Recovery links: a real key works on a new device, a forged one is never saved.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const origin = process.env.URL || "http://localhost:8000";
if (new URL(origin).hostname !== "localhost") throw Error("Local preview only");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const viewport = { width: 390, height: 844 };
const owner = await browser.newContext({ viewport });
const other = await browser.newContext({ viewport });
const headers = { Origin: origin };
let id, secret;
try {
  await owner.request.get(origin + "/api/home");
  const made = await owner.request.post(origin + "/api/create", {
    headers,
    data: { name: "سارة", avatar: 0, outfit: 0, hair: 0 },
  });
  assert.equal(made.status(), 200);
  ({ id, secret } = await made.json());
  const visit = async (context, key) => {
    const p = await context.newPage();
    const loaded = p.waitForResponse((r) => r.url().includes("/api/room/"));
    await p.goto(origin + "/m/" + id + "#owner=" + key);
    await loaded;
    await p.waitForTimeout(600);
    assert.equal(new URL(p.url()).hash, "");
    const saved = await p.evaluate(
      (id) => [
        localStorage.getItem("majlis:" + id),
        localStorage.getItem("majlis:mine-v2"),
      ],
      id,
    );
    await p.close();
    return saved;
  };
  const forged = "f".repeat(32);
  assert.deepEqual(await visit(other, forged), [null, null]);
  // The owner's cookie grants access, but must not make a forged key look real.
  assert.deepEqual(await visit(owner, forged), [null, id]);
  assert.deepEqual(await visit(other, secret), [secret, id]);
  assert.deepEqual(await visit(other, forged), [secret, id]);
  console.log("Valid and forged recovery links passed.");
} finally {
  if (id)
    await other.request.post(origin + "/api/delete/" + id, {
      headers: { ...headers, Authorization: "Bearer " + secret },
      data: {},
    });
  await browser.close();
}
