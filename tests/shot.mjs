// node tests/shot.mjs o=name [url=] [time=0-3] [region=0-4] [count=6] [w=390 h=844] [yaw=0,3,9] [member=0] [act=door] [fps=1]
// Saves qa/n-<name>.png. Demo room only, uses mocked room data.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("qa", { recursive: true });
const a = Object.fromEntries(process.argv.slice(2).map((x) => x.split("=")));
const b = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--use-angle=d3d11",
    "--ignore-gpu-blocklist",
  ],
});
const w = +(a.w || 1366),
  h = +(a.h || 768),
  mob = w < 600;
const c = await b.newContext({
  viewport: { width: w, height: h },
  isMobile: mob,
  hasTouch: mob,
  deviceScaleFactor: 1,
});
const p = await c.newPage();
p.on("pageerror", (e) => console.log("ERR", e.message));
p.on(
  "console",
  (m) =>
    m.type() === "error" &&
    !/youtube|ytimg|Failed to load/.test(m.text()) &&
    console.log(m.text().slice(0, 300)),
);
await p.addInitScript(
  (t) => localStorage.setItem("majlis-time", t),
  a.time ?? "1",
);
await p.route("**/api/home*", async (r) => {
  const res = await r.fetch();
  const j = await res.json();
  j.region = +(a.region || 0);
  if (a.name) j.name = a.name;
  if (a.family) j.family = JSON.parse(a.family);
  const n = +(a.count || 6);
  while (j.gifts.length < n)
    j.gifts.push({ ...j.gifts[j.gifts.length % 6], id: "x" + j.gifts.length });
  j.gifts.length = n;
  r.fulfill({ json: j });
});
await p.goto(a.url || "http://localhost:8000/", { waitUntil: "load" });
await p.waitForSelector("canvas[data-engine]", { timeout: 30000 });
await p.waitForTimeout(+(a.wait || 2500));
if (a.clean)
  await p.addStyleTag({
    content: ".invitation,header{display:none!important}",
  });
const turn = async (k, n) => {
  for (let i = 0; i < n; i++) await p.locator("canvas").press(k);
};
if (a.up) await turn("ArrowUp", +a.up);
if (a.zoom) await turn("+", +a.zoom);
if (a.out) await turn("-", +a.out);
if (a.act)
  await p.locator(".keyboard-scene ." + a.act).evaluate((e) => e.click());
if (a.member) {
  await p.getByText("أهل المجلس", { exact: true }).first().click();
  await p.waitForTimeout(400);
  await p.locator(".members button").nth(+a.member).click();
}
if (a.act || a.member) await p.waitForTimeout(+(a.after || 1500));
const shots = (a.yaw || "0").split(",").map(Number);
let at = 0;
for (const y of shots) {
  await turn(y > at ? "ArrowRight" : "ArrowLeft", Math.abs(y - at));
  at = y;
  await p.waitForTimeout(1200);
  await p.screenshot({
    path: "qa/n-" + a.o + (shots.length > 1 ? "-" + y : "") + ".png",
  });
}
if (a.fps)
  console.log(
    await p.evaluate(
      () =>
        new Promise((res) => {
          let n = 0,
            t = performance.now();
          const f = () => {
            n++;
            performance.now() - t > 3000
              ? res(n / 3)
              : requestAnimationFrame(f);
          };
          f();
        }),
    ),
  );
await b.close();
