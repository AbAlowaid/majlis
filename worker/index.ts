import SunCalc from "suncalc";
import { config as C, type Season } from "../config";
import { escape, og } from "./og";
interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  LOCAL_PREVIEW?: string;
  ADMIN_PASSWORD?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
}
type RecordRow = Record<string, any>;
const token = () => crypto.randomUUID().replaceAll("-", "");
async function hash(str: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)),
    ),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
}
function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private,no-store", "x-robots-tag": "noindex" },
  });
}
function requireOk(
  test: unknown,
  error = C.ui.invalidData,
  status = 400,
): asserts test {
  if (!test) throw json({ error }, status);
}
function clean(x: unknown, max: number) {
  requireOk(typeof x === "string");
  const s = x
    .normalize("NFKC")
    .replace(
      /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,
      " ",
    )
    .trim();
  requireOk(s && [...s].length <= max && !/[<>]/.test(s), C.ui.invalidText);
  const plain = s
    .toLowerCase()
    .replace(/[\p{M}ـ]/gu, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .split(/[^\p{L}]+/u);
  requireOk(
    !C.blocked.some((w) =>
      (" " + plain.join(" ") + " ").includes(" " + w.replace(/ة/g, "ه") + " "),
    ),
    C.ui.offensive,
  );
  return s;
}
function index(x: unknown, list: unknown[]) {
  requireOk(
    typeof x === "number" && Number.isInteger(x) && x >= 0 && x < list.length,
  );
  return x;
}
function sunset(day: string) {
  requireOk(/^\d{4}-\d\d-\d\d$/.test(day));
  const date = new Date(day + "T09:00:00Z");
  requireOk(Number.isFinite(+date) && date.toISOString().slice(0, 10) === day);
  return SunCalc.getTimes(date, 24.7136, 46.6753).sunset.toISOString();
}
function defaults() {
  return {
    ramadan: sunset(C.seasons.ramadan.date),
    eid: sunset(C.seasons.eid.date),
    ...C.discount,
  };
}
const demoId = "example";
const brandMarker = "official";

// The official room has its own revocable owner token, never the admin password.
async function brandToken(password: string, id: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode("majlis:owner:" + id),
  );
  return Array.from(new Uint8Array(bytes, 0, 16), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
async function route(req: Request, env: Env) {
  const u = new URL(req.url),
    path = u.pathname,
    local =
      env.LOCAL_PREVIEW === "1" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  const db = env.DB,
    now = Date.now();
  const sql = (q: string, ...params: unknown[]) =>
    db.prepare(q).bind(...params);
  const first = (q: string, ...params: unknown[]) =>
    sql(q, ...params).first<RecordRow>();
  const rows = async (q: string, ...params: unknown[]) =>
    (await sql(q, ...params).all<RecordRow>()).results;
  const roomById = async (id: string) => {
    if (id === demoId && !local) return null;
    const room = await first("SELECT * FROM rooms WHERE id=?", id);
    if (room?.secret === brandMarker) room.name = C.brand;
    if (room && id === demoId) room.name = C.copy.demoName;
    return room;
  };
  const options = async () => {
    const own = Object.fromEntries(
      (
        await rows(
          "SELECT * FROM settings WHERE key IN ('ramadan','eid','code','expires',?,?)",
          "sunset:" + C.seasons.ramadan.date,
          "sunset:" + C.seasons.eid.date,
        )
      ).map((x) => [x.key, x.value]),
    );
    const base = defaults();
    for (const season of ["ramadan", "eid"] as const) {
      const cacheKey = "sunset:" + C.seasons[season].date;
      if (!own[cacheKey])
        await sql(
          "INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO NOTHING",
          cacheKey,
          base[season],
        ).run();
      base[season] = own[season] || own[cacheKey] || base[season];
    }
    return {
      ...base,
      code: own.code ?? base.code,
      expires: own.expires ?? base.expires,
    };
  };
  // Keep the public identifier in settings so concurrent first visits and
  // subsequent deployments share one persistent room per season.
  async function officialRoom() {
    const k = "home:" + C.season;
    const lookup = () =>
      first(
        "SELECT rooms.* FROM rooms JOIN settings ON rooms.id=settings.value WHERE settings.key=? AND rooms.secret=?",
        k,
        brandMarker,
      );
    let room = await lookup();
    if (!room) {
      await db.batch([
        sql(
          "INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO NOTHING",
          k,
          token(),
        ),
        sql(
          "INSERT INTO rooms SELECT value,?,?,?,4,0,0,?,0 FROM settings WHERE key=? ON CONFLICT(id) DO NOTHING",
          brandMarker,
          C.brand,
          C.season,
          now,
          k,
        ),
      ]);
      room = await lookup();
    }
    requireOk(room, C.ui.failed, 500);
    room.name = C.brand;
    return room;
  }
  const ip = req.headers.get("CF-Connecting-IP") || "local";
  async function limit(kind: string, max: number, seconds = 60) {
    const span = seconds * 1000,
      window = Math.floor(now / span);
    const key = await hash([kind, window, ip].join("|"));
    const r = await first(
      "INSERT INTO limits VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=limits.hits+1 RETURNING hits",
      key,
      (window + 1) * span,
    );
    requireOk(r && r.hits <= max, C.ui.slowDown, 429);
    if (r.hits === 1) await sql("DELETE FROM limits WHERE until<?", now).run();
  }
  if (!local && path === "/m/example")
    return Response.redirect(new URL("/", u).href, 302);
  if (path.startsWith("/go/")) {
    const [, , num, place] = path.split("/");
    const i = index(Number(num), C.perfumes);
    requireOk(["sent", "open", "catalog", "picker"].includes(place));
    const link = C.perfumes[i].url || C.store || "/store?perfume=" + i;
    const dest = new URL(link, u);
    requireOk(["https:", "http:"].includes(dest.protocol));
    Object.entries({
      utm_source: "majlis",
      utm_medium: place,
      utm_campaign: C.season,
      utm_content: C.perfumes[i].name,
    }).forEach(([k, v]) => dest.searchParams.set(k, v));
    if (req.method === "GET")
      await sql(
        "INSERT INTO clicks VALUES(?,?,1) ON CONFLICT(perfume,place) DO UPDATE SET hits=clicks.hits+1",
        i,
        place,
      ).run();
    return Response.redirect(dest.toString(), 302);
  }
  if (path.startsWith("/og/")) {
    if (!local && path === "/og/home.png") return og(C.brand);
    const r = await roomById(path.slice(4).replace(/\.png$/, ""));
    requireOk(r, C.ui.missing, 404);
    return og(r.name);
  }
  if (!path.startsWith("/api/")) {
    if (
      !["/", "/demo", "/how", "/privacy", "/admin", "/store"].includes(path) &&
      !path.startsWith("/m/")
    )
      return env.ASSETS.fetch(req);
    if (path === "/demo" && !local) return new Response(null, { status: 404 });
    const asset = await env.ASSETS.fetch(new URL("/index.html", u));
    let html = (await asset.text()).replace("/icon-placeholder", () =>
      escape(C.logo),
    );
    const r = path.startsWith("/m/") ? await roomById(path.slice(3)) : null;
    const title = escape(
      r && r.id !== demoId
        ? C.ui.room + " " + r.name + " | " + C.title
        : C.title,
    );
    const image = r
      ? new URL("/og/" + r.id + ".png", C.domain || u.origin)
      : new URL(local ? "/majlis-3d.webp" : "/og/home.png", u);
    html = html.replace(
      /<title>.*?<\/title>/,
      () =>
        `<title>${title}</title><meta property="og:title" content="${title}"><meta property="og:description" content="${escape(C.copy.invite)}"><meta property="og:image" content="${escape(image.href)}"><meta property="og:url" content="${escape(new URL(path, C.domain || u.origin).href)}"><meta property="og:locale" content="ar_SA"><meta property="og:type" content="website">`,
    );
    return new Response(html, {
      status: path.startsWith("/m/") && !r ? 404 : 200,
      headers: {
        "content-type": "text/html;charset=utf-8",
        "cache-control": "no-store",
        "x-robots-tag": "noindex,nofollow",
        "referrer-policy": "no-referrer",
        "x-content-type-options": "nosniff",
        "content-security-policy":
          "default-src 'self'; script-src 'self' https://challenges.cloudflare.com https://www.youtube.com/iframe_api https://www.youtube.com/s/player/; frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com; connect-src 'self' https://challenges.cloudflare.com; img-src 'self' https: blob: data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      },
    });
  }
  const post = req.method === "POST";
  requireOk(post || req.method === "GET", C.ui.invalidRequest, 405);
  let b: RecordRow = {};
  if (post) {
    requireOk(
      !req.headers.get("origin") || req.headers.get("origin") === u.origin,
      C.ui.invalidRequest,
      403,
    );
    requireOk(
      req.headers.get("content-type")?.startsWith("application/json") &&
        Number(req.headers.get("content-length")) < 12000,
    );
    const raw = await req.text();
    requireOk(raw.length < 12000);
    try {
      b = JSON.parse(raw);
    } catch {
      throw json({ error: C.ui.invalidRequest }, 400);
    }
    requireOk(b && typeof b === "object");
  }
  function profile(profileId: string) {
    const region = index(b.region ?? 0, C.regions);
    requireOk(
      Array.isArray(b.family) && b.family.length > 0 && b.family.length <= 6,
    );
    const family = b.family.map((m: RecordRow) => {
      requireOk(m && typeof m === "object");
      return {
        kind: index(m.kind, C.avatars.slice(0, 4)),
        skin: index(m.skin, C.skins),
        dress: index(m.dress, C.fabrics),
        hair: index(m.hair, [0, 1, 2]),
        extra: index(m.extra, [0, 1, 2, 3]),
      };
    });
    return sql(
      "INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
      "family:" + profileId,
      JSON.stringify({ region, family }),
    );
  }

  async function human() {
    if (local) return;
    requireOk(
      env.TURNSTILE_SECRET &&
        env.TURNSTILE_SITE_KEY &&
        typeof b.challenge === "string",
      C.ui.challenge,
      403,
    );
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET,
          response: b.challenge,
          remoteip: ip,
        }),
      },
    );
    const verification = (await res.json()) as {
      success: boolean;
      hostname: string;
    };
    requireOk(
      verification.success && verification.hostname === u.hostname,
      C.ui.retry,
      403,
    );
  }
  const auth = req.headers.get("Authorization")?.replace(/^Bearer /, "") || "";
  const key = await hash(auth);
  const conf = await options();
  if (path === "/api/admin" && post) {
    await limit("admin", 18);
    requireOk(
      env.ADMIN_PASSWORD && key === (await hash(env.ADMIN_PASSWORD)),
      C.ui.invalidPassword,
      403,
    );
    if (b.action === "brand") {
      requireOk(!local && env.ADMIN_PASSWORD, C.ui.denied, 403);
      const room = await officialRoom();
      return json({
        id: room.id,
        secret: await brandToken(env.ADMIN_PASSWORD, room.id),
      });
    }
    if (b.action === "save") {
      const values = {
        ramadan: sunset(b.ramadan),
        eid: sunset(b.eid),
        code: b.code ? clean(b.code, 48) : "",
        expires: b.expires || "",
      };
      if (values.expires) sunset(values.expires);
      await db.batch(
        Object.entries(values).map(([k, v]) =>
          sql(
            "INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            k,
            v,
          ),
        ),
      );
    }
    if (b.action === "dismiss" || b.action === "remove") {
      requireOk(typeof b.id === "string");
      await (
        b.action === "remove"
          ? sql(
              "DELETE FROM gifts WHERE id IN (SELECT gift FROM reports WHERE id=?)",
              b.id,
            )
          : sql("DELETE FROM reports WHERE id=?", b.id)
      ).run();
    }
    const settings = b.action === "save" ? await options() : conf;
    const reports = await rows(
      "SELECT reports.id,rooms.name,rooms.season,g.sender,g.message FROM reports JOIN gifts g ON reports.gift=g.id JOIN rooms ON rooms.id=g.room",
    );
    reports.forEach((r) => {
      if (now < Date.parse(settings[r.season as Season])) delete r.message;
    });
    const counts = await first(
      "SELECT (SELECT count(*) FROM rooms WHERE id<>? AND secret<>?) rooms,(SELECT count(*) FROM gifts WHERE room<>?) gifts,(SELECT coalesce(sum(hits),0) FROM clicks) clicks,(SELECT count(*) FROM rooms WHERE converted=1) conversions",
      demoId,
      brandMarker,
      demoId,
    );
    const top = await rows(
      "SELECT perfume,count(*) count FROM gifts JOIN rooms ON gifts.room=rooms.id WHERE room<>? AND ((season='ramadan' AND CAST(? AS BIGINT) >= CAST(? AS BIGINT)) OR (season='eid' AND CAST(? AS BIGINT) >= CAST(? AS BIGINT))) GROUP BY perfume ORDER BY count DESC",
      demoId,
      now,
      Date.parse(settings.ramadan),
      now,
      Date.parse(settings.eid),
    );
    return json({ settings, counts, reports, top, official: !local });
  }
  if (path === "/api/create" && post) {
    await limit("create", 8);
    await human();
    const id = token(),
      secret = token(),
      claim = typeof b.claim === "string" ? await hash(b.claim) : "";
    const name = clean(b.name, 24);
    const avatar = index(b.avatar, C.avatars),
      outfit = index(b.outfit, C.outfits),
      hair = index(b.hair, C.hair);

    await db.batch([
      ...(b.family !== undefined ? [profile(id)] : []),
      sql(
        "INSERT INTO rooms VALUES(?,?,?,?,?,?,?,?,CASE WHEN EXISTS(SELECT 1 FROM gifts WHERE claim=? AND reply IS NULL AND room<>?) THEN 1 ELSE 0 END)",
        id,
        await hash(secret),
        name,
        C.season,
        avatar,
        outfit,
        hair,
        now,
        claim,
        demoId,
      ),
      sql(
        "UPDATE gifts SET reply=?,claim=NULL WHERE claim=? AND reply IS NULL",
        id,
        claim,
      ),
    ]);
    return json({ id, secret });
  }
  const [, , action, id] = path.split("/");
  const home = path === "/api/home";
  const demo = local && (home || id === demoId);
  if (demo && !(await roomById(demoId))) {
    await db.batch([
      sql(
        "INSERT INTO rooms VALUES(?,?,?,?,4,0,0,?,0) ON CONFLICT(id) DO NOTHING",
        demoId,
        "-",
        C.copy.demoName,
        C.season,
        now,
      ),
      ...C.copy.demoSenders.map((sender, i) =>
        sql(
          "INSERT INTO gifts VALUES(?,?,?,?,?,?,?,?,?,?,0,NULL,NULL,?) ON CONFLICT(id) DO NOTHING",
          "gift" + i,
          demoId,
          sender,
          [1, 0, 2, 3, 7, 1][i],
          1,
          i % 4,
          0,
          i % C.perfumes.length,
          i % C.bottles.length,
          C.seasons[C.season].messages[i % 4],
          now + i,
        ),
      ),
    ]);
  }
  const r =
    home && !local
      ? await officialRoom()
      : await roomById(demo ? demoId : id || "");
  requireOk(r, C.ui.notFound, 404);
  const official = r.secret === brandMarker;
  const owner = official
    ? !!env.ADMIN_PASSWORD &&
      !!auth &&
      auth === (await brandToken(env.ADMIN_PASSWORD, r.id))
    : !demo && r.secret === key;
  const season: Season = demo ? C.season : r.season;
  const at = Date.parse(conf[season]);
  const preview = local && demo && u.searchParams.get("preview") === "1";
  const open = now >= at || preview;
  if ((action === "room" || action === "home") && !post) {
    const reveal = open && owner;
    const gifts = await rows(
      "SELECT id,sender,city,card,ribbon,extra,opened" +
        (reveal ? ",perfume,bottle,message,reply" : "") +
        " FROM gifts WHERE room=? ORDER BY created DESC",
      r.id,
    );
    if (demo)
      for (const gift of gifts) {
        const i = C.copy.demoSenders.findIndex(
          (_, idx) => gift.id === "gift" + idx,
        );
        if (i >= 0) {
          gift.ribbon = [1, 4, 1, 1, 1, 4][i % 6];
          gift.city = [1, 0, 2, 3, 7, 4][i % 6];
        }
      }
    if (demo && open) {
      for (const g of gifts) {
        const i = C.copy.demoSenders.findIndex(
          (_, idx) => g.id === "gift" + idx,
        );
        if (i >= 0)
          Object.assign(g, {
            message: C.seasons[season].messages[i % 4],
            perfume: i % C.perfumes.length,
            bottle: 0,
          });
      }
      for (let i = gifts.length - 1; i >= 0; i--)
        if (gifts[i].perfume === undefined) gifts.splice(i, 1);
    }
    const discount =
      (reveal || (demo && open)) &&
      (!conf.expires || now <= Date.parse(conf.expires + "T23:59:59+03:00"))
        ? conf.code
        : "";
    return json({
      id: r.id,
      name: r.name,
      ...JSON.parse(
        (
          await first(
            "SELECT value FROM settings WHERE key=?",
            "family:" + r.id,
          )
        )?.value || "{}",
      ),
      avatar: r.avatar,
      outfit: r.outfit,
      hair: r.hair,
      owner,
      official,
      demo,
      season,
      local,
      now,
      at,
      open,
      gifts,
      discount,
      sitekey: local ? "" : env.TURNSTILE_SITE_KEY,
    });
  }
  requireOk(post);
  if (action === "send") {
    await limit("send", 10);
    await human();

    const claim = token(),
      gid = token();
    if (demo) {
      clean(b.message, 280);
      return json({ id: gid, sender: clean(b.sender, 24) });
    }
    const reply =
      typeof b.mine === "string" &&
      typeof b.key === "string" &&
      b.mine !== r.id &&
      (await roomById(b.mine))?.secret === (await hash(b.key))
        ? b.mine
        : null;
    await sql(
      "INSERT INTO gifts VALUES(?,?,?,?,?,?,?,?,?,?,0,?,?,?)",
      gid,
      r.id,
      clean(b.sender, 24),
      index(b.city, C.cities),
      index(b.ribbon, C.ribbons),
      index(b.card, C.cards),
      index(b.extra, C.extras),
      index(b.perfume, C.perfumes),
      index(b.bottle, C.bottles),
      clean(b.message, 280),
      await hash(claim),
      reply,
      now,
    ).run();
    return json({ claim });
  }
  if (["report", "open", "remove"].includes(action))
    requireOk(typeof b.gift === "string");
  if (action === "report") {
    await limit("report", 6);
    await sql(
      "INSERT INTO reports SELECT ?,id,? FROM gifts WHERE id=? AND room=? ON CONFLICT(gift) DO NOTHING",
      token(),
      now,
      b.gift,
      r.id,
    ).run();
    return json({ ok: true });
  }
  requireOk(owner, C.ui.denied, 403);
  if (action === "profile") {
    await profile(r.id).run();
  } else if (action === "delete") {
    requireOk(!official, C.ui.denied, 403);
    await db.batch([
      sql("UPDATE settings SET value='{}' WHERE key=?", "family:" + r.id),
      sql("DELETE FROM rooms WHERE id=?", r.id),
    ]);
  } else if (action === "remove") {
    await sql("DELETE FROM gifts WHERE id=? AND room=?", b.gift, r.id).run();
  } else if (action === "open") {
    requireOk(open, C.ui.tooEarly, 403);
    await sql(
      "UPDATE gifts SET opened=1 WHERE room=? AND id=?",
      r.id,
      b.gift,
    ).run();
  } else throw json({ error: C.ui.invalidRequest }, 404);
  return json({ ok: true });
}
export default {
  async fetch(req: Request, env: Env) {
    try {
      return await route(req, env);
    } catch (e) {
      if (e instanceof Response) return e;
      console.error(e instanceof Error ? e.name : "error");
      return json({ error: C.ui.failed }, 500);
    }
  },
};
