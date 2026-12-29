import { useEffect, useState } from "react";
import {
  UserRound,
  Shirt,
  Scissors,
  Crown,
  Glasses,
  MapPin,
  Sunrise,
  Sun,
  Sunset,
  MoonStar,
  ChevronDown,
  Plus,
  Trash2,
  Play,
} from "lucide-react";
import { SiInstagram, SiTiktok, SiX, SiSnapchat } from "react-icons/si";
import { config as C, familyDefaults, type Look, type Member } from "../config";
import { outfit } from "./wardrobe";
const clock = () => {
  const h = new Date().getHours();
  return h < 5 || h >= 20 ? 3 : h < 12 ? 0 : h < 16 ? 1 : 2;
};
export function usePeriod() {
  const [auto, set] = useState(clock),
    [choice, choose] = useState(() => {
      try {
        return Number(localStorage.getItem("majlis-time") ?? -1);
      } catch {
        return -1;
      }
    });
  useEffect(() => {
    const i = setInterval(() => set(clock()), 30000);
    return () => clearInterval(i);
  }, []);
  const period = C.times[choice] ? choice : auto,
    Icon = [Sunrise, Sun, Sunset, MoonStar][period];
  return {
    period,
    selector: (
      <label className="day-picker">
        <Icon size={17} />
        {C.times[period]}
        <ChevronDown size={14} />
        <select
          aria-label="وقت المجلس"
          value={choice}
          onChange={(e) => {
            choose(+e.target.value);
            try {
              localStorage.setItem("majlis-time", e.target.value);
            } catch {}
          }}
        >
          <option value={-1}>تلقائي حسب وقتك</option>
          {C.times.map((t, i) => (
            <option key={t} value={i}>
              {t}
            </option>
          ))}
        </select>
      </label>
    ),
  };
}
export function Editor({
  look,
  set,
  selected,
  pick,
  overview,
}: {
  overview: () => void;
  selected: number;
  pick: (v: number) => void;
  look: Look;
  set: (v: Look) => void;
}) {
  const list = look.family ?? familyDefaults,
    i = Math.min(selected, list.length - 1),
    m = list[i];
  const update = (patch: Partial<Member>) =>
    set({
      ...look,
      family: list.map((v, j) => (j === i ? { ...v, ...patch } : v)),
    });
  const [category, choose] = useState("الشخصية");
  const clothes = outfit(m, look.region ?? 0),
    man = m.kind === 0,
    male = man || m.kind === 2;
  const tabs = [
    "الشخصية",
    "اللبس",
    ...(m.kind === 1 ? [] : ["الشعر"]),
    "الغطاء",
    "الإضافات",
  ];
  const tab = tabs.includes(category) ? category : tabs[0];
  const visibleHair = man
    ? clothes.head > 2
    : m.kind === 2
      ? clothes.head !== 3
      : clothes.head !== 2;
  function palette(
    title: string,
    key: keyof Member,
    colors: string[],
    current = m[key] ?? 0,
  ) {
    return (
      <div className="tones" role="group" aria-label={title}>
        <span>{title}</span>
        {colors.map((color, j) => (
          <button
            key={j}
            aria-label={title + " " + (color ? j + 1 : "زي المنطقة")}
            aria-pressed={current === j}
            style={{ backgroundColor: color || undefined }}
            onClick={() => update({ [key]: j })}
          >
            {!color && "تلقائي"}
          </button>
        ))}
      </div>
    );
  }
  function field(
    title: string,
    key: keyof Member,
    items: string[],
    value = m[key] ?? 0,
  ) {
    return (
      <label>
        {title}
        <select
          value={value}
          onChange={(e) => {
            const v = Number(e.target.value);
            update(
              key === "kind"
                ? { kind: v, hair: 0, head: 0, cut: 0, wear: 0, cover: 0 }
                : key === "head"
                  ? { head: v, hair: 0 }
                  : { [key]: v },
            );
          }}
        >
          {items.map((s, j) => (
            <option key={s} value={j}>
              {s}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="family-editor">
      <label className="region-select">
        <MapPin size={18} /> طابع المجلس
        <select
          value={look.region ?? 0}
          onChange={(e) => {
            overview();
            set({ ...look, region: Number(e.target.value) });
          }}
        >
          {C.regions.map((s, j) => (
            <option value={j} key={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <div className="member-title">
        <b>اختر فرد للتعديل</b>
        <span>{list.length} من 6</span>
      </div>
      <div className="region-row members">
        {list.map((v, j) => (
          <button key={j} onClick={() => pick(j)} aria-pressed={j === i}>
            {v.name?.trim() || C.avatars[v.kind]} {j + 1}
          </button>
        ))}
      </div>
      <div className="member-actions">
        {list.length < 6 && (
          <button
            aria-label="أضف فرد"
            onClick={() => {
              set({ ...look, family: [...list, { ...familyDefaults[1] }] });
              pick(list.length);
            }}
          >
            <Plus size={17} /> أضف فرد
          </button>
        )}
        {list.length > 1 && (
          <button
            aria-label="احذف الفرد"
            onClick={() => {
              set({ ...look, family: list.filter((_, j) => j !== i) });
              pick(Math.max(0, i - 1));
            }}
          >
            <Trash2 size={16} /> حذف المحدد
          </button>
        )}
      </div>

      <div className="region-row wardrobe" aria-label="تعديل الفرد">
        {tabs.map((t) => {
          const Icon =
            {
              الشخصية: UserRound,
              اللبس: Shirt,
              الشعر: Scissors,
              الغطاء: Crown,
              الإضافات: Glasses,
            }[t] ?? UserRound;
          return (
            <button
              key={t}
              aria-pressed={t === tab}
              onClick={() => {
                pick(i);
                choose(t);
              }}
            >
              <Icon size={19} />
              {t}
            </button>
          );
        })}
      </div>
      {tab === "الشخصية" && (
        <>
          <div className="family-fields">
            {field("الشخصية", "kind", C.avatars.slice(0, 4))}
            {field("الحجم", "size", C.sizes)}
          </div>
          <label className="relative-name">
            اسم الفرد (اختياري، يظهر للزوّار)
            <input
              value={m.name ?? ""}
              maxLength={20}
              placeholder={C.avatars[m.kind]}
              onChange={(e) => update({ name: e.target.value.trimStart() })}
            />
          </label>
          {palette("البشرة", "skin", C.skins)}
          {palette("العيون", "eyes", C.irises)}
        </>
      )}
      {tab === "اللبس" && (
        <>
          <div className="family-fields">
            {field("طراز اللبس", "style", ["حسب المجلس", ...C.regions])}
            {male && field("فوق الثوب", "wear", C.wears)}
          </div>
          {palette("القماش", "dress", C.fabrics)}
          {palette("التطريز", "trim", C.trims)}
        </>
      )}
      {tab === "الشعر" && (
        <>
          <div className="family-fields">
            {visibleHair ? (
              field("التسريحة", "cut", C.cuts[m.kind], clothes.cut)
            ) : (
              <button
                className="line"
                onClick={() => update({ head: man ? 6 : 1, hair: 0 })}
              >
                إظهار الشعر
              </button>
            )}
            {man && field("اللحية", "beard", C.beards)}
          </div>
          {(visibleHair || (man && clothes.beard !== 5)) &&
            palette(
              "لون الشعر",
              "tone",
              C.tones,
              m.tone ?? (man ? 5 : m.hair === 1 ? 2 : 0),
            )}
        </>
      )}
      {tab === "الغطاء" && (
        <>
          <div className="family-fields">
            {field(
              "غطاء الرأس",
              "head",
              C.heads[m.kind],
              m.head === undefined && m.hair ? clothes.head : (m.head ?? 0),
            )}
          </div>
          {!(
            (man && clothes.head === 6) ||
            (m.kind >= 2 && clothes.head === 1) ||
            (m.kind === 3 && clothes.head === 5)
          ) && palette("لون الغطاء", "cover", C.covers)}
        </>
      )}
      {tab === "الإضافات" && (
        <div className="family-fields">
          {field("النظارة", "face", C.faces, clothes.face)}
          {field("في اليد", "hold", C.holds, clothes.hold)}
          {field(
            "الحلي",
            "jewel",
            C.jewels,
            m.jewel ?? (m.extra === 3 ? 4 : 0),
          )}
        </div>
      )}
    </div>
  );
}
export function Social() {
  return (
    <div className="socials">
      {(
        [
          ["instagram", C.ui.instagram, SiInstagram],
          ["snap", C.ui.snapchat, SiSnapchat],
          ["tiktok", C.ui.tiktok, SiTiktok],
          ["x", C.ui.twitter, SiX],
        ] as const
      ).map(([key, label, Icon]) => (
        <a key={key} href={C.contact[key]} aria-label={label} title={label}>
          <Icon size={21} />
        </a>
      ))}
    </div>
  );
}
export function Gallery() {
  const [film, set] = useState(0);
  return (
    <section className="films">
      <h3>من عالم {C.brand}</h3>
      {film > 0 && (
        <video
          key={film}
          src={"/jazl/film" + film + ".mp4"}
          controls
          playsInline
          autoPlay
        />
      )}
      <div>
        {C.films.map((t, i) => (
          <button
            key={t}
            onClick={() => set(film === i + 1 ? 0 : i + 1)}
            aria-pressed={film === i + 1}
          >
            <img src={"/jazl/cover" + (i + 1) + ".jpg"} alt="" />
            <Play size={17} fill="currentColor" />
            {t}
          </button>
        ))}
      </div>
      <details>
        <summary>صور المجموعة</summary>
        {[3, 10, 11, 12, 13, 14, 15, 16].map((i) => (
          <img key={i} src={"/jazl/" + i + ".jpg"} alt={C.brand} />
        ))}
      </details>
    </section>
  );
}
