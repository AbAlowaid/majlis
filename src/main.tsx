import { GiftList } from "./GiftList";
import { ShareImage, picturePage } from "./ShareImage";
import { Prize } from "./Account";
import { Editor, Social, Gallery, usePeriod } from "./Majlis";
import { SiWhatsapp } from "react-icons/si";
import { familyDefaults } from "../config";
import {
  useLayoutEffect,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Eye,
  EyeOff,
  AudioLines,
  Rotate3d,
  UsersRound,
  TicketPercent,
  VolumeX,
  Share2,
  Gift as Present,
  HousePlus,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  CircleHelp,
  LockKeyhole,
  Flag,
  Trash2,
  Copy,
  MessageCircle,
  ImageDown,
  ImagePlus,
  Bell,
  KeyRound,
  ArrowUpLeft,
  Store,
  Send,
  MailOpen,
  Trophy,
  PartyPopper,
  Sparkles,
  Settings,
  Plus,
  Link as LinkIcon,
} from "lucide-react";
import {
  config as C,
  defaults,
  noAvatar,
  couponAt,
  platinumAt,
  inviteText,
  type Gift,
  type Room,
  type Look,
} from "../config";
import { api, storage, wa, url, results, saveSummary, calendar } from "./util";
import {
  setSound,
  sound,
  startAmbience,
  mixRadio,
  televisionClick,
} from "./sound";
import "./television.css";
import { useRadio, RadioPlayer } from "./Radio";
import Stage from "./Stage";
import { bottleSvg } from "./art";

import "./style.css";
const copy = C.copy;
for (const [key, color] of Object.entries(C.colors))
  document.documentElement.style.setProperty("--" + key, color);
const loc = location.pathname,
  id = loc.startsWith("/m/") ? loc.split("/")[2] : "";
const sharing = new URLSearchParams(location.search).get("share") === "1";
const createdPage = "مجلسك جاهز";
const validRoom = /^[a-f0-9]{32}$/.test(id);
const incoming = validRoom
  ? location.hash.match(/^#(owner|brand)=([a-f0-9]{32})$/)
  : null;
const initial = incoming?.[1] === "owner" ? incoming[2] : "";
if (incoming || (validRoom && sharing))
  history.replaceState(null, "", location.pathname);
const savedKey = validRoom ? storage.get(id) : "";
let secret = incoming?.[2] || savedKey;

const date = (ms: number) =>
  new Date(ms).toLocaleString("ar-SA-u-ca-gregory-nu-latn", {
    timeZone: "Asia/Riyadh",
    dateStyle: "long",
    timeStyle: "short",
  });
function Button({
  children,
  click,
  cls = "",
  disabled = false,
  pressed,
}: {
  children: ReactNode;
  click?: () => void;
  cls?: string;
  disabled?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      aria-pressed={pressed}
      className={cls}
      onClick={click}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
function Wait({
  room: r,
  refresh,
  trial,
}: {
  room: Room;
  refresh: () => void;
  trial: boolean;
}) {
  const [left, set] = useState(() =>
    Math.max(0, Math.ceil((r.at - r.now) / 1000)),
  );
  useEffect(() => {
    const start = performance.now(),
      rem = r.at - r.now;
    const tick = () => {
      const diff = Math.max(
        0,
        Math.ceil((rem - (performance.now() - start)) / 1000),
      );
      set(diff);
      if (diff === 0 && !r.open && !trial) {
        clearInterval(timer);
        refresh();
      }
    };
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  }, [r.now, trial]);
  return (
    <div className="time">
      {r.open ? (
        <p>
          <Sparkles size={18} />
          {" " + C.ui.openNow + " "}
          <Sparkles size={18} />
        </p>
      ) : (
        <>
          <p>
            <span />
            {trial
              ? C.ui.demoCountdown
              : C.ui.opening + " " + C.seasons[r.season].opening}{" "}
            <span />
          </p>
          <div className="digits" dir="ltr">
            {[C.ui.day, C.ui.hour, C.ui.minute, C.ui.second].map((label, i) => (
              <div key={i}>
                <b>
                  {String(
                    Math.floor(left / [86400, 3600, 60, 1][i]) %
                      [100000, 24, 60, 60][i],
                  ).padStart(2, "0")}
                </b>
                <small>{label}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function Choices({
  items,
  value,
  set,
  colors,
}: {
  items: string[];
  value: number;
  set: (v: number) => void;
  colors?: string[];
}) {
  return (
    <div className="choices">
      {items.map((text, i) => (
        <Button cls={value === i ? "active" : ""} key={i} click={() => set(i)}>
          {colors?.[i] && <i style={{ background: colors[i] }} />}
          {text}
          {value === i && <Check size={14} />}
        </Button>
      ))}
    </div>
  );
}
function Challenge({
  site,
  token,
  reset,
}: {
  site: string;
  token: (v: string) => void;
  reset: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [domainError, showError] = useState(false);
  useEffect(() => {
    if (!site) return;
    const w = window as Window & {
      turnstile?: {
        render: (el: HTMLElement, opts: object) => string;
        remove: (id: string) => void;
      };
    };
    let widget = "";
    if (!document.getElementById("cf")) {
      const s = document.createElement("script");
      s.id = "cf";
      s.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      document.head.append(s);
    }
    const timer = setInterval(() => {
      if (w.turnstile && ref.current) {
        clearInterval(timer);
        widget = w.turnstile.render(ref.current, {
          sitekey: site,
          callback: token,
          "expired-callback": () => token(""),
          "error-callback": (code: string) => {
            if (String(code) === "110200") {
              showError(true);
              return true;
            }
            return false;
          },
          size: "flexible",
          language: "ar",
        });
      }
    }, 200);
    return () => {
      clearInterval(timer);
      if (widget) w.turnstile?.remove(widget);
      token("");
    };
  }, [site, reset]);
  return (
    <>
      <div ref={ref} />
      {domainError && (
        <p role="alert">
          ما قدرنا نتحقق من هذا الرابط.{" "}
          {location.hostname === "majlisjzl.vercel.app" && (
            <a href={"https://majlis-liart.vercel.app" + location.pathname}>
              افتح المجلس من الرابط البديل
            </a>
          )}
        </p>
      )}
    </>
  );
}
function Perfume({
  i,
  picker = false,
  store = false,
}: {
  i: number;
  store?: boolean;
  picker?: boolean;
}) {
  const p = C.perfumes[i];
  const photo = (
    <img
      src={store ? p.shopPhoto : p.image || bottleSvg(p.color)}
      alt={p.name}
    />
  );
  return (
    <div className="perf" key={i}>
      {picker ? (
        <a
          className="product-photo"
          href={"/go/" + i + "/picker"}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={"شاهد " + p.name + " في المتجر"}
        >
          {photo}
          <span>في المتجر ↗</span>
        </a>
      ) : (
        photo
      )}
      <div>
        <b>{p.name}</b>
        <div>{p.notes.join(" · ")}</div>
        <small>{p.line}</small>
      </div>
    </div>
  );
}
function App() {
  const [room, setRoom] = useState<Room>(),
    [err, error] = useState(""),
    [page, setPage] = useState(
      id && sharing
        ? C.ui.sharing
        : loc === "/how"
          ? C.ui.help
          : loc === "/privacy"
            ? C.ui.privacy
            : loc === "/store"
              ? C.ui.store
              : "",
    );
  const [quiet, mute] = useState(true),
    [boom, blast] = useState(false),
    [busy, lock] = useState(false),
    [toast, say] = useState(""),
    [motion, move] = useState("");
  const [gift, pack] = useState(defaults),
    [tab, change] = useState(0),
    [message, write] = useState(""),
    [sender, sign] = useState(""),
    [name, nameRoom] = useState("");
  const [selected, choose] = useState(""),
    [look, style] = useState<Look>(noAvatar),
    [claim, setClaim] = useState(""),
    [challenge, verify] = useState(""),
    [reset, retry] = useState(0),
    [opened, mark] = useState<string[]>([]);
  const { period, selector } = usePeriod();
  const [custom, setCustom] = useState<Look | null>(null);
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>();
  const [tv, showTV] = useState(false);
  const [category, setCategory] = useState(0);
  const [portrait, zoomMember] = useState(true);
  const [member, pickMember] = useState(0);
  const prizePage = "جائزة جزل",
    couponPage = "كوبون المتجر";
  const coupon = room?.owner && !room.official ? room.account?.coupon : "";
  const [burst, sparkle] = useState(0);
  const [unwrapped, unwrap] = useState(false);
  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => sparkle(0), 2200);
    return () => window.clearTimeout(timer);
  }, [burst]);
  // A new owner sees the coupon goal once, after closing the share page. It
  // stays due until then, as phones may reload the tab on return from WhatsApp.
  useEffect(() => {
    if (!room?.owner || room.official || page || tv || busy) return;
    if (!storage.get("goal" + room.id)) return;
    const timer = window.setTimeout(() => {
      storage.put("goal" + room.id, "");
      sparkle(Date.now());
      go(createdPage);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [room?.id, room?.owner, page, tv, busy]);
  const eligible =
    room?.account &&
    room.owner &&
    !room.official &&
    room.account.count >= platinumAt;

  const shown = useRef("");
  useEffect(() => {
    if (!room || page || tv || busy) return;
    const reward =
      eligible && !room.account?.claim?.redeemed
        ? prizePage
        : coupon
          ? couponPage
          : "";
    if (!reward || shown.current === reward || storage.get(reward + room.id))
      return;
    shown.current = reward;
    storage.put(reward + room.id, "1");
    if (reward === prizePage) storage.put(couponPage + room.id, "1");
    sparkle(Date.now());
    go(reward);
  }, [
    eligible,
    coupon,
    room?.id,
    room?.account?.claim?.redeemed,
    page,
    tv,
    busy,
  ]);
  const editing = page === "أهل المجلس";
  const designing = editing || page === C.ui.create;
  const examples = useRef<Gift[]>([]);
  const [isTrial, startTrial] = useState(loc === "/demo");
  const trialTime = useRef(0);
  function tryOpening(e: React.MouseEvent<HTMLAnchorElement>) {
    if (
      (id && id !== "example") ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    // Keep the sender's unsaved sample gift and sound selection during this run.
    e.preventDefault();
    go();
    mark([]);
    history.pushState(null, "", isTrial ? "/" : "/demo");
    startTrial(!isTrial);
  }
  useEffect(() => {
    const restore = () => {
      startTrial(location.pathname === "/demo");
      mark([]);
      go();
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const latest = useRef<Room | undefined>(undefined),
    resumeRadio = useRef(false),
    timer = useRef(0),
    last = useRef(0);
  const mineId = storage.get("mine-v2");
  const mine = /^[a-f0-9]{32}$/.test(mineId) ? mineId : "";
  function notify(s: string) {
    say(s);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => say(""), 3700);
  }

  const [powered, powerTV] = useState(false);
  const [channel, tune] = useState(0);
  const [clip, selectClip] = useState(0);
  const radio = useRadio(
    () => {
      resumeRadio.current = false;
      setSound(true);
    },
    () => notify(C.ui.radioError),
  );
  useEffect(() => startAmbience((active) => mute(!active)), []);
  useEffect(
    () => mixRadio(radio.active, powered, tv),
    [radio.active, powered, tv],
  );
  function openTV() {
    radio.pause();
    resumeRadio.current = false;
    greet(0);
    powerTV(true);
    showTV(true);
    televisionClick();
  }
  // The invitation is unmounted while a sheet is open. Restore its trigger
  // after it is rendered again, even when several sheets were visited.
  const returnFocus = useRef("");
  useLayoutEffect(() => {
    if (!room) return;
    if (page) {
      document.getElementById("sheet-title")?.focus({ preventScroll: true });
    } else if (returnFocus.current) {
      document
        .querySelector<HTMLElement>(returnFocus.current)
        ?.focus({ preventScroll: true });
      returnFocus.current = "";
    }
  }, [page, !!room]);
  function go(s = "") {
    if (s && !page) {
      const from = document.activeElement;
      returnFocus.current =
        [
          ".cta .gold",
          ".cta .secondary",
          ".milestone",
          ".coupon-link",
          ".hero-tools button:first-child",
          ".hero-tools button:last-child",
          "nav .share",
          "nav button:nth-child(2)",
          ".brand",
          "footer button:first-child",
          "footer .privacy",
          "footer .manage",
          "footer .new-room",
          ".keyboard-scene .family0",
          "canvas[data-engine]",
        ].find((q) => from?.matches(q)) ?? "";
    }
    if (s) {
      say("");
      radio.pause();
      resumeRadio.current = false;
    }
    if (s !== picturePage) setPhoto(undefined);
    setPage(s);
    greet(0);

    move("");
    if (s === C.ui.wrap) sound("gift");
    else if (s === C.ui.received) sound("open");
    else if (s === C.ui.sent) sound("glass");
    document.querySelector(".panel")?.scrollTo(0, 0);
  }
  function dismiss() {
    const panel = document.querySelector<HTMLElement>(".work>.panel");
    if (
      !panel ||
      !panel.animate ||
      matchMedia("(prefers-reduced-motion:reduce)").matches
    ) {
      go();
      return;
    }
    if (panel.inert) return;
    panel.inert = true;
    panel.animate(
      [
        { opacity: 1, translate: "0 0" },
        { opacity: 0, translate: "0 12px" },
      ],
      { duration: 135, easing: "ease-in", fill: "forwards" },
    ).onfinish = () => {
      if (panel.isConnected) go();
    };
  }
  async function refresh() {
    const count = ++last.current;
    try {
      const simulate = isTrial && performance.now() >= trialTime.current;
      let r: Room = await api(
        id && id !== "example"
          ? "room/" + id
          : "home" + (simulate ? "?preview=1" : ""),
        undefined,
        secret,
      );
      // An owner cookie can grant access even if an incoming recovery link is invalid.
      // Only remember a key the server verified independently of that cookie.
      if (initial && secret === initial && count === last.current) {
        if (r.recoveryVerified && r.id === id) {
          storage.put(id, initial);
          storage.put("mine-v2", id);
        } else {
          secret = savedKey;
          if (savedKey && savedKey !== initial)
            r = await api("room/" + id, undefined, savedKey);
        }
      }
      if ((r.local || r.trialAvailable) && r.demo && isTrial && !simulate) {
        r.open = false;
        r.at = r.now + Math.max(1, trialTime.current - performance.now());
      }
      if (count !== last.current) return;
      if (r.owner && !r.official && !r.demo && !storage.get("mine-v2"))
        storage.put("mine-v2", r.id);
      if (r.demo) r.gifts = [...examples.current, ...r.gifts];
      if (r.open && latest.current?.open === false) {
        blast(true);
        setTimeout(() => blast(false), 2500);
        sound("cannon");
      }
      const previous = latest.current;
      if (
        previous &&
        r.gifts.length > previous.gifts.length &&
        (r.owner || r.demo)
      )
        sparkle(Date.now());
      latest.current = r;
      setRoom(r);
      error("");
    } catch (e) {
      if (count === last.current && !latest.current) {
        if (
          id &&
          storage.get("mine-v2") === id &&
          (e as Error).message === C.ui.notFound
        )
          storage.put("mine-v2", "");
        error((e as Error).message);
      }
    }
  }
  useEffect(() => {
    trialTime.current = performance.now() + 4200;
    refresh();
    const unlock = isTrial
      ? window.setTimeout(
          refresh,
          Math.max(0, trialTime.current - performance.now() + 40),
        )
      : 0;
    const poll = setInterval(() => {
      if (!document.hidden) refresh();
    }, 10000);
    const check = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(unlock);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", check);
    };
  }, [isTrial]);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy && !tv) {
        dismiss();
      }
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [busy, page, tv]);
  async function run(f: () => Promise<void>) {
    if (busy) return;
    lock(true);
    try {
      await f();
    } catch (e) {
      notify(
        e instanceof TypeError ||
          e instanceof SyntaxError ||
          e instanceof DOMException
          ? C.ui.offline
          : (e as Error).message,
      );
      retry((v) => v + 1);
    } finally {
      lock(false);
    }
  }
  const [hidden, hide] = useState(false);
  const invitation = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = invitation.current;
    if (!node) return;
    const measure = () =>
      node.parentElement?.style.setProperty(
        "--measured",
        node.offsetHeight + "px",
      );
    measure();
    const observe = new ResizeObserver(measure);
    observe.observe(node);
    return () => observe.disconnect();
  }, [!!room, !!page, tv, hidden]);
  const [greeting, greet] = useState(0);

  const [openFailed, failOpen] = useState(false);
  const [lifting, lift] = useState(false);
  useEffect(() => {
    if (
      page !== C.ui.received ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      lift(false);
      return;
    }
    lift(true);
    const timer = window.setTimeout(() => lift(false), 750);
    return () => window.clearTimeout(timer);
  }, [page, selected]);
  if (!room)
    return (
      <main className="loading">
        {err ? (
          <>
            <h2>{err}</h2>
            <a href="/">{C.ui.backHome}</a>
          </>
        ) : (
          <img alt={C.brand} src={C.logo} />
        )}
      </main>
    );
  const r = room,
    season = C.seasons[r.season],
    available = r.open && (r.owner || r.demo);
  const list = r.gifts,
    actual = list.length,
    n = r.account?.count ?? actual,
    stages =
      r.official || r.demo
        ? C.stages.filter(([x]) => x !== couponAt)
        : C.stages,
    stage = stages.find(([x]) => x > n);
  const done = (g: Gift) => g.opened || opened.includes(g.id),
    all = available && actual > 0 && list.every(done);
  const chosen = list.find((g) => g.id === selected);
  const link = url(r.id),
    privateUrl = link + "#owner=" + secret;
  const tabs = [
    C.ui.perfume,
    C.ui.box,
    C.ui.bottle,
    C.ui.ribbon,
    C.ui.extra,
    C.ui.card,
  ];
  const preview = page === C.ui.wrap || motion === "close";
  const reveal =
    page === C.ui.received &&
    chosen &&
    available &&
    chosen.perfume != null &&
    chosen.bottle != null;
  const focus = preview
    ? gift
    : reveal
      ? { ...chosen, bottle: chosen.bottle!, perfume: chosen.perfume! }
      : undefined;
  function customize(index: number) {
    zoomMember(true);
    pickMember(index);
    style(
      custom ?? {
        avatar: r.avatar,
        outfit: r.outfit,
        hair: r.hair,
        region: r.region ?? 0,
        family: r.family ?? familyDefaults,
      },
    );
    go("أهل المجلس");
  }
  function create() {
    if (r.pauseCreate) return notify("فتح المجالس متوقف مؤقتًا");
    zoomMember(false);
    pickMember(0);
    nameRoom(sender);
    go(C.ui.create);
  }
  function give() {
    if (r.pauseSend && !r.owner) return notify("استقبال الهدايا متوقف مؤقتًا");
    setCategory(0);
    if (r.account?.sent) {
      notify("سبق وأهديت هذا المجلس");
      return;
    }
    if (r.owner && r.account) {
      go(C.ui.sharing);
      return;
    }
    change(0);
    go(C.ui.wrap);
  }
  function select(gid: string) {
    if (busy || lifting || !list.some((g) => g.id === gid)) return;
    failOpen(false);
    say("");
    choose(gid);
    if (available) {
      if (!done(list.find((g) => g.id === gid)!)) sparkle(Date.now());
      go(C.ui.received);
      move("reveal");
      if (!r.demo)
        run(async () => {
          try {
            await api("open/" + r.id, { gift: gid }, secret);
            mark((a) => (a.includes(gid) ? a : [...a, gid]));
          } catch (e) {
            failOpen(true);
            throw e;
          }
        });
      else mark((a) => (a.includes(gid) ? a : [...a, gid]));
    } else go(C.ui.inbox);
  }
  function next() {
    if (busy || lifting) return;
    const g = list.find((g) => !done(g));
    if (g) select(g.id);
    else go(C.ui.summary);
  }
  function send() {
    run(async () => {
      const result = await api("send/" + r.id, {
        ...gift,
        message,
        sender,
        challenge,
        mine,
        key: storage.get(mine),
      });
      if (r.demo)
        examples.current.unshift({
          ...gift,
          sender: result.sender,
          id: result.id,
          opened: 0,
          message,
        });
      setClaim(result.claim || "");
      move("close");
      sound("close");
      await Promise.all([
        new Promise((resolve) => setTimeout(resolve, 890)),
        refresh(),
      ]);
      sparkle(Date.now());
      move("placed");
      await new Promise((resolve) => setTimeout(resolve, 620));
      go(C.ui.sent);
    });
  }
  function make() {
    run(async () => {
      const result = await api("create", {
        name,
        ...look,
        family: look.family ?? familyDefaults,
        challenge,
        claim,
      });
      storage.put(result.id, result.secret);
      storage.put("mine-v2", result.id);
      storage.put("goal" + result.id, "1");
      const fallback =
        storage.get(result.id) === result.secret
          ? ""
          : "#owner=" + result.secret;
      location.assign("/m/" + result.id + "?share=1" + fallback);
    });
  }
  async function copyText(s: string, feedback: string = C.ui.copied) {
    try {
      await navigator.clipboard.writeText(s);
      notify(feedback);
    } catch {
      const a = document.createElement("textarea");
      a.value = s;
      document.body.append(a);
      a.select();
      const ok = document.execCommand("copy");
      a.remove();
      if (ok) notify(feedback);
      else window.prompt(C.ui.copy, s);
    }
  }
  const actions = (g: Gift) => (
    <div className="actions">
      <Button
        click={() => {
          choose(g.id);
          go(C.ui.report);
        }}
      >
        <Flag size={15} />
        {" " + C.ui.report}
      </Button>
      {r.owner && (
        <Button
          click={() => {
            choose(g.id);
            go(C.ui.deleteGift);
          }}
        >
          <Trash2 size={15} />
          {" " + C.ui.remove}
        </Button>
      )}
    </div>
  );
  const challengeEl = (
    <Challenge site={r.sitekey} token={verify} reset={reset} />
  );
  const verified = !r.sitekey || !!challenge;
  function toggleAudio() {
    if (!quiet || radio.active) {
      resumeRadio.current = radio.active;
      radio.pause();
      setSound(false);
    } else {
      setSound(true);
      if (resumeRadio.current && radio.index !== null) radio.toggle();
      resumeRadio.current = false;
    }
  }
  const toolbar = (
    <header>
      <button
        aria-label={C.brand}
        className="brand"
        onClick={() => go(C.ui.about)}
      >
        <img alt={C.brand} src={C.logo} />
      </button>
      <nav>
        <button
          className="round"
          data-audio-control
          aria-label={quiet && !radio.active ? C.ui.unmute : C.ui.mute}
          onClick={toggleAudio}
        >
          {quiet && !radio.active ? <VolumeX /> : <AudioLines />}
        </button>
        <button
          className="round"
          aria-label={C.ui.help}
          onClick={() => go(C.ui.help)}
        >
          <CircleHelp /> <span>{C.ui.help}</span>
        </button>
        <button
          className="round"
          aria-label={hidden ? "إظهار تفاصيل المجلس" : "إخفاء تفاصيل المجلس"}
          aria-expanded={!hidden}
          onClick={() => hide(!hidden)}
        >
          {hidden ? <Eye /> : <EyeOff />}
        </button>
        <button
          className="share"
          aria-label={C.ui.share}
          onClick={() => go(C.ui.sharing)}
        >
          <Share2 /> <span>{C.ui.share}</span>
        </button>
      </nav>
    </header>
  );
  return (
    <main
      data-period={period}
      className={
        (hidden && !page ? "exploring " : "") +
        (tv ? "watching " : "") +
        (r.open ? "night " : "") +
        (boom ? "boom " : "") +
        (motion === "placed" ? "receiving " : page ? "inside " : "") +
        (focus ? "focused" : "")
      }
    >
      <div className="scenery" />
      {burst > 0 && (
        <div key={burst} aria-hidden="true" className="celebrate">
          {Array.from({ length: page === couponPage ? 44 : 24 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                animationDelay: ((i * i * 97 + 13 * i) % 560) + "ms",
                animationDuration: 1 + (i % 7) * 0.1 + "s",
              }}
            >
              ✦
            </i>
          ))}
        </div>
      )}
      {!page && !tv && <RadioPlayer radio={radio} />}
      {!page && greeting > 0 && (
        <span className="welcome" role="status" key={greeting}>
          {C.ui.greetings[(greeting - 1) % C.ui.greetings.length]}
        </span>
      )}
      {!page && !tv && toolbar}
      {!page && !hidden && (
        <div ref={invitation} className="invitation">
          <div className="hero">
            {r.season === "eid" && <strong>{season.headline}</strong>}
            <div className="hero-tools">
              <button
                className="kicker"
                aria-label={actual ? undefined : "قائمة الهدايا"}
                onClick={() => go(C.ui.inbox)}
              >
                <Present size={18} />
                {actual
                  ? actual +
                    " " +
                    (actual > 2 && actual <= 10 ? C.ui.gifts : C.ui.gift)
                  : "الهدايا"}
              </button>
              {selector}
              <button className="kicker" onClick={() => customize(0)}>
                <UsersRound size={18} />
                أهل المجلس
              </button>
            </div>
            <h1
              style={
                r.name.length > 9
                  ? {
                      fontSize:
                        "clamp(20px," +
                        127 / (r.name.length + 5) +
                        "vmin,58px)",
                    }
                  : {}
              }
            >
              {C.ui.room + " "}
              {r.name}
            </h1>
            <Wait room={r} refresh={refresh} trial={isTrial} />
          </div>
          <div className="controls">
            <button className="milestone" onClick={() => go(C.ui.levels)}>
              {stage ? (
                <>
                  <span className="progress">
                    <i style={{ width: (n / stage[0]) * 100 + "%" }} />
                  </span>
                  {stage[0] - n === 2
                    ? C.ui.twoMore
                    : stage[0] - n === 1
                      ? C.ui.oneMore
                      : C.ui.left +
                        " " +
                        (stage[0] - n) +
                        (" " +
                          (stage[0] - n > 10 ? C.ui.gift : C.ui.gifts))}{" "}
                  {stage[0] === couponAt
                    ? r.owner
                      ? "وتفتح كوبون المتجر"
                      : "ويحصل صاحب المجلس على كوبون"
                    : stage[0] === platinumAt
                      ? C.ui.surpriseOn
                      : stage[0] === 8
                        ? C.ui.lightsOn
                        : stage[0] === 3
                          ? C.ui.rugOn
                          : C.ui.waterOn}
                </>
              ) : (
                <>
                  <Trophy size={17} className="platinum-cup" />
                  {C.ui.platinum + " · " + C.ui.full}
                </>
              )}
            </button>
            <div
              className={"cta" + (r.official && !r.owner ? " public-cta" : "")}
            >
              <Button
                cls="gold"
                disabled={
                  (!!r.account?.sent && !available) ||
                  (!!r.pauseSend && !r.owner && !available)
                }
                click={available && actual ? next : give}
              >
                {available && actual ? (
                  <>
                    {all ? <PartyPopper /> : <MailOpen />}
                    {all ? C.ui.summary : C.ui.openGifts}
                  </>
                ) : (
                  <>
                    {r.owner && r.account ? <Share2 /> : <Present />}
                    {r.pauseSend && !r.owner
                      ? "الإهداء متوقف"
                      : r.account?.sent
                        ? "هديتك وصلت ✓"
                        : r.owner && r.account
                          ? C.ui.shareRoom
                          : copy.give}
                  </>
                )}
                <ChevronLeft size={20} />
              </Button>
              {r.owner && r.account && !(available && actual) ? (
                <Button cls="secondary" click={() => go(picturePage)}>
                  <ImagePlus /> صورة دعوة
                </Button>
              ) : r.owner ? (
                <Button cls="secondary" click={() => go(C.ui.sharing)}>
                  <Share2 />
                  {" " + C.ui.shareRoom}
                </Button>
              ) : mine && mine !== r.id ? (
                <a className="secondary" href={"/m/" + mine}>
                  <HousePlus /> {C.ui.myRoom}
                </a>
              ) : (
                <Button cls="secondary" click={create} disabled={r.pauseCreate}>
                  <HousePlus />
                  {r.pauseCreate ? "متوقف مؤقتًا" : copy.create}
                </Button>
              )}
            </div>
            {available && actual > 0 && !r.account && (
              <Button cls="sub" click={give}>
                <Plus size={16} />
                {copy.give}
              </Button>
            )}
          </div>
          <footer>
            <button onClick={() => go(C.ui.about)}>
              {r.demo ? C.ui.demo : C.title}
            </button>
            {coupon && (
              <button className="coupon-link" onClick={() => go(couponPage)}>
                <TicketPercent size={18} /> كوبوني
              </button>
            )}
            <button className="privacy" onClick={() => go(C.ui.privacy)}>
              {C.ui.privacy}
            </button>
            {r.owner && (
              <button className="manage" onClick={() => go(C.ui.manageRoom)}>
                <Settings size={14} />
                {" " + C.ui.manage}
              </button>
            )}
            {mine && mine !== r.id && !r.owner && (
              <button className="new-room" onClick={create}>
                <Plus size={14} /> مجلس جديد
              </button>
            )}
            {(r.trialAvailable || (r.local && r.demo)) && (
              <a
                className="trial-link"
                onClick={tryOpening}
                href={isTrial ? "/" : "/demo"}
              >
                <MailOpen size={15} />
                {isTrial ? C.ui.finishTrial : C.ui.tryOpen}
              </a>
            )}
          </footer>
        </div>
      )}
      {designing && (
        <button
          className="portrait-switch"
          onClick={() => zoomMember(!portrait)}
        >
          <Rotate3d size={15} />
          {portrait ? "شوف الكل" : "قرّب الشخصية"}
        </button>
      )}
      <Stage
        exploring={hidden && !page}
        roomName={page === C.ui.create ? name : r.name}
        creating={designing}
        member={designing && portrait ? member : undefined}
        qualified={n}
        period={period}
        channel={channel}
        watching={tv}
        powered={powered}
        quiet={quiet}
        clip={clip}
        station={radio.active ? radio.index : null}
        interact={(id) => {
          if (id === "tvBlocked") {
            setSound(false);
            return;
          }
          if (id === "tvOff") {
            powerTV(false);
            showTV(false);
            televisionClick();
            return;
          }
          if (id === "tvEnded") {
            selectClip((i) => (i + 1) % C.television[channel].clips.length);
            return;
          }
          if (tv) {
            if (id === "tvSound") {
              toggleAudio();
              return;
            }
            if (id === "tvWatch") {
              powerTV(true);
              return;
            }
            televisionClick();
            if (id === "tvClose") showTV(false);
            if (id === "tvNext" || id === "tvPrev") {
              const count = C.television.length;
              tune((i) => (i + (id === "tvNext" ? 1 : -1) + count) % count);
              selectClip(0);
            }
            if (id === "tvClip" || id === "tvPreviousClip") {
              const count = C.television[channel].clips.length;
              selectClip(
                (i) => (i + (id === "tvClip" ? 1 : -1) + count) % count,
              );
            }
            return;
          }
          if (id === "radio") {
            powerTV(false);
            radio.next();
          } else if (id === "tv") openTV();
          else if (id.startsWith("family")) {
            const i = Number(id.slice(-1));
            if (designing) {
              pickMember(i);
              zoomMember(true);
            } else customize(i);
          } else if (id === "window") notify("حيّ الله الجيران");
          else if (id === "fire") notify("يا زين شبّة الضو");
          else if (id === "coffee") notify(C.ui.greetings[2]);
        }}
        revealId={reveal ? chosen.id : undefined}
        capture={
          page === picturePage && photo === undefined ? setPhoto : undefined
        }
        paused={!!page && !focus && !designing && motion !== "placed"}
        gifts={
          page === C.ui.create
            ? []
            : list.map((g) => (opened.includes(g.id) ? { ...g, opened: 1 } : g))
        }
        look={
          designing
            ? look
            : (custom ?? {
                avatar: r.avatar,
                outfit: r.outfit,
                hair: r.hair,
                family: r.family,
                region: r.region,
              })
        }
        open={r.open}
        select={select}
        motion={motion || (preview && tab !== 0 && tab !== 2 ? "wrapped" : "")}
        focus={focus}
      />
      {page && (
        <div
          className={
            "work " + (focus ? "showcase " : "") + (designing ? "creating" : "")
          }
        >
          <section
            className={
              "panel" +
              (page === C.ui.inbox || page === C.ui.help ? " long-sheet" : "")
            }
            key={page}
            role="dialog"
            aria-labelledby="sheet-title"
          >
            <div className="paneltitle">
              <button
                className="round"
                aria-label={C.ui.close}
                disabled={busy}
                onClick={dismiss}
              >
                <X />
              </button>
              <h2 id="sheet-title" tabIndex={-1}>
                {reveal
                  ? C.ui.from + " " + chosen.sender
                  : page === C.ui.sent
                    ? copy.success
                    : page}
              </h2>
              {reveal ? (
                <span className="gift-progress">
                  {list.indexOf(chosen) + 1} {C.ui.part} {actual}
                </span>
              ) : page === picturePage ? (
                <button
                  className="round"
                  aria-label={C.ui.back}
                  onClick={() => go(C.ui.sharing)}
                >
                  <ChevronRight />
                </button>
              ) : page === C.ui.message ? (
                <button
                  className="round"
                  aria-label={C.ui.back}
                  onClick={() => go(C.ui.wrap)}
                >
                  <ChevronRight />
                </button>
              ) : (
                <img width={28} src={C.logo} alt="" />
              )}
            </div>
            {preview && (
              <>
                <div className="tabs" role="group" aria-label="تخصيص الهدية">
                  {tabs.map((v, i) => (
                    <Button
                      key={i}
                      click={() => change(i)}
                      pressed={tab === i}
                      cls={tab === i ? "on" : ""}
                    >
                      {v}
                    </Button>
                  ))}
                </div>
                <div className="options" key={tab}>
                  {tab === 0 && (
                    <>
                      <div
                        className="catalog-filter"
                        role="group"
                        aria-label="نوع المنتج"
                      >
                        {["الكل", "عطور", "مسك وعود", "مجموعات", "إضافات"].map(
                          (name, i) => (
                            <button
                              key={name}
                              aria-pressed={category === i}
                              onClick={() => setCategory(i)}
                            >
                              {name}
                            </button>
                          ),
                        )}
                      </div>
                      <div className="shelf" key={category}>
                        {C.perfumes.map((p, i) =>
                          category &&
                          category !==
                            (i < 9 || i === 10 || i === 16
                              ? 1
                              : i === 9 || i === 11 || i >= 21
                                ? 3
                                : i === 12 || i === 13
                                  ? 4
                                  : 2) ? null : (
                            <button
                              key={i}
                              aria-pressed={gift.perfume === i}
                              className={gift.perfume === i ? "active" : ""}
                              onClick={(e) => {
                                pack({ ...gift, perfume: i, bottle: p.color });
                                e.currentTarget.scrollIntoView({
                                  inline: "center",
                                  block: "nearest",
                                  behavior: matchMedia(
                                    "(prefers-reduced-motion: reduce)",
                                  ).matches
                                    ? "instant"
                                    : "smooth",
                                });
                              }}
                            >
                              <img src={p.image} alt="" />
                              {p.name.replace(/^عطر /, "")}
                            </button>
                          ),
                        )}
                      </div>
                      <Perfume i={gift.perfume} picker />
                    </>
                  )}
                  {tab === 1 && (
                    <Choices
                      items={C.cities}
                      colors={C.boxes}
                      set={(city) => pack({ ...gift, city })}
                      value={gift.city}
                    />
                  )}
                  {tab === 2 && (
                    <>
                      <small>{C.ui.virtualColor}</small>
                      <Choices
                        items={[
                          C.ui.original,
                          C.ui.ruby,
                          C.ui.night,
                          C.ui.emerald,
                          C.ui.pink,
                        ]}
                        colors={C.bottles}
                        value={gift.bottle}
                        set={(bottle) => pack({ ...gift, bottle })}
                      />
                    </>
                  )}
                  {tab === 3 && (
                    <Choices
                      items={C.ribbons}
                      colors={C.silk}
                      value={gift.ribbon}
                      set={(ribbon) => pack({ ...gift, ribbon })}
                    />
                  )}
                  {tab === 4 && (
                    <Choices
                      items={C.extras}
                      value={gift.extra}
                      set={(extra) => pack({ ...gift, extra })}
                    />
                  )}
                  {tab === 5 && (
                    <Choices
                      items={C.cards}
                      value={gift.card}
                      set={(card) => pack({ ...gift, card })}
                    />
                  )}
                </div>
                <Button cls="gold" click={() => go(C.ui.message)}>
                  <Send />
                  {" " + C.ui.compose + " "}
                  <ChevronLeft />
                </Button>
              </>
            )}
            {page === C.ui.message && !preview && motion !== "placed" && (
              <>
                <p>{C.ui.messageHint}</p>
                <div className="messages">
                  {season.messages.map((s) => (
                    <Button
                      pressed={s === message}
                      cls={s === message ? "active" : ""}
                      click={() => write(s)}
                      key={s}
                    >
                      {s}
                    </Button>
                  ))}
                </div>
                <textarea
                  aria-label="رسالتك"
                  maxLength={280}
                  placeholder={C.ui.placeholder}
                  value={message}
                  onChange={(e) => write(e.target.value)}
                />
                <small dir="ltr">{message.length} / 280</small>
                {r.demo && <small>{C.ui.demoHint}</small>}
                {r.official && (
                  <small>{C.ui.officialNote.replace("{brand}", C.brand)}</small>
                )}
                <label>
                  {C.ui.name}
                  <input
                    autoComplete="given-name"
                    placeholder={C.ui.nameHint}
                    value={sender}
                    maxLength={24}
                    onChange={(e) => sign(e.target.value)}
                  />
                </label>
                <p className="note">
                  <LockKeyhole size={17} />
                  {r.open ? C.ui.alreadyOpen : copy.hidden}
                </p>
                <small>{copy.notice}</small>
                {challengeEl}
                <Button
                  cls="gold"
                  disabled={
                    !verified ||
                    !!r.account?.sent ||
                    (!!r.account && r.owner) ||
                    !message.trim() ||
                    !sender.trim() ||
                    busy
                  }
                  click={send}
                >
                  <Present />
                  {r.account?.sent
                    ? "سبق وأهديت هذا المجلس"
                    : r.account && r.owner
                      ? "هذا مجلسك"
                      : " " + C.ui.send}
                </Button>
              </>
            )}
            {page === C.ui.sent && (
              <>
                <div className="seal">
                  <Check />
                </div>
                <p>
                  {C.ui.thanks + " "}
                  {sender}!
                </p>
                {mine && mine !== r.id ? (
                  <a className="gold" href={"/m/" + mine + "?share=1"}>
                    <Share2 /> شارك مجلسي
                  </a>
                ) : (
                  <Button cls="gold" click={create}>
                    <HousePlus />
                    {copy.again}
                  </Button>
                )}
                {r.demo &&
                  (r.local || r.trialAvailable) &&
                  !isTrial &&
                  !r.open && (
                    <a className="line" href="/demo" onClick={tryOpening}>
                      <MailOpen /> {C.ui.tryMine}
                    </a>
                  )}
                <a
                  className="text"
                  href={"/go/" + gift.perfume + "/sent"}
                  target="_blank"
                  rel="noreferrer"
                >
                  {copy.learn}
                  <ArrowUpLeft />
                </a>
              </>
            )}
            {editing && (
              <>
                <Editor
                  overview={() => zoomMember(false)}
                  selected={member}
                  pick={(i) => {
                    zoomMember(true);
                    pickMember(i);
                  }}
                  look={look}
                  set={style}
                />
                <Button
                  cls="gold"
                  disabled={busy}
                  click={() =>
                    run(async () => {
                      if (r.owner) {
                        await api(
                          "profile/" + r.id,
                          { family: look.family, region: look.region },
                          secret,
                        );
                        await refresh();
                      }
                      setCustom(look);
                      go();
                    })
                  }
                >
                  {r.owner ? "احفظ المجلس" : "طبّق عندي"}
                </Button>
              </>
            )}
            {page === C.ui.create && (
              <>
                <label>
                  {C.ui.name}
                  <input
                    value={name}
                    autoComplete="given-name"
                    enterKeyHint="done"
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.nativeEvent.isComposing &&
                        name.trim() &&
                        verified &&
                        !busy
                      )
                        make();
                    }}
                    onFocus={() => zoomMember(false)}
                    placeholder={C.ui.nameHint}
                    maxLength={24}
                    onChange={(e) => nameRoom(e.target.value)}
                  />
                </label>
                <small className="quick-hint">
                  يكفي تكتب اسمك. نحتفظ بمجلسك على هالمتصفح، وتقدر تعدّل التفاصيل
                  بعدين.
                </small>
                <details
                  className="customize"
                  onToggle={(e) => {
                    if (!e.currentTarget.open) zoomMember(false);
                  }}
                >
                  <summary>
                    <UsersRound size={21} /> خصّص المجلس والعائلة{" "}
                    <small>اختياري</small>
                  </summary>
                  <Editor
                    overview={() => zoomMember(false)}
                    selected={member}
                    pick={(i) => {
                      zoomMember(true);
                      pickMember(i);
                    }}
                    look={look}
                    set={style}
                  />
                  <details>
                    <summary>{C.ui.avatar}</summary>
                    <Choices
                      items={C.avatars}
                      value={look.avatar}
                      set={(avatar) => style({ ...look, avatar, hair: 0 })}
                    />
                    {look.avatar !== 4 && (
                      <>
                        <small>{C.ui.outfit}</small>
                        <Choices
                          items={[C.ui.ivory, C.ui.navy, C.ui.camel, C.ui.wine]}
                          colors={C.outfits}
                          value={look.outfit}
                          set={(outfit) => style({ ...look, outfit })}
                        />
                      </>
                    )}
                    {look.avatar === 0 && (
                      <Choices
                        items={C.hair}
                        value={look.hair}
                        set={(hair) => style({ ...look, hair })}
                      />
                    )}
                  </details>
                </details>
                {challengeEl}
                <Button
                  cls="gold"
                  disabled={!name.trim() || !verified || busy}
                  click={make}
                >
                  <LinkIcon />
                  {" " + C.ui.getLink}
                </Button>
              </>
            )}
            {page === picturePage && (
              <ShareImage photo={photo} room={r} copy={() => copyText(link)} />
            )}
            {page === C.ui.sharing && (
              <>
                <h3>
                  {C.ui.room + " "}
                  {r.name}
                </h3>
                {mine && mine !== r.id && !r.owner && (
                  <a className="own-invite" href={"/m/" + mine + "?share=1"}>
                    <HousePlus size={18} /> شارك مجلسي أنا{" "}
                    <ChevronLeft size={17} />
                  </a>
                )}
                <button className="make-invite" onClick={() => go(picturePage)}>
                  <ImagePlus size={26} />
                  <span>
                    شارك صورة {r.owner ? "مجلسك" : "المجلس"}
                    <small>ستوري سناب وإنستغرام أو صورة واتساب</small>
                  </span>
                  <ChevronLeft size={19} />
                </button>
                <div className="share-address">
                  <label htmlFor="invite-link">رابط الدعوة للكل</label>
                  <div>
                    <textarea
                      id="invite-link"
                      rows={2}
                      aria-label={C.ui.publicLink}
                      readOnly
                      dir="ltr"
                      onFocus={(e) => e.target.select()}
                      value={link}
                    />
                    <button
                      aria-label={C.ui.copyPublic}
                      onClick={() => copyText(link)}
                    >
                      <Copy size={18} />
                      نسخ
                    </button>
                  </div>
                </div>
                <a
                  className="gold"
                  href={wa(inviteText(r) + "\n\n" + link)}
                  rel="noreferrer"
                >
                  <SiWhatsapp />
                  {" " + C.ui.whatsapp}
                </a>
                <div className="share-options">
                  {typeof navigator.share === "function" && (
                    <Button
                      cls="line"
                      click={async () => {
                        try {
                          await navigator.share({
                            text: inviteText(r),
                            url: link,
                          });
                        } catch (err) {
                          if ((err as Error).name !== "AbortError")
                            await copyText(link);
                        }
                      }}
                    >
                      <Share2 /> مشاركة من الجهاز
                    </Button>
                  )}
                  {!r.open && (
                    <>
                      <Button cls="line" click={() => calendar(r)}>
                        <Bell />
                        {" " + C.ui.remind}
                      </Button>
                      <small>
                        {date(r.at)}
                        {" " + C.ui.timeHint}
                      </small>
                    </>
                  )}
                </div>
                {r.owner && r.recoveryVerified && secret && !r.official && (
                  <details className="owner-key">
                    <summary>
                      <KeyRound size={17} />
                      {" " + C.ui.privateLink} <small>لك فقط</small>
                    </summary>
                    <small>{C.ui.privateHint}</small>
                    <div className="actions">
                      <Button
                        click={() =>
                          copyText(
                            privateUrl,
                            "نسخت رابطك الخاص، احتفظ فيه لنفسك",
                          )
                        }
                      >
                        <Copy size={16} />
                        {" " + C.ui.copyOwner}
                      </Button>
                      <a
                        href={wa(C.ui.ownerWarning + " " + privateUrl)}
                        rel="noreferrer"
                      >
                        {C.ui.saveWa}
                      </a>
                    </div>
                  </details>
                )}
              </>
            )}
            {page === C.ui.manageRoom && (
              <>
                <Button cls="line" click={() => go(C.ui.sharing)}>
                  {C.ui.shareTools}
                </Button>
                <Button cls="line" click={() => go(C.ui.inbox)}>
                  {C.ui.manageGifts}
                </Button>
                {!r.official && (
                  <Button cls="danger" click={() => go(C.ui.deleteRoom)}>
                    {C.ui.deleteAll}
                  </Button>
                )}
              </>
            )}
            {page === C.ui.inbox && (
              <>
                {actual > 0 && (
                  <p>
                    {available
                      ? C.ui.selectGift
                      : r.open
                        ? C.ui.ownerOnly
                        : C.ui.locked}
                  </p>
                )}
                {!actual && <p>{C.ui.empty}</p>}
                {actual > 0 && (
                  <GiftList
                    list={list}
                    selected={selected}
                    available={available}
                    done={done}
                    select={select}
                    actions={actions}
                  />
                )}
                {all && (
                  <Button cls="gold" click={() => go(C.ui.summary)}>
                    {C.ui.summary}
                  </Button>
                )}
                <Button
                  cls={actual ? "line" : "gold"}
                  disabled={!!r.account?.sent}
                  click={give}
                >
                  {r.owner && r.account ? (
                    <>
                      <Share2 />
                      {C.ui.shareRoom}
                    </>
                  ) : r.account?.sent ? (
                    "هديتك وصلت"
                  ) : (
                    <>
                      <Present />
                      {copy.give}
                    </>
                  )}
                </Button>
              </>
            )}
            {[C.ui.deleteRoom, C.ui.deleteGift, C.ui.report].includes(page) && (
              <>
                <p>
                  {page !== C.ui.deleteRoom && chosen && (
                    <>
                      <b>
                        هدية من <bdi>{chosen.sender}</bdi>
                      </b>
                      <br />
                    </>
                  )}
                  {page === C.ui.report
                    ? C.ui.confirmReport
                    : C.ui.confirmDelete}
                </p>
                <Button
                  cls="danger"
                  disabled={busy}
                  click={() =>
                    run(async () => {
                      const action =
                        page === C.ui.deleteRoom
                          ? "delete"
                          : page === C.ui.report
                            ? "report"
                            : "remove";
                      await api(
                        action + "/" + r.id,
                        { gift: chosen?.id },
                        secret,
                      );
                      if (action === "delete") {
                        storage.put(r.id, "");
                        if (mine === r.id) storage.put("mine-v2", "");
                        location.replace("/");
                        return;
                      }
                      await refresh();
                      go();
                      notify(
                        action === "report" ? C.ui.reported : C.ui.removed,
                      );
                    })
                  }
                >
                  {C.ui.confirm + " "}
                  {page}
                </Button>
                <Button
                  cls="line"
                  click={() =>
                    go(page === C.ui.deleteRoom ? C.ui.manageRoom : C.ui.inbox)
                  }
                >
                  {C.ui.cancel}
                </Button>
              </>
            )}
            {page === C.ui.received && !reveal && (
              <p>{available ? C.ui.notFound : C.ui.locked}</p>
            )}
            {reveal && (
              <article key={chosen.id} className="revealed" aria-live="polite">
                <Perfume i={chosen.perfume!} />
                <blockquote>{chosen.message}</blockquote>
                {r.discount && (
                  <Button
                    cls="line"
                    click={() => copyText(r.discount, "تم نسخ كود الخصم")}
                  >
                    {C.ui.coupon + " "}
                    {r.discount} <Copy />
                  </Button>
                )}
                <a
                  className="gold"
                  href={"/go/" + chosen.perfume + "/open"}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Store />
                  {copy.buy}
                </a>
                <div className="actions">
                  <a
                    href={
                      chosen.reply
                        ? url(chosen.reply)
                        : wa(C.ui.returnInvite + " " + new URL("/", link))
                    }
                  >
                    {copy.return}
                  </a>
                  <Button
                    cls="next"
                    disabled={busy || lifting}
                    click={openFailed ? () => select(chosen.id) : next}
                  >
                    {openFailed
                      ? C.ui.retryOpen
                      : all
                        ? C.ui.seeSummary
                        : C.ui.nextGift}{" "}
                    <ChevronLeft />
                  </Button>
                </div>
                {actions(chosen)}
              </article>
            )}
            {page === C.ui.summary && available && (
              <>
                {results(list).map((s) => (
                  <h3 key={s}>{s}</h3>
                ))}
                <Button cls="gold" click={() => run(() => saveSummary(r))}>
                  <ImageDown />
                  {" " + C.ui.saveSummary}
                </Button>
                <Button cls="line" click={() => go(C.ui.inbox)}>
                  {C.ui.seeAll}
                </Button>
              </>
            )}
            {page === C.ui.levels && (
              <>
                <div className="reward-list">
                  <p>
                    {n} {n >= 3 && n <= 10 ? C.ui.gifts : C.ui.gift} في المجلس
                  </p>
                  {stages.map(([x, s]) => {
                    const unlocked = n >= x;
                    const platinum = x === platinumAt;
                    const reward =
                      x === couponAt && coupon
                        ? couponPage
                        : platinum && eligible
                          ? prizePage
                          : "";
                    return (
                      <div
                        key={x}
                        className={
                          "line level" +
                          (platinum ? " platinum" : "") +
                          (unlocked ? " unlocked" : "")
                        }
                      >
                        {platinum ? (
                          <Trophy className="platinum-cup" />
                        ) : x === couponAt ? (
                          <TicketPercent />
                        ) : (
                          <Present />
                        )}
                        <span>
                          <b>{platinum && unlocked ? C.ui.platinum : s}</b>
                          <span className="gift-threshold">
                            {C.ui.at} {x} {x > 10 ? C.ui.gift : C.ui.gifts}
                          </span>
                          {platinum && unlocked && (
                            <small>
                              {C.ui.platinumReward.replace("{brand}", C.brand)}
                            </small>
                          )}
                        </span>
                        {reward ? (
                          <button onClick={() => go(reward)}>
                            {platinum
                              ? r.account?.claim?.redeemed
                                ? "تم الاستلام"
                                : "جائزتي"
                              : "كوبوني"}{" "}
                            <ChevronLeft size={16} />
                          </button>
                        ) : unlocked ? (
                          <Check aria-label="مكتملة" />
                        ) : (
                          <LockKeyhole aria-label="مقفلة" />
                        )}
                      </div>
                    );
                  })}
                  {r.account && !r.owner && !r.official && (
                    <small>الكوبون وجائزة الثلاثين لصاحب المجلس.</small>
                  )}
                </div>
                <Button cls="gold" click={() => go(C.ui.sharing)}>
                  {C.ui.sharing}
                </Button>
              </>
            )}
            {page === C.ui.help && (
              <>
                <h3>{season.headline}</h3>
                <p>{C.ui.howCreate}</p>
                <p>
                  من «صورة دعوة» اختر سناب أو إنستغرام أو واتساب. إذا ما ظهر
                  التطبيق، احفظ الصورة وشاركها من ألبومك.
                </p>
                <p>
                  إذا وصلتك ١٠ هدايا في مجلسك، افتح كوبون المتجر. عند ٣٠ هدية
                  تقدر تتواصل مع جزل لاستلام جائزتك بعد المراجعة.
                </p>
                <p>{C.ui.howSend}</p>
                <p>{C.ui.howOpen}</p>
                <p>{C.ui.howPlay}</p>
                <p>{C.ui.howAudio}</p>
                <p>
                  {season.opening} · {date(r.at)}
                  {" " + C.ui.sighting}
                </p>
                <p className="note">{copy.notice}</p>
                {r.demo && <small>{C.ui.demoHelp}</small>}
                <Button cls="gold" click={create}>
                  {copy.create}
                </Button>
              </>
            )}
            {page === createdPage && (
              <section className="ticket promise">
                <span className="medal">
                  <TicketPercent size={36} />
                </span>
                <h3>اجمع ١٠ هدايا ولك كوبون</h3>
                <p>
                  شارك مجلسك مع أحبابك، وإذا وصلتك ١٠ هدايا يفتح لك كوبون من
                  متجر جزل.
                </p>
                <div className="slots" role="img" aria-label="٠ من ١٠ هدايا">
                  {Array.from({ length: couponAt }, (_, i) => (
                    <span
                      key={i}
                      style={{ animationDelay: 180 + i * 45 + "ms" }}
                    >
                      <Present size={21} />
                    </span>
                  ))}
                </div>
                <Button cls="gold" click={() => go(C.ui.sharing)}>
                  <Share2 /> شارك مجلسي
                </Button>
                <small>كل شخص يقدر يهديك مرة وحدة</small>
              </section>
            )}
            {page === couponPage && coupon && (
              <section className="ticket">
                <span className="medal">
                  <TicketPercent size={36} />
                </span>
                <h3>مبروك، جمعت ١٠ هدايا!</h3>
                <p>لك كوبون خاص تستخدمه عند الدفع في متجر جزل</p>
                {unwrapped || storage.get("unwrapped" + r.id) ? (
                  <>
                    <button
                      className="tear"
                      onClick={() => copyText(coupon, "تم نسخ كود الخصم")}
                    >
                      <strong dir="ltr">{coupon}</strong>
                      <Copy size={18} /> نسخ
                    </button>
                    <a
                      className="gold"
                      href={C.store}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Store /> تسوّق من جزل <ArrowUpLeft size={18} />
                    </a>
                  </>
                ) : (
                  <Button
                    cls="gold"
                    click={() => {
                      unwrap(true);
                      storage.put("unwrapped" + r.id, "1");
                      sparkle(Date.now());
                      sound("open");
                    }}
                  >
                    <Sparkles /> افتح الكوبون الآن
                  </Button>
                )}
                <small>تلقاه دايم في «كوبوني» في مجلسك</small>
              </section>
            )}
            {page === prizePage && eligible && (
              <Prize room={r} secret={secret} refresh={refresh} />
            )}{" "}
            {page === C.ui.privacy && (
              <>
                <p>{C.ui.privacyContent}</p>
                <p>
                  نحفظ ملف ارتباط لمدة ١٨٠ يوم على هذا المتصفح عشان نتعرّف على
                  مجلسك ونحدّ من تكرار الهدايا. احتفظ برابط الإدارة الخاص لو غيّرت
                  جهازك أو مسحت بيانات المتصفح. نحتاج اسمك ورقمك عند استلام
                  جائزة الثلاثين فقط. مدينتك وموافقتك على العروض اختيارية
                  وبيانات التواصل ما تظهر للزوّار. لإلغاء الموافقة أو طلب حذف
                  البيانات تواصل مع {C.contact.email}.
                </p>
                <p>{C.ui.privacyKey}</p>
                <p>{C.ui.privacyTracker}</p>
                <p>{C.ui.tvPrivacy}</p>
                <small>{copy.notice}</small>
              </>
            )}
            {page === C.ui.about && (
              <>
                <h3>{C.title}</h3>
                <img className="logo" src={C.logo} alt={C.brand} />
                <p>{C.about}</p>
                <Social />
                <Gallery />
                <a href={"mailto:" + C.contact.email}>{C.contact.email}</a>
                <a dir="ltr" href={"tel:" + C.contact.phone}>
                  {C.contact.phone}
                </a>
                <Button cls="line" click={() => go(C.ui.help)}>
                  {C.ui.howItWorks}
                </Button>
                <Button cls="line" click={() => go(C.ui.store)}>
                  {C.ui.discover}
                </Button>
              </>
            )}
            {page === C.ui.store && (
              <>
                <Gallery />
                {C.perfumes.map((p, i) => (
                  <div key={i}>
                    <Perfume i={i} store />
                    {(p.url || C.store) && (
                      <a href={"/go/" + i + "/catalog"}>{copy.buy}</a>
                    )}
                  </div>
                ))}
                {!C.store && <small>{C.ui.storeEmpty}</small>}
              </>
            )}
          </section>
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </main>
  );
}
const root = createRoot(document.getElementById("root")!);
if (loc === "/admin" || loc === "/api/google") {
  document.title = "إدارة مجلس جزل";
  import("./Admin").then(({ default: Admin }) => root.render(<Admin />));
} else root.render(<App />);
import "./tour.css";
import "./heritage.css";

import "./village.css";
import "./motion.css";

import "./launch.css";
