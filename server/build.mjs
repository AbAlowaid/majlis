import { build } from "esbuild";
import { mkdir, cp, writeFile, rm } from "node:fs/promises";

const out = ".vercel/output";
const fn = out + "/functions/majlis.func";
const json = (file, value) => writeFile(file, JSON.stringify(value, null, 2));
await rm(out, { recursive: true, force: true });
await mkdir(fn, { recursive: true });
await cp("dist", out + "/static", {
  recursive: true,
  filter: (path) => !path.endsWith("index.html"),
});
await build({
  entryPoints: ["server/handler.mjs"],
  platform: "node",
  target: "node22",
  format: "cjs",
  bundle: true,
  outfile: fn + "/serve.cjs",
  footer: { js: "module.exports = module.exports.default;" },
  loader: {
    ".wasm": "binary",
    ".ttf": "binary",
    ".jpg": "binary",
    ".png": "binary",
    ".html": "text",
    ".crt": "text",
  },
  external: ["pg-native"],
});
await json(fn + "/.vc-config.json", {
  runtime: "nodejs24.x",
  handler: "serve.cjs",
  launcherType: "Nodejs",
  shouldAddHelpers: false,
  regions: ["bom1"],
  maxDuration: 30,
});
await json(out + "/config.json", {
  version: 3,
  routes: [
    // Static files skip the function, so give them its safety headers here.
    {
      src: "/(.*)",
      headers: {
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
      },
      continue: true,
    },
    { handle: "filesystem" },
    { src: "/(.*)", dest: "/majlis" },
  ],
});
