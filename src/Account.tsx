import { useState } from "react";
import { api } from "./util";
import { type Room, config as C } from "../config";

function AccountForm({
  room,
  secret,
  done,
}: {
  room: Room;
  secret: string;
  done: () => Promise<void>;
}) {
  const [error, say] = useState(""),
    [busy, wait] = useState(false);

  return (
    <section className="contact-card">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          wait(true);
          try {
            await api(
              "contact/" + room.id,
              {
                ...Object.fromEntries(d),
                marketing: d.has("marketing"),
              },
              secret,
            );
            await done();
          } catch (e) {
            say((e as Error).message);
          } finally {
            wait(false);
          }
        }}
      >
        <b>بيانات استلام الجائزة</b>
        <small>رقمك ومدينتك خاصة بفريق جزل وما تظهر للزوّار.</small>{" "}
        <label>
          الاسم
          <input name="name" autoComplete="name" required maxLength={24} />
        </label>
        <label>
          رقم الجوال
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="05XXXXXXXX"
            required
            maxLength={24}
          />
        </label>
        <label>
          المدينة (اختياري)
          <input name="city" autoComplete="address-level2" maxLength={50} />
        </label>
        <label className="consent">
          <input name="marketing" type="checkbox" /> أرغب باستقبال عروض جزل على
          جوالي (اختياري)
        </label>
        <button className="gold" disabled={busy}>
          احفظ بياناتي
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
export function Prize({
  room,
  refresh,
  secret,
}: {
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
      "السلام عليكم جزل، وصلتني ٣٠ هدية في مجلس " +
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
        جمعت ٣٠ هدية. استلام الهدية بعد مراجعة جزل، جائزة واحدة لكل مشارك في
        الموسم.
      </p>
      <b dir="ltr">
        {C.contact.phone.replace(/^(\+966)(..)(...)(....)$/, "$1 $2 $3 $4")}
      </b>
      {!a.participant ? (
        <AccountForm room={room} secret={secret} done={refresh} />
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
