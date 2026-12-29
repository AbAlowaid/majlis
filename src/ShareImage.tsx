import { useEffect, useState } from "react";
import { Copy, Download, Share2 } from "lucide-react";
import { SiSnapchat, SiInstagram, SiWhatsapp } from "react-icons/si";
import { config as C, type Room } from "../config";
import { label } from "./art";
import { download, image, url } from "./util";

export const picturePage = "صورة الدعوة";
const destinations = [
  { name: "سناب", Icon: SiSnapchat },
  { name: "إنستغرام", Icon: SiInstagram },
  { name: "واتساب", Icon: SiWhatsapp },
];

async function invitation(
  photo: HTMLCanvasElement | null,
  name: string,
  link: string,
  story: boolean,
) {
  const [{ default: qr }, background, logo, trim] = await Promise.all([
    import("qrcode-generator"),
    photo ?? image("/story-3d.webp"),
    image(C.logo),
    image("/weave.svg"),
    document.fonts.ready,
  ]);
  const sheet = document.createElement("canvas");
  sheet.width = 1080;
  sheet.height = story ? 1920 : 1350;
  const c = sheet.getContext("2d")!;
  const paper = "#fff8e9",
    ink = "#382318",
    teal = "#0f6158";
  c.fillStyle = paper;
  c.fillRect(0, 0, 1080, sheet.height);
  c.direction = "rtl";
  const band = (y: number) => {
    for (let i = 0; i < 6; i++) c.drawImage(trim, i * 180, y, 180, 30);
  };
  const top = story ? 276 : 0;
  if (story) {
    band(0);
    c.drawImage(logo, 75, 98, 124, 139);
    label(c, C.ui.room + " " + name, 615, 184, 102, 758, ink);
  }
  const side = Math.min(background.width, background.height);
  c.drawImage(
    background,
    (background.width - side) / 2,
    (background.height - side) / 2,
    side,
    side,
    0,
    top,
    1080,
    1080,
  );
  const bottom = story ? 1325 : 1018;
  band(bottom);
  const middle = bottom + (story ? 194 : 176);
  label(
    c,
    story ? "وش العطر اللي يذكّرك فيني؟" : C.ui.room + " " + name,
    693,
    middle - 40,
    story ? 68 : 76,
    660,
    teal,
  );
  label(c, "امسح الرمز واكتب رسالتك في المجلس", 693, middle + 58, 47, 666, ink);
  if (story) {
    c.direction = "ltr";
    c.font = 'bold 32px "Noto", sans-serif';
    c.fillStyle = teal;
    c.fillText(new URL(link).hostname, 540, 1750, 890);
    band(1890);
  }

  // Encode only the public invitation, never the current URL or the owner key.
  const code = qr(0, "M");
  code.addData(link);
  code.make();
  const count = code.getModuleCount(),
    unit = Math.floor(292 / (count + 8)),
    size = unit * (count + 8);
  const x = 186 - Math.floor(size / 2),
    y = middle - Math.floor(size / 2);
  c.fillStyle = "#fff";
  c.fillRect(x, y, size, size);
  c.fillStyle = "#152e29";
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++)
      if (code.isDark(row, col))
        c.fillRect(x + (col + 4) * unit, y + (row + 4) * unit, unit, unit);
  const blob = await new Promise<Blob | null>((resolve) =>
    sheet.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("PNG");
  return new File([blob], story ? "majlis-story.png" : "majlis-invite.png", {
    type: "image/png",
  });
}

export function ShareImage({
  room,
  photo,
  copy,
}: {
  room: Room;
  photo?: HTMLCanvasElement | null;
  copy: () => void;
}) {
  const [choice, select] = useState(0),
    [retry, again] = useState(0);
  const [result, show] = useState<{
    file: File;
    src: string;
    story: boolean;
    native: boolean;
  }>();
  const [failed, fail] = useState(false),
    [blocked, block] = useState(false),
    [busy, wait] = useState(false);
  const story = choice !== 2,
    app = destinations[choice].name,
    link = url(room.id);
  useEffect(() => {
    if (photo === undefined) return;
    let cancelled = false,
      src = "";
    show(undefined);
    fail(false);
    invitation(photo, room.name, link, story)
      .then((file) => {
        if (cancelled) return;
        src = URL.createObjectURL(file);
        let native = false;
        try {
          native =
            !!navigator.share && !!navigator.canShare?.({ files: [file] });
        } catch {
          /* A local download still works. */
        }
        show({ file, src, story, native });
      })
      .catch(() => {
        if (!cancelled) fail(true);
      });
    return () => {
      cancelled = true;
      if (src) URL.revokeObjectURL(src);
    };
  }, [photo, room.name, link, story, retry]);
  const ready = result?.story === story ? result : undefined;
  const native = ready?.native && !blocked;
  async function send() {
    if (!ready || busy) return;
    // The file must be ready before the tap so mobile browsers keep user activation.
    if (!native) {
      download(ready.file, ready.file.name);
      return;
    }
    wait(true);
    try {
      await navigator.share({ files: [ready.file] });
    } catch (e) {
      if ((e as Error).name !== "AbortError") block(true);
    } finally {
      wait(false);
    }
  }
  const saveLabel = story ? C.ui.story : "حفظ صورة الدعوة";
  return (
    <div className="image-share">
      <div className="platforms" role="group" aria-label="وين تبي تشاركها؟">
        {destinations.map(({ name, Icon }, i) => (
          <button
            key={name}
            aria-pressed={choice === i}
            disabled={busy}
            onClick={() => select(i)}
          >
            <Icon size={21} />
            {name}
          </button>
        ))}
      </div>
      <div className="postcard" aria-live="polite">
        {failed ? (
          <div role="alert">
            تعذّر تجهيز الصورة{" "}
            <button className="line" onClick={() => again(retry + 1)}>
              جرّب مرة ثانية
            </button>
          </div>
        ) : ready ? (
          <img
            src={ready.src}
            alt={"دعوة مجلس " + room.name + " مع رمز لفتح الرابط العام"}
          />
        ) : (
          <span>نجهّز صورة المجلس…</span>
        )}
      </div>
      {ready && (
        <p className="share-tip" role="status">
          {blocked ? "تعذّرت المشاركة المباشرة. " : ""}
          {native
            ? "اختر " +
              app +
              " من قائمة المشاركة" +
              (story ? "، ثم أضف الصورة لقصتك." : "، ثم اختر المحادثة.")
            : story
              ? "احفظ الصورة وارفعها في ستوري " + app + "."
              : "احفظ الصورة وأرسلها من ألبوم الصور في واتساب."}
        </p>
      )}
      {ready && (
        <button className="gold" disabled={busy} onClick={send}>
          {native ? (
            <>
              <Share2 size={20} /> {story ? "شارك الستوري" : "شارك الصورة"}
            </>
          ) : (
            <>
              <Download size={20} /> {saveLabel}
            </>
          )}
        </button>
      )}
      <div className="file-tools">
        {native && (
          <button
            aria-label={saveLabel}
            onClick={() => download(ready.file, ready.file.name)}
          >
            <Download size={18} />
            حفظ الصورة
          </button>
        )}
        <button onClick={copy} aria-label={C.ui.copyPublic}>
          <Copy size={17} />
          نسخ الرابط
        </button>
      </div>
    </div>
  );
}
