import { useEffect, useState } from "react";
import {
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
}: {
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
  function field(title: string, key: keyof Member, items: string[]) {
    return (
      <label>
        {title}
        <select
          value={m[key]}
          onChange={(e) => update({ [key]: Number(e.target.value) })}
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
      <div className="region-row">
        {C.regions.map((s, j) => (
          <button
            key={s}
            aria-pressed={(look.region ?? 0) === j}
            onClick={() => set({ ...look, region: j })}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="region-row members">
        {list.map((v, j) => (
          <button key={j} onClick={() => pick(j)} aria-pressed={j === i}>
            {C.avatars[v.kind]} {j + 1}
          </button>
        ))}
        {list.length < 6 && (
          <button
            aria-label="أضف فرد"
            onClick={() => {
              set({ ...look, family: [...list, { ...familyDefaults[1] }] });
              pick(list.length);
            }}
          >
            <Plus size={17} />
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
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <div className="family-fields" key={i}>
        {field("الشخصية", "kind", C.avatars.slice(0, 4))}
        {field("اللبس", "dress", [
          "زي المنطقة",
          "أبيض",
          "كحلي",
          "زيتي",
          "عنابي",
          "ذهبي",
          "أزرق",
        ])}
        {field(
          m.kind === 0 ? "الغترة" : m.kind === 1 ? "الطرحة" : "الشعر",
          "hair",
          [
            ["شماغ", "غترة بيضاء", "شماغ بني"],
            ["سوداء", "بيج", "عنابية"],
            ["أسود", "بني", "طاقية"],
            ["ضفيرتين", "بني", "ربطة"],
          ][m.kind],
        )}
        {field("الإضافة", "extra", ["بدون", "نظارة", "عطر جزل", "إكليل ورد"])}
      </div>
      <div className="tones">
        البشرة{" "}
        {C.skins.map((s, j) => (
          <button
            aria-label={"لون البشرة " + (j + 1)}
            key={s}
            style={{ background: s }}
            aria-pressed={m.skin === j}
            onClick={() => update({ skin: j })}
          />
        ))}
      </div>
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
