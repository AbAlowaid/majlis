// Only the application's routes are exposed to the temporary Quick Tunnel.
// Wrangler's developer APIs, logs, .dev.vars and admin actions never go through it.
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { unstable_dev } from "wrangler";
import { isIP } from "node:net";
const port = Number(process.env.PORT) || 8000;
const directory = ".wrangler/visitor-preview";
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
const worker = await unstable_dev("worker/index.ts", {
  config: "wrangler.jsonc",
  local: true,
  ip: "127.0.0.1",
  port: 0,
  inspectorPort: 0,
  persist: true,
  persistTo: directory,
  logLevel: "error",
  vars: { LOCAL_PREVIEW: "1" },
  experimental: {
    disableExperimentalWarning: true,
    watch: false,
    disableDevRegistry: true,
  },
});
const localOrigin = "http://127.0.0.1:" + worker.port;
const publicRoutes =
  /^\/(?:demo|how|privacy|store|m\/(?:example|[0-9a-f]{32})|og\/(?:home|example|[0-9a-f]{32})\.(?:png|jpg)|go\/\d+\/(?:open|catalog|sent|picker)|api\/(?:home|room\/(?:example|[0-9a-f]{32})))?$/;
const forms =
  /^\/api\/(?:create|(?:send|report)\/(?:example|[0-9a-f]{32})|(?:contact|claim|delete|remove|open|profile)\/[0-9a-f]{32})$/;
const types = {
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  mp4: "video/mp4",
  jpg: "image/jpeg",
  mp3: "audio/mpeg",
  webp: "image/webp",
  png: "image/png",
  svg: "image/svg+xml",
};
const files = new Map();
for (const name of readdirSync("dist", { recursive: true })) {
  const type = types[name.split(".").pop()];
  if (typeof type === "string")
    files.set("/" + name.replaceAll("\\", "/"), {
      type,
      body: readFileSync("dist/" + name),
    });
}
const hit = new Map();
setInterval(() => hit.clear(), 60000).unref();
const app = createServer(async (req, res) => {
  const stop = (status) => {
    res.writeHead(status);
    res.end();
  };
  try {
    const host = req.headers.host || "";
    const local =
      ["127.0.0.1:" + port, "localhost:" + port].includes(host) &&
      !req.headers["cf-ray"] &&
      !req.headers["x-forwarded-for"] &&
      !req.headers["cf-connecting-ip"];
    if (!local && !/^[a-z0-9-]+\.trycloudflare\.com$/.test(host))
      return stop(403);
    const origin = (local ? "http://" : "https://") + host;
    const input = new URL(req.url, origin);
    const path = input.pathname,
      post = req.method === "POST";
    if (
      input.origin !== origin ||
      (!post && !["GET", "HEAD"].includes(req.method))
    )
      return stop(400);
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("referrer-policy", "no-referrer");
    res.setHeader("x-robots-tag", "noindex,nofollow");
    const asset = files.get(path);
    if (asset && !post) {
      // Mobile media players request byte ranges for playback and resume.
      if (asset.type === "audio/mpeg" || asset.type === "video/mp4") {
        res.setHeader("accept-ranges", "bytes");
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
        if (range && req.method === "GET") {
          const length = asset.body.length;
          const start = Number(range[1]),
            end = range[2]
              ? Math.min(length - 1, Number(range[2]))
              : length - 1;
          if (start > end) {
            res.setHeader("content-range", "bytes */" + length);
            return stop(416);
          }
          res.writeHead(206, {
            "content-type": asset.type,
            "content-range": "bytes " + start + "-" + end + "/" + length,
            "content-length": end - start + 1,
            "cache-control": "public,max-age=300",
          });
          return res.end(asset.body.subarray(start, end + 1));
        }
      }
      res.writeHead(200, {
        "content-type": asset.type,
        "cache-control": "public,max-age=300",
        "content-length": asset.body.length,
      });
      return res.end(asset.body);
    }
    if (
      !(post ? forms : publicRoutes).test(path) &&
      !(
        local &&
        (post
          ? path === "/api/admin"
          : ["/admin", "/api/google"].includes(path))
      )
    )
      return stop(404);
    const ip = req.headers["cf-connecting-ip"] || "127.0.0.1";
    if (!isIP(ip)) return stop(403);
    hit.set(ip, (hit.get(ip) || 0) + 1);
    if (hit.get(ip) > 240) return stop(429);
    const headers = { "CF-Connecting-IP": ip };
    const bearer = req.headers.authorization;
    if (req.headers.cookie) headers.cookie = req.headers.cookie;
    if (bearer && path.startsWith("/api/")) headers.authorization = bearer;
    let body;
    if (post) {
      if (
        req.headers.origin !== origin ||
        !req.headers["content-type"]?.startsWith("application/json")
      )
        return stop(403);
      headers.origin = new URL(localOrigin).origin;
      headers["content-type"] = "application/json";
      const parts = [];
      let size = 0;
      for await (const part of req) {
        size += part.length;
        if (size > 11999) return stop(413);
        parts.push(part);
      }
      body = Buffer.concat(parts);
    }
    const preview =
      path === "/api/home" && input.searchParams.get("preview") === "1"
        ? "?preview=1"
        : "";
    const reply = await fetch(localOrigin + path + preview, {
      method: req.method,
      headers,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(12000),
    });
    const type = reply.headers.get("content-type") || "";
    if (reply.status >= 500) return stop(502);
    for (const k of [
      "content-type",
      "set-cookie",
      "content-security-policy",
      "cache-control",
    ])
      if (reply.headers.get(k)) res.setHeader(k, reply.headers.get(k));
    const location = reply.headers.get("location");
    if (location && path.startsWith("/go/"))
      res.setHeader("location", location);
    let bytes = Buffer.from(await reply.arrayBuffer());
    if (type.includes("text/html"))
      bytes = Buffer.from(bytes.toString().replaceAll(localOrigin, origin));
    if (
      !local &&
      type.includes("json") &&
      reply.ok &&
      !post &&
      req.method !== "HEAD"
    ) {
      const response = JSON.parse(bytes.toString());
      response.local = false;
      response.trialAvailable = true;
      bytes = Buffer.from(JSON.stringify(response));
    }
    res.writeHead(reply.status);
    res.end(bytes);
  } catch {
    if (!res.headersSent) stop(502);
    else res.end();
  }
});
app.listen(port, "127.0.0.1", () =>
  console.log("Ready on http://localhost:" + port),
);
async function close() {
  app.close();
  await worker.stop();
  process.exit(0);
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
