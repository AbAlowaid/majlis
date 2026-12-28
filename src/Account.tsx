import { sameTab, startGoogle, type Draft } from "./google";
import { FcGoogle } from "react-icons/fc";
import { useEffect, useRef, useState } from "react";
import { api } from "./util";
import { type Room, config as C } from "../config";
type Account = NonNullable<Room["account"]>;
type Google = {
  initialize: (o: {
    client_id: string;
    nonce: string;
    callback: (a: { credential: string }) => void;
  }) => void;
  renderButton: (n: HTMLElement, options: object) => void;
};
let sdk: Promise<Google> | undefined;
function google() {
  return (sdk ??= new Promise<Google>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () =>
      resolve(
        (window as unknown as { google: { accounts: { id: Google } } }).google
          .accounts.id,
      );
    s.onerror = () => {
      sdk = undefined;
      reject(Error("افتح الرابط في سفاري أو كروم لتسجيل الدخول"));
    };
    document.head.append(s);
  }));
}
export function AccountForm({
  account: a,
  draft,
  done,
  skip,
}: {
  account: Account;
  draft?: Draft;
  skip?: () => void;
  done: () => Promise<void>;
}) {
  const el = useRef<HTMLDivElement>(null),
    [error, say] = useState(""),
    [busy, wait] = useState(false),
    [retry, again] = useState(0);
  useEffect(() => {
    if (a.signed) return;
    if (sameTab) {
      const reset = () => wait(false);
      window.addEventListener("pageshow", reset);
      return () => window.removeEventListener("pageshow", reset);
    }
    let live = true;
    Promise.all([google(), api("nonce", {})])
      .then(([g, { nonce }]) => {
        if (!live || !el.current) return;
        g.initialize({
          client_id: a.client,
          nonce,
          callback: async ({ credential }) => {
            if (!live) return;
            try {
              wait(true);
              await api("login", { credential });
              await done();
            } catch (e) {
              say((e as Error).message);
            } finally {
              wait(false);
            }
          },
        });
        el.current.replaceChildren();
        g.renderButton(el.current, {
          locale: "ar",
          size: "large",
          shape: "pill",
          width: Math.min(300, el.current.clientWidth),
        });
      })
      .catch((e) => live && say(e.message));
    return () => {
      live = false;
    };
  }, [a.signed, a.client, retry]);
  const p = a.participant;
  return (
    <section className="contact-card">
      {a.signed ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            wait(true);
            try {
              await api("contact", {
                ...Object.fromEntries(d),
                marketing: d.has("marketing"),
              });
              await done();
            } catch (e) {
              say((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <b>{skip ? "بيانات التواصل (اختياري)" : "بياناتك لدى جزل"}</b>
          {skip && (
            <button
              type="button"
              className="line"
              disabled={busy}
              onClick={skip}
            >
              تخطّي ومتابعة
            </button>
          )}
          <small>
            تقدر تضيفها من حسابي وقت استلام الجائزة. رقمك ومدينتك ما تظهر
            للزوّار.
          </small>
          <label>
            الاسم
            <input
              name="name"
              autoComplete="name"
              defaultValue={p?.name}
              required
              maxLength={24}
            />
          </label>
          <label>
            رقم الجوال
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="05XXXXXXXX"
              defaultValue={p?.phone}
              required
              maxLength={24}
            />
          </label>
          <label>
            المدينة (اختياري)
            <input
              name="city"
              autoComplete="address-level2"
              defaultValue={p?.city}
              maxLength={50}
            />
          </label>
          <label className="consent">
            <input
              name="marketing"
              type="checkbox"
              defaultChecked={!!p?.marketing}
            />{" "}
            أرغب باستقبال عروض جزل على جوالي (اختياري)
          </label>
          <button className="gold" disabled={busy}>
            احفظ بياناتي
          </button>
        </form>
      ) : (
        <>
          <b>سجّل بحساب Google</b>
          <small>هدية وحدة لكل مجلس من كل حساب. ما نعرض بريدك لأحد.</small>
          {sameTab ? (
            <button
              className="google-login"
              disabled={busy}
              onClick={async () => {
                wait(true);
                say("");
                try {
                  await startGoogle(a.client, draft);
                } catch (e) {
                  say((e as Error).message);
                  wait(false);
                }
              }}
            >
              <FcGoogle size={21} />
              {busy ? "جاري فتح Google…" : "تسجيل الدخول باستخدام Google"}
            </button>
          ) : (
            <div ref={el} />
          )}
          <small>
            إذا ما فتح تسجيل الدخول، افتح نفس الرابط في سفاري أو كروم.
          </small>
          {!sameTab && error && (
            <button
              onClick={() => {
                say("");
                again(retry + 1);
              }}
            >
              جرّب مرة ثانية
            </button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {a.signed && (
        <button
          className="line"
          onClick={async () => {
            await api("logout", {});
            location.reload();
          }}
        >
          تسجيل الخروج
        </button>
      )}
    </section>
  );
}
export function Prize({
  room,
  refresh,
  secret,
  draft,
}: {
  draft?: Draft;
  room: Room;
  secret: string;
  refresh: () => Promise<void>;
}) {
  const a = room.account!,
    claim = a.claim;
  const [err, say] = useState(""),
    [waiting, wait] = useState(false);
  const whatsapp = (code: string) =>
    "https://wa.me/" +
    C.contact.phone.replace(/\D/g, "") +
    "?text=" +
    encodeURIComponent(
      "السلام عليكم جزل، وصلتني ٣٠ هدية موثقة في مجلس " +
        room.name +
        " وأبغى أستلم جائزتي. رقم الطلب " +
        code +
        "\n" +
        location.origin +
        "/m/" +
        room.id,
    );
  return (
    <div className="contact-card">
      <h3>يا زين طيب أحبابك!</h3>
      <p>
        جمعت ٣٠ هدية موثقة. استلام الهدية بعد مراجعة جزل، جائزة واحدة لكل حساب
        في الموسم.
      </p>
      <b dir="ltr">
        {C.contact.phone.replace(/^(\+966)(..)(...)(....)$/, "$1 $2 $3 $4")}
      </b>
      {!a.participant ? (
        <AccountForm account={a} draft={draft} done={refresh} />
      ) : claim?.redeemed ? (
        <b>تم تسليم الجائزة</b>
      ) : claim ? (
        <>
          <a
            className="gold"
            href={whatsapp(claim.code)}
            target="_blank"
            rel="noreferrer"
          >
            تواصل مع جزل على واتساب
          </a>
          <small>رقم الطلب {claim.code}</small>
        </>
      ) : (
        <button
          className="gold"
          disabled={waiting}
          onClick={async () => {
            try {
              wait(true);
              const receipt = await api("claim/" + room.id, {}, secret);
              if (!receipt.redeemed) location.assign(whatsapp(receipt.code));
              await refresh();
            } catch (e) {
              say((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          تواصل مع جزل على واتساب
        </button>
      )}
      {err && <p role="alert">{err}</p>}
    </div>
  );
}
