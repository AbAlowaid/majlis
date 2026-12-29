import { googleAdmin } from "./adminAuth";
import { couponAt, platinumAt, traits } from "../config";
import SunCalc from "suncalc";
import { config as C, type Season } from "../config";
import { escape, og } from "./og";
interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  LOCAL_PREVIEW?: string;
  GOOGLE_CLIENT_ID?: string;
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
    headers: {
      "cache-control": "private,no-store",
      "x-robots-tag": "noindex",
      "x-content-type-options": "nosniff",
      "cross-origin-resource-policy": "same-origin",
    },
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
    // Control, bidi and invisible characters can disguise a name.
    .replace(/[\p{Cc}\p{Cf}\u2028\u2029\u115f\u1160]/gu, " ")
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
          "SELECT * FROM settings WHERE key IN ('ramadan','eid','code','expires','coupon','pauseCreate','pauseSend',?,?,?)",
          "sunset:" + C.seasons.ramadan.date,
          "sunset:" + C.seasons.eid.date,
          "pause:" + (path.split("/")[3] || ""),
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
      coupon: own.coupon ?? "",
      pauseRoom: own["pause:" + (path.split("/")[3] || "")] === "1",
      pauseCreate: own.pauseCreate === "1" ? "1" : "0",
      pauseSend: own.pauseSend === "1" ? "1" : "0",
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
  async function within(kind: string, max: number, seconds = 60) {
    const span = seconds * 1000,
      window = Math.floor(now / span);
    const key = await hash([kind, window, ip].join("|"));
    const r = await first(
      "INSERT INTO limits VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=limits.hits+1 RETURNING hits",
      key,
      (window + 1) * span,
    );
    if (r?.hits === 1) await sql("DELETE FROM limits WHERE until<?", now).run();
    return !!r && r.hits <= max;
  }
  async function limit(kind: string, max: number, seconds = 60) {
    requireOk(await within(kind, max, seconds), C.ui.slowDown, 429);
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
    // The link always works, but one visitor can't inflate the store's counts.
    if (req.method === "GET" && (await within("click", 30)))
      await sql(
        "INSERT INTO clicks VALUES(?,?,1) ON CONFLICT(perfume,place) DO UPDATE SET hits=clicks.hits+1",
        i,
        place,
      ).run();
    return Response.redirect(dest.toString(), 302);
  }
  if (path.startsWith("/og/")) {
    const jpeg = path.endsWith(".jpg");
    await limit("og", 60);
    if (path === "/og/home.jpg" || path === "/og/home.png")
      return og(C.brand, jpeg);
    const r = await roomById(path.slice(4).replace(/\.(png|jpg)$/, ""));
    requireOk(r, C.ui.missing, 404);
    return og(r.name, jpeg);
  }
  const callback = path === "/api/google" && req.method === "GET";
  if (callback || !path.startsWith("/api/")) {
    if (
      !callback &&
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
      ? new URL("/og/" + r.id + ".jpg", C.domain || u.origin)
      : new URL("/og/home.jpg", u);
    html = html.replace(
      /<title>.*?<\/title>/,
      () =>
        `<title>${title}</title><meta property="og:title" content="${title}"><meta property="og:description" content="${escape(C.copy.invite)}"><meta property="og:image" content="${escape(image.href)}"><meta property="og:url" content="${escape(new URL(path, C.domain || u.origin).href)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="${title}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${escape(image.href)}"><meta name="twitter:title" content="${title}"><meta property="og:locale" content="ar_SA">`,
    );
    return new Response(html, {
      status: path.startsWith("/m/") && !r ? 404 : 200,
      headers: {
        "content-type": "text/html;charset=utf-8",
        "cache-control": "no-store",
        "x-robots-tag": "noindex,nofollow",
        "x-frame-options": "DENY",
        "permissions-policy": "camera=(), microphone=(), geolocation=()",
        "referrer-policy": callback
          ? "no-referrer"
          : "strict-origin-when-cross-origin",
        "cross-origin-opener-policy": "same-origin-allow-popups",
        "x-content-type-options": "nosniff",
        "content-security-policy":
          callback || path === "/admin"
            ? "default-src 'self'; script-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
            : "default-src 'self'; script-src 'self' https://challenges.cloudflare.com https://www.youtube.com/iframe_api https://www.youtube.com/s/player/; frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com; connect-src 'self' https://challenges.cloudflare.com; img-src 'self' https://i.ytimg.com blob: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      },
    });
  }
  const post = req.method === "POST";
  requireOk(post || req.method === "GET", C.ui.invalidRequest, 405);
  let b: RecordRow = {};
  if (post) {
    requireOk(req.headers.get("origin") === u.origin, C.ui.invalidRequest, 403);
    requireOk(
      req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ===
        "application/json" && Number(req.headers.get("content-length")) < 12000,
    );
    const raw = await req.text();
    requireOk(new TextEncoder().encode(raw).byteLength < 12000);
    try {
      b = JSON.parse(raw);
    } catch {
      throw json({ error: C.ui.invalidRequest }, 400);
    }
    requireOk(b && typeof b === "object" && !Array.isArray(b));
  }
  function profile(profileId: string) {
    const region = index(b.region ?? 0, C.regions);
    requireOk(
      Array.isArray(b.family) && b.family.length > 0 && b.family.length <= 6,
    );
    const family = b.family.map((m: RecordRow) => {
      requireOk(m && typeof m === "object");
      return {
        ...(m.name === undefined || m.name === ""
          ? {}
          : { name: clean(m.name, 20) }),
        kind: index(m.kind, C.avatars.slice(0, 4)),
        skin: index(m.skin, C.skins),
        dress: index(m.dress, C.fabrics),
        hair: index(m.hair, [0, 1, 2]),
        extra: index(m.extra, [0, 1, 2, 3]),
        ...Object.fromEntries(
          traits
            .filter(([key]) => m[key] !== undefined)
            .map(([key, size]) => {
              const v = m[key];
              requireOk(Number.isInteger(v) && v >= 0 && v < size);
              return [key, v];
            }),
        ),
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
        signal: AbortSignal.timeout(8000),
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
  const auth =
    req.headers.get("Authorization")?.match(/^Bearer ([a-f0-9]{32})$/i)?.[1] ||
    "";
  const key = await hash(auth);

  // A browser is recognised by a random bearer cookie. Store only its digest.
  const rawSession = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-majlis-v2=([a-f0-9]{64})(?:;|$)/)?.[1];
  const session = rawSession ? await hash("browser:" + rawSession) : "";
  const uid: string = session
    ? (
        await first(
          "SELECT uid FROM sessions WHERE key=? AND expires>?",
          session,
          now,
        )
      )?.uid || ""
    : "";
  const cookiesRequired = "فعّل ملفات الارتباط وحدّث الصفحة عشان نقدر نحفظ مجلسك";
  async function welcome(response: Response) {
    if (uid || req.method !== "GET") return response;
    await limit("visit", 120);
    const sid = token() + token(),
      age = 180 * 86400;
    await db.batch([
      sql("DELETE FROM sessions WHERE expires<=?", now),
      sql(
        "INSERT INTO sessions VALUES(?,?,?)",
        await hash("browser:" + sid),
        token(),
        now + age * 1000,
      ),
    ]);
    response.headers.set(
      "set-cookie",
      "__Host-majlis-v2=" +
        sid +
        "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" +
        age,
    );
    return response;
  }
  const rawAdmin = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-majlis-admin=([a-f0-9]{64})(?:;|$)/)?.[1];
  const adminKey = rawAdmin ? "admin:" + (await hash(rawAdmin)) : "";
  async function adminEmail() {
    if (!adminKey || !env.GOOGLE_CLIENT_ID) return "";
    const account = await first(
      "SELECT s.uid FROM sessions s JOIN admin_accounts a ON s.uid=a.email WHERE s.key=? AND s.expires>?",
      adminKey,
      now,
    );
    return (account?.uid as string) || "";
  }
  const brandToken = async (id: string) =>
    (await hash("brand:" + rawAdmin + ":" + id)).slice(0, 32);
  function audit(actor: string, action: string, target = "") {
    return sql(
      "INSERT INTO admin_events VALUES(?,?,?,?,?)",
      token(),
      actor,
      action,
      target,
      now,
    );
  }
  if (path === "/api/admin") {
    requireOk(post, C.ui.denied, 403);
    const client = env.GOOGLE_CLIENT_ID;
    const action = b.action || "dashboard";
    const withCookie = (response: Response, value: string, seconds: number) => {
      response.headers.set(
        "set-cookie",
        "__Host-majlis-admin=" +
          value +
          "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=" +
          seconds,
      );
      return response;
    };
    if (action === "begin" || action === "login") {
      await limit("admin-login", 18);
      requireOk(client, "تسجيل الدخول غير مفعّل لهذا الموقع", 503);
      const sid = token() + token(),
        key = "admin:" + (await hash(sid));
      if (action === "begin") {
        const nonce = token();
        await db.batch([
          sql("DELETE FROM sessions WHERE expires<=? OR key=?", now, adminKey),
          sql(
            "INSERT INTO sessions VALUES(?,?,?)",
            key,
            "nonce:" + nonce,
            now + 600000,
          ),
        ]);
        return withCookie(json({ client, nonce }), sid, 600);
      }
      requireOk(
        adminKey && typeof b.credential === "string",
        "انتهت مهلة الدخول",
        401,
      );
      const challenge = await first(
        "DELETE FROM sessions WHERE key=? AND uid LIKE 'nonce:%' AND expires>? RETURNING uid",
        adminKey,
        now,
      );
      requireOk(challenge, "انتهت مهلة الدخول، حاول مرة ثانية", 401);
      const email = await googleAdmin(
        b.credential,
        client,
        challenge.uid.slice(6),
      ).catch(() => "");
      requireOk(
        email &&
          (await first("SELECT 1 FROM admin_accounts WHERE email=?", email)),
        "تعذّر الدخول. استخدم حساب Google المصرّح له بالإدارة.",
        403,
      );
      const ttl = 8 * 3600;
      await db.batch([
        sql("INSERT INTO sessions VALUES(?,?,?)", key, email, now + ttl * 1000),
        audit(email, "login"),
      ]);
      return withCookie(json({ ok: true }), sid, ttl);
    }
    if (action === "logout") {
      if (adminKey)
        await sql("DELETE FROM sessions WHERE key=?", adminKey).run();
      return withCookie(json({ ok: true }), "", 0);
    }
    const email = await adminEmail();
    if (action === "status") return json({ signedIn: !!email });
    requireOk(email, C.ui.denied, 403);
    await limit("admin", 90);
    requireOk(
      [
        "dashboard",
        "save",
        "remove",
        "dismiss",
        "redeem",
        "brand",
        "pause",
        "resume",
        "contact",
      ].includes(action),
    );
    if (action === "brand") {
      requireOk(!local, C.ui.denied, 403);
      const room = await officialRoom();
      await audit(email, "brand", room.id).run();
      return json({ id: room.id, secret: await brandToken(room.id) });
    }
    if (action === "contact") {
      requireOk(typeof b.id === "string");
      const details = await first(
        "SELECT p.phone,p.city FROM rewards a JOIN participants p ON p.uid=a.uid WHERE a.code=?",
        b.id,
      );
      requireOk(details, C.ui.notFound, 404);
      await audit(email, "contact", b.id).run();
      return json(details);
    }
    const conf = await options();
    if (action === "pause" || action === "resume") {
      requireOk(
        typeof b.id === "string" &&
          /^[a-f0-9]{32}$/.test(b.id) &&
          (await roomById(b.id)),
      );
      await db.batch([
        sql(
          "INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
          "pause:" + b.id,
          action === "pause" ? "1" : "0",
        ),
        audit(email, action, b.id),
      ]);
    }
    if (b.action === "save") {
      const values = {
        ramadan: sunset(b.ramadan),
        eid: sunset(b.eid),
        coupon:
          b.coupon === undefined
            ? conf.coupon
            : b.coupon
              ? clean(b.coupon, 48)
              : "",
        pauseCreate:
          b.pauseCreate === undefined
            ? conf.pauseCreate
            : b.pauseCreate === "1"
              ? "1"
              : "0",
        pauseSend:
          b.pauseSend === undefined
            ? conf.pauseSend
            : b.pauseSend === "1"
              ? "1"
              : "0",
        code: b.code ? clean(b.code, 48) : "",
        expires: b.expires || "",
      };
      if (values.expires) sunset(values.expires);
      requireOk(values.eid >= values.ramadan, "تاريخ العيد يسبق رمضان");
      await db.batch([
        audit(
          email,
          "save",
          Object.keys(values)
            .filter(
              (k) =>
                values[k as keyof typeof values] !==
                conf[k as keyof typeof conf],
            )
            .join(","),
        ),
        ...Object.entries(values).map(([k, v]) =>
          sql(
            "INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            k,
            v,
          ),
        ),
      ]);
    }
    if (b.action === "dismiss" || b.action === "remove") {
      requireOk(typeof b.id === "string");
      await db.batch([
        audit(email, b.action, b.id),
        b.action === "remove"
          ? sql(
              "DELETE FROM gifts WHERE id IN (SELECT gift FROM reports WHERE id=?)",
              b.id,
            )
          : sql("DELETE FROM reports WHERE id=?", b.id),
      ]);
    }
    const settings = b.action === "save" ? await options() : conf;
    const reports = await rows(
      "SELECT reports.id,reports.created,rooms.name,rooms.id AS room,rooms.season,g.sender,CASE WHEN (rooms.season='ramadan' AND CAST(? AS BIGINT)>=CAST(? AS BIGINT)) OR (rooms.season='eid' AND CAST(? AS BIGINT)>=CAST(? AS BIGINT)) THEN g.message END AS message FROM reports JOIN gifts g ON reports.gift=g.id JOIN rooms ON rooms.id=g.room ORDER BY reports.created DESC",
      now,
      Date.parse(settings.ramadan),
      now,
      Date.parse(settings.eid),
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
    if (b.action === "redeem") {
      requireOk(typeof b.id === "string");
      const updated = await first(
        "UPDATE rewards SET redeemed=? WHERE code=? AND redeemed IS NULL AND (SELECT count(*) FROM entries e JOIN gifts g ON g.id=e.gift WHERE e.room=rewards.room AND e.uid<>rewards.uid)>=? RETURNING code",
        now,
        b.id,
        platinumAt,
      );
      requireOk(updated, "الطلب غير مؤهل أو سبق تسليمه", 409);
      await audit(email, "redeem", b.id).run();
    }
    const filter =
      typeof b.search === "string"
        ? b.search.trim().toLowerCase().slice(0, 64)
        : "";
    const pattern = "%" + filter.replace(/[!%_]/g, "!$&") + "%";
    const offset =
      Number.isInteger(b.offset) && b.offset >= 0 && b.offset < 10000000
        ? b.offset
        : 0;
    const day = 86400000,
      zone = 10800000,
      today = Math.floor((now + zone) / day);
    const [rewards, activity, traffic, rooms, history, totals] =
      await Promise.all([
        rows(
          "SELECT a.code,a.redeemed,p.name,a.room,(SELECT count(*) FROM entries e JOIN gifts g ON g.id=e.gift WHERE e.room=a.room AND e.uid<>a.uid) total,(SELECT min(g.created) FROM gifts g WHERE g.room=a.room) AS since,(SELECT max(g.created) FROM gifts g WHERE g.room=a.room) AS latest FROM rewards a JOIN participants p ON p.uid=a.uid ORDER BY CASE WHEN a.redeemed IS NULL THEN 0 ELSE 1 END,a.redeemed DESC,a.code",
        ),
        rows(
          "SELECT (created+10800000)/86400000 AS bucket, count(*) AS total, 'rooms' AS kind FROM rooms WHERE created>=? AND id<>? AND secret<>? GROUP BY 1 UNION ALL SELECT (created+10800000)/86400000 AS bucket,count(*) AS total,'gifts' AS kind FROM gifts WHERE created>=? AND room<>? GROUP BY 1",
          (today - 29) * day - zone,
          demoId,
          brandMarker,
          (today - 29) * day - zone,
          demoId,
        ),
        rows(
          "SELECT place,sum(hits) AS total FROM clicks GROUP BY place ORDER BY total DESC",
        ),
        rows(
          "SELECT r.id,r.name,r.season,r.created,coalesce(s.value,'0') AS paused,(SELECT count(*) FROM gifts g WHERE g.room=r.id) AS total FROM rooms r LEFT JOIN settings s ON s.key='pause:'||r.id WHERE r.id<>? AND r.secret<>? AND (lower(r.name) LIKE ? ESCAPE '!' OR r.id LIKE ? ESCAPE '!') ORDER BY r.created DESC,r.id LIMIT 21 OFFSET ?",
          demoId,
          brandMarker,
          pattern,
          pattern,
          offset,
        ),
        rows(
          "SELECT actor,action,target,created,id FROM admin_events ORDER BY created DESC LIMIT 60",
        ),
        first(
          "SELECT (SELECT count(*) FROM gifts WHERE room<>? AND opened=1) AS opened,(SELECT count(*) FROM sessions WHERE expires>? AND key NOT LIKE 'admin:%') AS browsers,(SELECT count(*) FROM (SELECT e.room FROM entries e JOIN gifts g ON g.id=e.gift JOIN proprietors p ON p.room=e.room AND p.uid<>e.uid GROUP BY e.room HAVING count(*)>=?) eligible) AS qualified",
          demoId,
          now,
          couponAt,
        ),
      ]);
    const daily = Array.from({ length: 30 }, (_, i) => ({
      day: (today - 29 + i) * day,
      rooms: 0,
      gifts: 0,
    }));
    for (const row of activity) {
      const point = daily[Number(row.bucket) - today + 29];
      if (point)
        point[row.kind === "rooms" ? "rooms" : "gifts"] = Number(row.total);
    }
    return json({
      email,
      settings,
      counts: { ...counts, ...totals },
      reports,
      top,
      rewards,
      official: !local,
      daily,
      traffic,
      rooms: rooms.slice(0, 20),
      hasMore: rooms.length > 20,
      offset,
      search: filter,
      history,
    });
  }
  const conf = await options();
  if (path === "/api/create" && post) {
    requireOk(uid, cookiesRequired, 401);
    requireOk(conf.pauseCreate !== "1", "فتح المجالس متوقف مؤقتًا", 409);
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
      sql("INSERT INTO proprietors VALUES(?,?)", id, uid),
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
  const proprietor =
    !demo && !official
      ? await first("SELECT uid FROM proprietors WHERE room=?", r.id)
      : null;
  const recoveryVerified = !official && !demo && !!auth && r.secret === key;
  const owner = official
    ? !!auth &&
      !!rawAdmin &&
      auth === (await brandToken(r.id)) &&
      !!(await adminEmail())
    : !demo && (recoveryVerified || (!!uid && proprietor?.uid === uid));
  const season: Season = demo ? C.season : r.season;
  const at = Date.parse(conf[season]);
  const preview = local && demo && u.searchParams.get("preview") === "1";
  const open = now >= at || preview;
  const duplicate = async () =>
    !!(
      uid &&
      (await first(
        "SELECT gift FROM entries WHERE room=? AND uid=?",
        r.id,
        uid,
      ))
    );
  const eligible = async () =>
    Number(
      (
        await first(
          "SELECT count(*) total FROM entries e JOIN gifts g ON g.id=e.gift WHERE e.room=? AND e.uid<>?",
          r.id,
          proprietor?.uid || "",
        )
      )?.total || 0,
    );
  if (post && action === "contact") {
    requireOk(
      uid && owner && !official && !demo && (await eligible()) >= platinumAt,
      C.ui.denied,
      403,
    );
    await limit("contact", 8);
    const phone = clean(b.phone, 24)
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
      .replace(/[ ()-]/g, "")
      .replace(/^(?:00966|0)(?=5)/, "+966");
    requireOk(
      /^\+[1-9]\d{7,14}$/.test(phone) &&
        (!phone.startsWith("+966") || /^\+9665\d{8}$/.test(phone)),
      "أدخل رقم جوال صحيح مع مفتاح الدولة",
    );
    await sql(
      "INSERT INTO participants VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET name=excluded.name,city=excluded.city,phone=excluded.phone,marketing=excluded.marketing,updated=excluded.updated",
      uid,
      clean(b.name, 24),
      phone,
      b.city ? clean(b.city, 50) : "",
      Number(b.marketing === true),
      now,
    ).run();
    return json({ ok: true });
  }
  const participant =
    uid && owner && !official && !demo
      ? !!(await first("SELECT uid FROM participants WHERE uid=?", uid))
      : false;
  const campaign = season + "-" + C.seasons[season].date;
  if (post && action === "claim") {
    await limit("claim", 12);
    requireOk(owner && participant && uid, C.ui.denied, 403);
    requireOk(
      (await eligible()) >= platinumAt && !(await duplicate()),
      "يتطلب الاستحقاق ٣٠ هدية من مشاركين مختلفين",
      409,
    );
    await sql(
      "INSERT INTO rewards VALUES(?,?,?,?,NULL) ON CONFLICT DO NOTHING",
      uid,
      campaign,
      r.id,
      token().slice(0, 16),
    ).run();
    const claim = await first(
      "SELECT code,redeemed FROM rewards WHERE uid=? AND campaign=? AND room=?",
      uid,
      campaign,
      r.id,
    );
    requireOk(claim, "لك جائزة واحدة في الموسم", 409);
    return json(claim);
  }
  const paused = conf.pauseSend === "1" || conf.pauseRoom;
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
    const count = demo ? 0 : await eligible();
    return welcome(
      json({
        id: r.id,
        name: r.name,
        ...(!demo
          ? {
              account: {
                coupon:
                  owner && !official && count >= couponAt ? conf.coupon : "",
                participant,
                sent: await duplicate(),
                count,
                claim:
                  uid && owner
                    ? await first(
                        "SELECT code,redeemed FROM rewards WHERE room=? AND uid=?",
                        r.id,
                        uid,
                      )
                    : null,
              },
            }
          : {}),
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
        recoveryVerified,
        official,
        demo,
        season,
        local,
        now,
        at,
        open,
        gifts,
        pauseCreate: conf.pauseCreate === "1",
        pauseSend: paused,
        discount,
        sitekey: local ? "" : env.TURNSTILE_SITE_KEY,
      }),
    );
  }
  requireOk(post);
  if (action === "send") {
    requireOk(!paused, "استقبال الهدايا متوقف مؤقتًا", 409);
    if (!demo) {
      requireOk(uid, cookiesRequired, 401);
      requireOk(
        !owner && proprietor?.uid !== uid && b.mine !== r.id,
        "ما تقدر تهدي مجلسك",
        403,
      );
      requireOk(!(await duplicate()), "سبق وأهديت هذا المجلس", 409);
    }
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
    const insert = sql(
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
    );
    try {
      await db.batch([
        sql("INSERT INTO entries VALUES(?,?,?)", r.id, uid, gid),
        insert,
      ]);
    } catch (e) {
      requireOk(!(await duplicate()), "سبق وأهديت هذا المجلس", 409);
      throw e;
    }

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
    await limit("profile", 30);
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
