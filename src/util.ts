import { config as C, type Gift, type Room } from "../config";
import { label } from "./art";
export async function api(path: string, body?: object, key = "") {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch("/api/" + path, {
      signal: controller.signal,
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(key ? { Authorization: "Bearer " + key } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const value = await res.json();
    if (!res.ok) throw Error(value.error || C.ui.offline);
    return value;
  } finally {
    clearTimeout(timeout);
  }
}
export const storage = {
  get: (k: string) => {
    try {
      return localStorage.getItem("majlis:" + k) || "";
    } catch {
      return "";
    }
  },
  put: (k: string, v: string) => {
    try {
      localStorage.setItem("majlis:" + k, v);
    } catch {}
  },
};
export const url = (id: string) =>
  new URL("/m/" + id, C.domain || location.origin).href;
export const wa = (text: string) =>
  (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))
    ? "https://api.whatsapp.com/send?text="
    : "https://web.whatsapp.com/send?text=") + encodeURIComponent(text);
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function calendar(r: Room) {
  const date = (ms: number) =>
    new Date(ms).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const text = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Majlis//AR",
    "BEGIN:VEVENT",
    "UID:" + r.id + "@majlis",
    "DTSTAMP:" + date(r.now),
    "DTSTART:" + date(r.at),
    "DTEND:" + date(r.at + 1800000),
    C.ui.calendarTitle + " " + r.name.replace(/[,;\\]/g, ""),
    "URL:" + url(r.id),
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    C.ui.calendarAlert,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  download(
    new Blob([text], { type: "text/calendar;charset=utf-8" }),
    "majlis.ics",
  );
}
export function results(gifts: Gift[]) {
  const rank = (list: string[]) => {
    const counts = new Map<string, number>();
    for (const x of list) counts.set(x, (counts.get(x) || 0) + 1);
    return [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
  };
  const p = gifts.map((g) => C.perfumes[g.perfume!]).filter(Boolean);
  return [
    C.ui.receivedCount + " " + p.length + (" " + C.ui.unit),
    C.ui.most + " " + rank(p.map((x) => x.name))[0],
    C.ui.taste +
      " " +
      rank(p.flatMap((x) => (x.notes.length ? x.notes : [x.name])))
        .slice(0, 2)
        .join(" " + C.ui.and),
  ];
}
async function image(src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  return img;
}
export async function story(room: Room, summary: boolean) {
  const [background, logo] = await Promise.all([
    image("/story-3d.webp"),
    image(C.logo),
    document.fonts.ready,
  ]);
  const a = document.createElement("canvas");
  a.width = 1080;
  a.height = 1920;
  const c = a.getContext("2d")!;
  c.drawImage(background, 0, 0, 1080, 1440);
  c.direction = "rtl";
  c.fillStyle = C.colors.paper;
  c.fillRect(0, 1230, 1080, 690);
  c.fillStyle = C.colors.teal;
  c.fillRect(0, 1230, 1080, 12);
  c.fillStyle = C.colors.paper;
  c.beginPath();
  c.roundRect(48, 54, 984, 275, 46);
  c.fill();
  c.drawImage(logo, 90, 115, 130, 145);
  label(c, C.ui.room + " " + room.name, 610, 170, 100, 740, C.colors.ink);
  label(
    c,
    C.brand + " · " + C.seasons[room.season].headline,
    610,
    264,
    54,
    760,
    C.colors.teal,
  );

  const text = summary
    ? results(room.gifts)
    : [
        C.copy.invite.split(C.ui.questionMark)[0] + C.ui.questionMark,
        C.copy.give + (" " + C.ui.inRoom),
        C.seasons[room.season].opening,
      ];
  text.forEach((s, i) =>
    label(
      c,
      s,
      540,
      1390 + i * 124,
      i ? 64 : 80,
      930,
      i ? C.colors.ink : C.colors.teal,
    ),
  );
  c.direction = "ltr";
  c.fillStyle = C.colors.clay;
  c.font = "32px sans-serif";
  c.fillText(url(room.id).replace(/^https?:\/\//, ""), 540, 1765, 890);
  const blob = await new Promise<Blob | null>((resolve) => a.toBlob(resolve));
  if (blob) download(blob, "majlis-story.png");
}
