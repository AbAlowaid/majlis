// Every number of gifts has to fit on the table without touching.
import { build } from "esbuild";
import assert from "node:assert/strict";
const { outputFiles } = await build({
  entryPoints: ["src/art.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
// Only the layout is needed here, not the logo.
globalThis.Image ??= class {
  decode = async () => {};
};
const { positions, tableFull } = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].text).toString("base64")
);
assert.equal(tableFull, 30);
for (let n = 1; n <= tableFull; n++) {
  const all = positions(n);
  assert.equal(all.length, n);
  all.forEach((p, i) => {
    const w = 0.84 * p.s,
      d = 0.69 * p.s;
    // The oval top is 4.7 by 3.7. The burner and lamp stand at its sides.
    assert.ok(
      Math.hypot((Math.abs(p.x) + w) / 4.7, (Math.abs(p.z) + d) / 3.71) <= 1,
      n + " gifts: number " + i + " hangs over the edge",
    );
    if (Math.abs(p.z) < 0.4 + d)
      assert.ok(Math.abs(p.x) + w < 3.5, n + " gifts reach the burner");
    for (const q of all.slice(i + 1))
      assert.ok(
        Math.abs(p.x - q.x) > (p.s + q.s) * 0.8 ||
          Math.abs(p.z - q.z) > (p.s + q.s) * 0.66,
        n + " gifts overlap",
      );
  });
}
console.log("1 to " + tableFull + " gifts fit on the table");
