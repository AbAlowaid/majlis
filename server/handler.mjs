import pg from "pg";
import ca from "./supabase-ca.crt";
import { isIP } from "node:net";
import worker from "../worker/index.ts";
import html from "../dist/index.html";
import { database } from "./postgres.mjs";

// Times in milliseconds, counters and SQL COUNT(*) are within JS safe integers.
pg.types.setTypeParser(20, Number);
let db;
function productionDB() {
  if (!process.env.DATABASE_URL)
    throw new Error("Missing database configuration");
  if (!db) {
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { ca, rejectUnauthorized: true },
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 6000,
      query_timeout: 10000,
      allowExitOnIdle: true,
    });
    pool.on("error", (error) =>
      console.error("Database connection", error.code),
    );
    db = database(pool);
  }
  return db;
}

export default async function handler(req, res) {
  try {
    const host = req.headers.host;
    if (
      !/^[a-z0-9.-]+$/i.test(host) ||
      !req.url.startsWith("/") ||
      req.url.startsWith("//")
    ) {
      res.writeHead(400).end();
      return;
    }
    const origin = "https://" + host;
    const url = new URL(req.url, origin);
    if (
      url.origin !== origin ||
      !["HEAD", "GET", "POST"].includes(req.method)
    ) {
      res.writeHead(400).end();
      return;
    }
    const headers = new Headers();
    for (const name of ["authorization", "content-type", "origin", "cookie"]) {
      if (req.headers[name]) headers.set(name, req.headers[name]);
    }
    const ip = req.headers["x-vercel-forwarded-for"]?.split(",")[0].trim();
    if (ip && isIP(ip)) headers.set("CF-Connecting-IP", ip);
    let body;
    if (req.method === "POST") {
      const parts = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes >= 12000) {
          res.writeHead(413).end();
          return;
        }
        parts.push(chunk);
      }
      body = Buffer.concat(parts);
      headers.set("Content-Length", String(bytes));
    }
    const response = await worker.fetch(
      new Request(url, { method: req.method, headers, body }),
      {
        get DB() {
          return productionDB();
        },
        ASSETS: {
          fetch: async (asset) =>
            asset instanceof URL && asset.pathname === "/index.html"
              ? new Response(html)
              : new Response(null, { status: 404 }),
        },
        ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
        GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
        TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY,
        TURNSTILE_SECRET: process.env.TURNSTILE_SECRET,
      },
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(
      req.method === "HEAD"
        ? undefined
        : Buffer.from(await response.arrayBuffer()),
    );
  } catch (e) {
    console.error("Request failed", e.name);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}
