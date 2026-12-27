// node tests/people.mjs [sheet ...]
// Builds every wardrobe option without the site, checks that each one changes
// the figure, and saves qa/people-<sheet>.png. No server is needed.
import { chromium } from "playwright";
import { build } from "esbuild";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("qa", { recursive: true });
const { outputFiles } = await build({
  stdin: {
    resolveDir: ".",
    contents: `
      import * as T from "three";
      import { workshop } from "./src/craft";
      import { figure, floor, tailor } from "./src/people";
      import { outfit } from "./src/wardrobe";
      import { config } from "./config";
      const base = { skin: 1, dress: 0, hair: 0, extra: 0 };
      function make({ region = 0, stand = false, wave = 0, ...m }, scene = new T.Scene()) {
        const b = workshop([]);
        const f = figure(scene, b, outfit({ ...base, ...m }, region), tailor(), { stands: true });
        b.finish();
        f.stand(stand);
        f.arm.rotation.z = f.side * wave * 1.7;
        f.drape(wave);
        return { scene, f };
      }
      // Everything that can be seen: vertices, colours, placements and cloth.
      const seen = (m) => {
        const { scene } = make(m);
        let h = 7, meshes = 0;
        const add = (n) => {
          if (!Number.isFinite(n)) throw Error("Broken geometry " + JSON.stringify(m));
          h = (Math.imul(h, 31) + Math.round(n * 1e4)) | 0;
        };
        scene.updateMatrixWorld(true);
        scene.traverseVisible((o) => {
          if (!o.isMesh) return;
          meshes++;
          o.matrixWorld.elements.forEach(add);
          o.geometry.attributes.position.array.forEach(add);
          o.geometry.attributes.color?.array.forEach(add);
          o.instanceMatrix?.array.forEach(add);
          o.instanceColor?.array.forEach(add);
          const map = o.material.map?.image;
          if (map?.getContext) for (const n of new Uint32Array(map.getContext("2d").getImageData(0, 0, map.width, map.height).data.buffer)) h = (Math.imul(h, 31) + n) | 0;
        });
        return { h, meshes };
      };
      window.config = config;
      window.seen = seen;
      window.sheet = (cells, cols, size) => {
        const rows = Math.ceil(cells.length / cols), h = size * 1.2;
        const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        gl.setSize(cols * size, rows * h);
        gl.setScissorTest(true);
        document.body.style.margin = 0;
        document.body.replaceChildren(gl.domElement);
        cells.forEach((cell, i) => {
          const { scene } = make(cell);
          scene.background = new T.Color(i % 2 ? "#e7c08f" : "#dfb37e");
          scene.add(new T.HemisphereLight("#fff4dc", "#a86a45", 2));
          const sun = new T.DirectionalLight("#ffe7c2", 2.2);
          sun.position.set(-4, 7, 8);
          scene.add(sun);
          const cam = new T.PerspectiveCamera(24, size / h, 0.1, 60);
          const mid = cell.near ? 2.5 : cell.stand ? 1.45 : 1.95;
          const turn = cell.turn ?? 0, d = cell.near ? 8 : cell.stand ? 13.6 : 11.4;
          cam.position.set(d * Math.sin(turn), mid + 1.5, d * Math.cos(turn));
          cam.lookAt(0, mid, 0);
          const x = (i % cols) * size, y = (rows - 1 - Math.floor(i / cols)) * h;
          gl.setViewport(x, y, size, h);
          gl.setScissor(x, y, size, h);
          gl.render(scene, cam);
        });
      };`,
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "iife",
});
const kinds = [0, 1, 2, 3],
  regions = [0, 1, 2, 3, 4];
const all = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const sheets = {
  regions: [
    regions.flatMap((region) => kinds.map((kind) => ({ region, kind }))),
    4,
    300,
  ],
  standing: [
    regions.flatMap((region) =>
      kinds.map((kind) => ({ region, kind, stand: true })),
    ),
    4,
    300,
  ],
  back: [
    regions.flatMap((region) =>
      kinds.map((kind) => ({ region, kind, turn: 2.5, wave: 1 })),
    ),
    4,
    260,
  ],
  heads: [
    [
      ...all(6, (i) => ({ kind: 0, head: i + 1, near: 1 })),
      ...all(5, (i) => ({ kind: 1, head: i + 1, near: 1 })),
      { kind: 0, head: 1, cover: 6, near: 1 },
      ...all(5, (i) => ({ kind: 2, head: i + 1, near: 1 })),
      { kind: 2, head: 3, cover: 10, near: 1 },
      ...all(5, (i) => ({ kind: 3, head: i + 1, near: 1 })),
      { kind: 3, head: 4, cover: 9, near: 1 },
    ],
    6,
    260,
  ],
  hair: [
    [
      ...all(3, (i) => ({ kind: 0, head: 6, cut: i, tone: i, near: 1 })),
      ...all(3, (i) => ({ kind: 0, head: 5, cut: i, tone: 0, near: 1 })),
      ...all(6, (i) => ({ kind: 0, head: 6, beard: i, tone: 0, near: 1 })),
      ...all(5, (i) => ({ kind: 2, head: 1, cut: i, tone: i, near: 1 })),
      { kind: 2, head: 2, cut: 4, near: 1 },
      ...all(6, (i) => ({ kind: 3, head: 1, cut: i, tone: i % 4, near: 1 })),
    ],
    6,
    260,
  ],
  extras: [
    [
      ...all(7, (i) => ({ kind: 0, hold: i, region: 2 })),
      ...all(4, (i) => ({ kind: 1, face: i, jewel: i + 1 })),
      ...all(6, (i) => ({ kind: 0, wear: i + 1, dress: 1 })),
      ...all(4, (i) => ({ kind: 3, jewel: i + 1, eyes: i, trim: i + 1 })),
    ],
    7,
    230,
  ],
};
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--use-angle=d3d11",
    "--ignore-gpu-blocklist",
  ],
});
try {
  const open = async (width = 800, height = 600) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.addScriptTag({ content: outputFiles[0].text });
    return page;
  };
  const chosen = process.argv.slice(2);
  await Promise.all([
    ...Object.entries(sheets)
      .filter(([name]) => !chosen.length || chosen.includes(name))
      .map(async ([name, [cells, cols, size]]) => {
        const page = await open(
          cols * size,
          Math.ceil(cells.length / cols) * size * 1.2,
        );
        await page.evaluate(
          (args) => window.sheet(...args),
          [cells, cols, size],
        );
        await page.screenshot({ path: "qa/people-" + name + ".png" });
      }),
    // Every offered choice has to look different from the others beside it.
    ...kinds.map(async (kind) => {
      const page = await open();
      const report = await page.evaluate((kind) => {
        const C = window.config,
          male = kind % 2 === 0,
          bare = { kind, head: kind === 0 ? 6 : 1 };
        const range = (n, from = 0) =>
          Array.from({ length: n - from }, (_, i) => i + from);
        const choices = {
          head: [{ kind }, range(C.heads[kind].length, 1)],
          cover: [
            { kind, head: kind === 1 ? 1 : kind === 3 ? 2 : 1 + kind },
            range(C.covers.length, 1),
          ],
          dress: [{ kind }, range(C.fabrics.length)],
          trim: [{ kind }, range(C.trims.length, 1)],
          jewel: [{ kind }, range(C.jewels.length, 1)],
          hold: [{ kind }, range(C.holds.length)],
          face: [{ kind }, range(C.faces.length)],
          eyes: [{ kind }, range(C.irises.length)],
          skin: [{ kind }, range(C.skins.length)],
          tone: [bare, range(C.tones.length)],
          style: [{ kind }, range(6, 1)],
          ...(kind === 1 ? {} : { cut: [bare, range(C.cuts[kind].length)] }),
          ...(kind === 0 ? { beard: [{ kind }, range(C.beards.length)] } : {}),
          ...(male ? { wear: [{ kind }, range(C.wears.length, 1)] } : {}),
        };
        const same = [];
        let built = 0,
          most = 0;
        for (const [key, [from, values]] of Object.entries(choices)) {
          const looks = new Map();
          for (const value of values) {
            const { h, meshes } = window.seen({ ...from, [key]: value });
            built++;
            most = Math.max(most, meshes);
            if (looks.has(h)) same.push(key + " " + looks.get(h) + "=" + value);
            looks.set(h, value);
          }
        }
        // Leftovers from another character, and rooms saved with the first editor.
        for (let region = 0; region < 5; region++)
          for (const old of [
            { hair: 1 },
            { hair: 2 },
            { extra: 1 },
            { extra: 2 },
            { extra: 3 },
            { head: 6, cut: 5, wear: 5, beard: 5 },
          ]) {
            window.seen({ kind, region, ...old });
            window.seen({ kind, region, stand: true, ...old });
            built += 2;
          }
        return { same, built, most };
      }, kind);
      assert.deepEqual(
        report.same,
        [],
        "Options of character " + kind + " that look the same",
      );
      console.log(
        "Character",
        kind,
        "built",
        report.built,
        "ways, at most",
        report.most,
        "meshes",
      );
    }),
  ]);
} finally {
  await browser.close();
}
