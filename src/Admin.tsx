import { useEffect, useState, type FormEvent } from "react";
import {
  BarChart3,
  House,
  TicketPercent,
  Flag,
  Settings,
  History,
  LogOut,
  RotateCw,
  ExternalLink,
  Download,
  Search,
  LockKeyhole,
  ChevronLeft,
  Check,
  Phone,
  X,
} from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { config as C, platinumAt } from "../config";
import { download } from "./util";
import "./admin.css";

type Activity = { day: number; rooms: number; gifts: number };
type Reward = {
  code: string;
  room: string;
  name: string;
  total: number;
  since: number | null;
  latest: number | null;
  redeemed: number | null;
};
type Dashboard = {
  email: string;
  official: boolean;
  settings: Record<string, string>;
  counts: Record<string, number>;
  daily: Activity[];
  traffic: { place: string; total: number }[];
  top: { perfume: number; count: number }[];
  rewards: Reward[];
  rooms: {
    id: string;
    name: string;
    season: string;
    created: number;
    total: number;
    paused: string;
  }[];
  offset: number;
  search: string;
  hasMore: boolean;
  reports: {
    id: string;
    room: string;
    name: string;
    sender: string;
    created: number;
    message?: string;
  }[];
  history: {
    id: string;
    actor: string;
    action: string;
    target: string;
    created: number;
  }[];
};
const tabs = [
  "نظرة عامة",
  "المجالس",
  "الجوائز",
  "البلاغات",
  "الإعدادات",
  "سجل الإدارة",
];
const icons = [BarChart3, House, TicketPercent, Flag, Settings, History];
const sources: Record<string, string> = {
  sent: "بعد إرسال الهدية",
  open: "بعد فتح الهدية",
  catalog: "كتالوج العطور",
  picker: "اختيار العطر",
};
const fields: Record<string, string> = {
  ramadan: "أول رمضان",
  eid: "أول العيد",
  coupon: "كوبون ١٠ هدايا",
  code: "كود الخصم عند فتح الهدية",
  expires: "آخر يوم للخصم",
  pauseCreate: "إيقاف فتح المجالس",
  pauseSend: "إيقاف إرسال الهدايا",
};
const actions: Record<string, string> = {
  login: "تسجيل دخول",
  pause: "إيقاف الإهداء لمجلس",
  resume: "استئناف الإهداء لمجلس",
  save: "تعديل الإعدادات",
  redeem: "تسليم جائزة",
  brand: "إدارة المجلس الرسمي",
  dismiss: "إغلاق بلاغ",
  remove: "حذف هدية مبلّغ عنها",
  contact: "عرض بيانات الاستلام",
};
const stamp = (n: number) =>
  new Date(n).toLocaleString("ar-SA-u-ca-gregory-nu-latn", {
    timeZone: "Asia/Riyadh",
    dateStyle: "medium",
    timeStyle: "short",
  });
const short = (n: number) =>
  new Date(n).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
const fmt = (n: number) => Number(n).toLocaleString("en-US");
type Payload = Record<string, unknown>;
class Denied extends Error {}
async function call(body: Payload) {
  const r = await fetch("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const value = await r.json();
  if (r.status === 403 || r.status === 401) throw new Denied(value.error);
  if (!r.ok) throw Error(value.error || "تعذّر تحميل البيانات");
  return value;
}
const stateKey = "majlis:admin-state";
async function begin() {
  const { client, nonce } = await call({ action: "begin" });
  const state = crypto.randomUUID();
  sessionStorage.setItem(stateKey, state);
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: client,
    nonce,
    state,
    scope: "openid email",
    response_type: "id_token",
    redirect_uri: location.origin + "/api/google",
    prompt: "select_account",
  }).toString();
  location.assign(u.href);
}
async function complete() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, "", "/admin");
  const state = sessionStorage.getItem(stateKey);
  sessionStorage.removeItem(stateKey);
  if (!state || fragment.get("state") !== state || !fragment.get("id_token"))
    throw Error("ما اكتمل تسجيل الدخول. حاول مرة ثانية.");
  await call({ action: "login", credential: fragment.get("id_token") });
}

function Overview({ data, go }: { data: Dashboard; go: (i: number) => void }) {
  const [days, setDays] = useState(7);
  const [active, pick] = useState(0);
  const rows = data.daily.slice(-days);
  const peak = Math.max(1, ...rows.flatMap((d) => [d.gifts, d.rooms]));
  const point = rows.find((r) => r.day === active) ?? rows[rows.length - 1];
  const c = data.counts;
  const pending = data.rewards.filter((x) => !x.redeemed).length;
  function exportStats() {
    const lines = rows.map((d) =>
      [new Date(d.day).toISOString().slice(0, 10), d.rooms, d.gifts].join(","),
    );
    download(
      new Blob(["\uFEFFالتاريخ,المجالس,الهدايا\r\n" + lines.join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
      "majlis-" + days + "-days.csv",
    );
  }
  return (
    <>
      <div className="totals">
        {[
          ["مجالس شخصية", c.rooms],
          ["الهدايا", c.gifts],
          ["هدايا مفتوحة", c.opened],
          ["نقرات المتجر", c.clicks],
        ].map(([name, total]) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{fmt(+total)}</strong>
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <section>
          <div className="bar-title">
            <h2>نشاط المجلس</h2>
            <div className="periods">
              {[7, 30].map((d) => (
                <button
                  key={d}
                  aria-pressed={days === d}
                  onClick={() => {
                    setDays(d);
                    pick(0);
                  }}
                >
                  {d === 7 ? "أسبوع" : "٣٠ يوم"}
                </button>
              ))}
            </div>
          </div>
          <div className="chart-info" aria-live="polite">
            <b>{short(point.day)}</b>
            <span>الهدايا {point.gifts}</span>
            <span>المجالس {point.rooms}</span>
          </div>
          <div className="admin-chart" dir="ltr">
            {rows.map((d) => (
              <button
                key={d.day}
                aria-label={
                  short(d.day) + "، " + d.gifts + " هدية، " + d.rooms + " مجلس"
                }
                aria-pressed={d === point}
                onFocus={() => pick(d.day)}
                onMouseEnter={() => pick(d.day)}
                onClick={() => pick(d.day)}
              >
                <i style={{ height: (d.gifts / peak) * 100 + "%" }} />
                <i style={{ height: (d.rooms / peak) * 100 + "%" }} />
              </button>
            ))}
          </div>
          <div className="axis" dir="ltr">
            <span>{short(rows[0].day)}</span>
            <span>اليوم</span>
          </div>
          <div className="bar-title">
            <small>بتوقيت الرياض</small>
            <button onClick={exportStats}>
              <Download size={17} /> تنزيل CSV
            </button>
          </div>
        </section>
        <section>
          <h2>للمتابعة</h2>
          {[
            [2, "طلبات بانتظار التسليم", pending],
            [3, "بلاغات مفتوحة", data.reports.length],
            [1, "مجالس بلغت ١٠ هدايا", c.qualified],
          ].map(([i, title, total]) => (
            <button className="metric-link" onClick={() => go(+i)} key={i}>
              {title}
              <b>{fmt(+total)}</b>
              <ChevronLeft size={16} />
            </button>
          ))}
          <p>
            متصفحات بجلسات سارية <b>{fmt(c.browsers)}</b>
          </p>
          <p>
            مجالس أُنشئت بعد الإهداء <b>{fmt(c.conversions)}</b>
          </p>
          <p>
            نسبتها من المجالس الشخصية{" "}
            <b>
              {c.rooms
                ? ((100 * c.conversions) / c.rooms).toFixed(1) + "٪"
                : "—"}
            </b>
          </p>
        </section>
        <section>
          <h2>مصادر نقرات المتجر</h2>
          {data.traffic.map((x) => (
            <div className="ranking" key={x.place}>
              {sources[x.place] || x.place}
              <b>{fmt(x.total)}</b>
            </div>
          ))}
          {!data.traffic.length && (
            <p>ما سجّلنا نقرات على روابط المتجر حتى الآن.</p>
          )}
          <small>نحسب نقرات روابط المنتجات. المبيعات تُتابع في المتجر.</small>
        </section>
        <section>
          <h2>العطور الأكثر إهداءً</h2>
          {!data.top.length && <p>تظهر أسماء العطور بعد موعد الفتح فقط.</p>}
          {data.top.map((x) => (
            <div className="ranking" key={x.perfume}>
              {C.perfumes[x.perfume]?.name}
              <b>{fmt(x.count)}</b>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

export default function Admin() {
  const [data, show] = useState<Dashboard>();
  const [tab, setTab] = useState(0);
  const [busy, wait] = useState(true);
  const [error, fail] = useState("");
  const [note, say] = useState("");
  const [updated, stampTime] = useState(0);
  const [filter, find] = useState("");
  const [state, select] = useState("all");
  const [contact, reveal] = useState<{
    code: string;
    phone: string;
    city: string;
  }>();
  const [dirty, edit] = useState(false);
  const [revision, reset] = useState(0);
  function leave() {
    show(undefined);
    reveal(undefined);
    say("");
    find("");
    edit(false);
    setTab(0);
  }
  function handle(e: unknown) {
    if (e instanceof Denied) leave();
    fail(
      e instanceof Error &&
        !(e instanceof TypeError) &&
        e.name !== "TimeoutError"
        ? e.message
        : "تعذّر الاتصال بالمجلس. حاول مرة ثانية.",
    );
  }
  async function run(body: Payload = {}, message = "") {
    wait(true);
    fail("");
    say("");
    try {
      const result = await call({
        offset: data?.offset,
        search: data?.search,
        ...body,
      });
      if (body.action === "logout") {
        leave();
        return;
      }
      if (body.action === "brand") {
        location.assign("/m/" + result.id + "#brand=" + result.secret);
        return;
      }
      if (body.action === "contact") {
        reveal({ code: String(body.id), ...result });
        return;
      }
      reveal(undefined);
      show(result);
      stampTime(Date.now());
      say(message);
      if (message) document.querySelector(".console")?.scrollTo(0, 0);
      edit(false);
      reset((x) => x + 1);
    } catch (e) {
      handle(e);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    async function load() {
      try {
        if (location.pathname === "/api/google") await complete();
        if ((await call({ action: "status" })).signedIn) await run();
      } catch (e) {
        handle(e);
      } finally {
        wait(false);
      }
    }
    load();
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  useEffect(() => {
    if (!data) return;
    const check = async () => {
      if (document.hidden) {
        reveal(undefined);
        return;
      }
      try {
        if (!(await call({ action: "status" })).signedIn) {
          leave();
          fail("انتهت الجلسة. سجّل الدخول من جديد.");
        }
      } catch {
        leave();
        fail("تعذّر تأكيد الجلسة. حدّث الصفحة.");
      }
    };
    const id = window.setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("beforeunload", warn);
    };
  }, [!!data, dirty]);
  if (!data)
    return (
      <main className="console sign-in">
        <section>
          <img src={C.logo} alt="جزل" width={68} />
          <h1>إدارة مجلس جزل</h1>
          <p>الدخول مخصّص لفريق الإدارة.</p>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              wait(true);
              fail("");
              try {
                await begin();
              } catch (e) {
                handle(e);
                wait(false);
              }
            }}
          >
            {busy ? (
              "جاري التحقق…"
            ) : (
              <>
                <FcGoogle size={24} /> الدخول باستخدام Google
              </>
            )}
          </button>
          {error && <p role="alert">{error}</p>}
          <a href="/">
            الرجوع إلى المجلس <ChevronLeft size={17} />
          </a>
        </section>
      </main>
    );
  const d = data,
    settings = d.settings;
  function discard() {
    return !dirty || confirm("عندك تعديلات ما حفظتها. تبي تتجاهلها؟");
  }
  function go(i: number) {
    if (i === tab || busy || !discard()) return;
    setTab(i);
    say("");
    fail("");
    reveal(undefined);
    edit(false);
    find("");
    select("all");
    document.querySelector(".console")?.scrollTo(0, 0);
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const changes = Object.keys(fields).filter(
      (k) =>
        String(values[k] ?? "0") !==
        (k === "ramadan" || k === "eid"
          ? settings[k].slice(0, 10)
          : settings[k]),
    );
    if (!changes.length) {
      say("ما فيه تغييرات للحفظ");
      edit(false);
      return;
    }
    const times = changes.includes("eid") || changes.includes("ramadan");
    if (
      confirm(
        "تأكيد تعديل " +
          changes.map((k) => fields[k]).join("، ") +
          "؟" +
          (times
            ? " تغيير الموعد قد يكشف الهدايا فورًا، وما يمكن التراجع عمّا انكشف."
            : ""),
      )
    )
      run(
        {
          ...values,
          action: "save",
          pauseCreate: values.pauseCreate ?? "0",
          pauseSend: values.pauseSend ?? "0",
        },
        "تم حفظ الإعدادات",
      );
  }
  const matches = d.rewards.filter(
    (r) =>
      (state === "all" || (state === "done") === !!r.redeemed) &&
      (r.code + " " + r.name)
        .toLowerCase()
        .includes(filter.toLowerCase().trim()),
  );
  return (
    <main className="console" aria-busy={busy}>
      <div className="desk">
        <aside>
          <div className="signature">
            <img width={44} src={C.logo} alt="" />
            إدارة مجلس جزل
          </div>
          <div
            className="sections"
            role="navigation"
            aria-label="أقسام الإدارة"
          >
            {tabs.map((name, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <Icon size={20} />
                  {name}
                </button>
              );
            })}
          </div>
          <div className="identity">
            <bdi>{d.email}</bdi>
            <button
              disabled={busy}
              onClick={() => {
                if (discard()) run({ action: "logout" });
              }}
            >
              <LogOut size={17} />
              تسجيل الخروج
            </button>
          </div>
        </aside>
        <div className="workspace">
          <div className="bar-title title-line">
            <div>
              <h1>{tabs[tab]}</h1>
              <small>آخر تحديث {stamp(updated)}</small>
            </div>
            <button
              disabled={busy}
              onClick={() => {
                if (discard()) run({}, "تم تحديث البيانات");
              }}
            >
              <RotateCw size={17} /> {busy ? "لحظة…" : "تحديث"}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {note && <p role="status">{note}</p>}
          {(settings.pauseCreate === "1" || settings.pauseSend === "1") &&
            tab !== 4 && (
              <button className="attention" onClick={() => go(4)}>
                تنبيه ·{" "}
                {settings.pauseCreate === "1" ? "فتح المجالس متوقف. " : ""}
                {settings.pauseSend === "1" ? "الإهداء متوقف. " : ""} مراجعة
                الإعدادات
              </button>
            )}
          {tab === 0 && <Overview data={d} go={go} />}
          {tab === 1 && (
            <section>
              <div className="bar-title">
                <h2>المجالس الشخصية</h2>
                {d.official && (
                  <button
                    onClick={() => run({ action: "brand" })}
                    disabled={busy}
                  >
                    إدارة مجلس جزل <ExternalLink size={16} />
                  </button>
                )}
              </div>
              <form
                className="lookup"
                onSubmit={(e) => {
                  e.preventDefault();
                  run({
                    search: new FormData(e.currentTarget).get("query"),
                    offset: 0,
                  });
                }}
              >
                <input
                  name="query"
                  type="search"
                  defaultValue={d.search}
                  aria-label="اسم المجلس أو معرّفه"
                  placeholder="اسم المجلس أو معرّفه"
                  maxLength={64}
                />
                <button className="primary" disabled={busy}>
                  <Search size={17} />
                  بحث
                </button>
              </form>
              {!d.rooms.length && <p>ما لقينا مجالس.</p>}
              {d.rooms.map((r) => (
                <div className="record" key={r.id}>
                  <div>
                    <a href={"/m/" + r.id} target="_blank" rel="noreferrer">
                      مجلس <bdi>{r.name}</bdi>
                      <ExternalLink size={15} />
                    </a>
                    <small>
                      {stamp(r.created)} · {r.total} هدية
                    </small>
                  </div>
                  <button
                    className="outline"
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          (r.paused === "1" ? "تفعيل" : "إيقاف") +
                            " استقبال الهدايا في مجلس " +
                            r.name +
                            "؟",
                        )
                      )
                        run(
                          {
                            action: r.paused === "1" ? "resume" : "pause",
                            id: r.id,
                          },
                          "تم تحديث المجلس",
                        );
                    }}
                  >
                    {r.paused === "1" ? "استئناف الإهداء" : "إيقاف الإهداء"}
                  </button>
                </div>
              ))}
              <div className="bar-title">
                <button
                  disabled={!d.offset || busy}
                  onClick={() => run({ offset: d.offset - 20 })}
                >
                  السابق
                </button>
                <small>صفحة {1 + d.offset / 20}</small>
                <button
                  disabled={!d.hasMore || busy}
                  onClick={() => run({ offset: d.offset + 20 })}
                >
                  التالي
                </button>
              </div>
            </section>
          )}

          {tab === 2 && (
            <section>
              <h2>طلبات جائزة الثلاثين</h2>
              <div className="lookup">
                <input
                  type="search"
                  value={filter}
                  onChange={(e) => find(e.target.value)}
                  placeholder="الاسم أو الطلب"
                  aria-label="البحث في الجوائز"
                />
                <select
                  value={state}
                  aria-label="حالة التسليم"
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="all">الكل</option>
                  <option value="pending">بانتظار التسليم</option>
                  <option value="done">تم التسليم</option>
                </select>
              </div>
              {!matches.length && <p>ما فيه طلبات مطابقة.</p>}
              {matches.map((r) => (
                <div className="record" key={r.code}>
                  <div>
                    <bdi>{r.name}</bdi>
                    <small>
                      رقم الطلب <bdi>{r.code}</bdi>
                    </small>
                    <a href={"/m/" + r.room} target="_blank" rel="noreferrer">
                      {r.total} هدية <ExternalLink size={15} />
                    </a>
                    {r.since && r.latest && (
                      <small>
                        أول هدية {stamp(r.since)} · آخر هدية {stamp(r.latest)}
                      </small>
                    )}
                  </div>
                  <div>
                    {r.redeemed ? (
                      <span>
                        <Check size={16} /> تم التسليم{" "}
                        <small>{stamp(r.redeemed)}</small>
                      </span>
                    ) : r.total < platinumAt ? (
                      <small>العدد أقل من ٣٠</small>
                    ) : null}
                    {contact?.code === r.code ? (
                      <>
                        <button onClick={() => reveal(undefined)}>
                          <X size={16} />
                          إخفاء البيانات
                        </button>
                        <p>
                          <bdi>{contact.phone}</bdi> ·{" "}
                          {contact.city || "المدينة غير محددة"}
                        </p>
                        {!r.redeemed && (
                          <button
                            className="primary"
                            disabled={busy || r.total < platinumAt}
                            onClick={() => {
                              if (
                                confirm(
                                  "تأكيد تسليم الجائزة إلى " +
                                    r.name +
                                    " للطلب " +
                                    r.code +
                                    "؟ ما تقدر تتراجع.",
                                )
                              )
                                run(
                                  { action: "redeem", id: r.code },
                                  "تم تسجيل التسليم",
                                );
                            }}
                          >
                            تأكيد التسليم
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        disabled={busy}
                        onClick={() => run({ action: "contact", id: r.code })}
                      >
                        <Phone size={16} />
                        بيانات الاستلام
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </section>
          )}
          {tab === 3 && (
            <section>
              <h2>بلاغات الهدايا · {d.reports.length}</h2>
              {!d.reports.length && <p>ما فيه بلاغات مفتوحة.</p>}
              {d.reports.map((r) => (
                <div className="record" key={r.id}>
                  <div>
                    <a href={"/m/" + r.room} target="_blank" rel="noreferrer">
                      مجلس {r.name}
                      <ExternalLink size={15} />
                    </a>
                    <small>
                      من {r.sender} · {stamp(r.created)}
                    </small>
                    {r.message ? (
                      <blockquote>{r.message}</blockquote>
                    ) : (
                      <p>
                        <LockKeyhole size={15} /> {C.ui.lockedMessage}
                      </p>
                    )}
                  </div>
                  <div>
                    <button
                      disabled={busy}
                      onClick={() =>
                        run({ action: "dismiss", id: r.id }, "تم إغلاق البلاغ")
                      }
                    >
                      إغلاق البلاغ
                    </button>
                    <button
                      className="remove"
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(
                            "حذف هدية " +
                              r.sender +
                              " من مجلس " +
                              r.name +
                              " نهائيًا؟",
                          )
                        )
                          run({ action: "remove", id: r.id }, "تم حذف الهدية");
                      }}
                    >
                      حذف الهدية
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}
          {tab === 4 && (
            <form
              className="preferences"
              onSubmit={save}
              onChange={() => edit(true)}
              key={revision}
            >
              <section>
                <h2>مواعيد فتح الهدايا</h2>
                <p>تُفتح الهدايا وقت المغرب في الرياض.</p>
                <div className="pairs">
                  {["ramadan", "eid"].map((k) => (
                    <label key={k}>
                      {fields[k]}
                      <input
                        type="date"
                        required
                        name={k}
                        defaultValue={settings[k].slice(0, 10)}
                      />
                      <small>
                        الموعد المحفوظ {stamp(Date.parse(settings[k]))}
                      </small>
                    </label>
                  ))}
                </div>
              </section>
              <section>
                <h2>أكواد المتجر</h2>
                <p>
                  استخدم أكوادًا مفعّلة في المتجر. اترك الحقل فارغًا لتعطيل الكود.
                </p>
                <div className="pairs">
                  {["coupon", "code", "expires"].map((k) => (
                    <label key={k}>
                      {fields[k]}
                      <input
                        type={k === "expires" ? "date" : "text"}
                        dir="ltr"
                        name={k}
                        defaultValue={settings[k]}
                        maxLength={48}
                      />
                    </label>
                  ))}
                </div>
              </section>
              <section>
                <h2>التحكم في استقبال المشاركات</h2>
                <p>الإيقاف مؤقت ويحفظ المجالس والهدايا الحالية.</p>
                {["pauseCreate", "pauseSend"].map((k) => (
                  <label className="toggle" key={k}>
                    <input
                      type="checkbox"
                      name={k}
                      value="1"
                      defaultChecked={settings[k] === "1"}
                    />
                    {fields[k]}
                  </label>
                ))}
              </section>
              <div className="save-admin">
                <button className="primary" disabled={busy || !dirty}>
                  حفظ التغييرات
                </button>
                {dirty && (
                  <button
                    type="button"
                    onClick={() => {
                      edit(false);
                      reset((x) => x + 1);
                    }}
                  >
                    تراجع
                  </button>
                )}
              </div>
            </form>
          )}
          {tab === 5 && (
            <section>
              <h2>آخر ٦٠ عملية إدارية</h2>
              {d.history.map((r) => (
                <div className="record" key={r.id}>
                  <div>
                    <b>{actions[r.action] || r.action}</b>
                    <small>
                      {r.action === "save"
                        ? r.target
                            .split(",")
                            .map((k) => fields[k])
                            .join("، ")
                        : r.target}
                    </small>
                  </div>
                  <div>
                    <bdi>{r.actor}</bdi>
                    <small>{stamp(r.created)}</small>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
