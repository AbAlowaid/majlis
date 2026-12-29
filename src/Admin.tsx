import { useState, type FormEvent } from "react";
import { config as C } from "../config";
import { api } from "./util";
interface Dashboard {
  rewards: {
    code: string;
    room: string;
    phone: string;
    city: string;
    name: string;
    total: number;
    redeemed: number | null;
  }[];
  official: boolean;
  counts: Record<string, number>;
  settings: Record<string, string>;
  reports: { id: string; name: string; sender: string; message?: string }[];
  top: { perfume: number; count: number }[];
}
export default function Admin() {
  const [key, secret] = useState(""),
    [data, set] = useState<Dashboard>(),
    [note, say] = useState(""),
    [busy, wait] = useState(false);
  async function submit(body: { action?: string; id?: string }) {
    wait(true);
    try {
      const result = await api("admin", body, key);
      if (body.action === "brand") {
        location.assign("/m/" + result.id + "#brand=" + result.secret);
        return;
      }
      set(result);
      say(C.ui.refreshed);
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submit({
      ...Object.fromEntries(new FormData(e.currentTarget)),
      action: "save",
    });
  }
  const c = data?.counts;
  return (
    <main className="admin">
      <section className="panel">
        <h2>
          {C.ui.manage + " "}
          {C.title}
        </h2>
        {!data ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit({});
            }}
          >
            <input
              required
              type="password"
              autoComplete="current-password"
              placeholder={C.ui.password}
              value={key}
              onChange={(e) => secret(e.target.value)}
            />
            <button className="gold" disabled={busy}>
              {C.ui.login}
            </button>
          </form>
        ) : (
          <>
            <div className="actions">
              <button onClick={() => submit({})}>{C.ui.refresh}</button>
              <a href="/">{C.ui.home}</a>
              <button onClick={() => location.reload()}>{C.ui.logout}</button>
            </div>
            {data.rewards?.length > 0 && (
              <details>
                <summary>طلبات الجوائز ({data.rewards.length})</summary>
                {data.rewards.map((v) => (
                  <section key={v.code}>
                    <b>
                      {v.name} · {v.city} · <bdi>{v.phone}</bdi>
                    </b>
                    <p>
                      {v.code} · <a href={"/m/" + v.room}>{v.total} هدية</a>
                    </p>
                    <button
                      disabled={busy || !!v.redeemed || v.total < 30}
                      className="line"
                      onClick={() => {
                        if (
                          confirm(
                            "تأكيد تسليم الجائزة بعد مراجعة رقم الطلب والهوية؟",
                          )
                        )
                          submit({ action: "redeem", id: v.code });
                      }}
                    >
                      {v.redeemed ? "تم التسليم" : "تأكيد التسليم"}
                    </button>
                  </section>
                ))}
              </details>
            )}
            {data.official && (
              <button
                className="line"
                disabled={busy}
                onClick={() => submit({ action: "brand" })}
              >
                {C.ui.officialRoom.replace("{brand}", C.brand)}
              </button>
            )}
            {c && (
              <div className="stats">
                {[
                  C.ui.rooms,
                  C.ui.totalGifts,
                  C.ui.clicks,
                  C.ui.converted,
                  C.ui.ratio,
                ].map((v, i) => (
                  <p key={i}>
                    {v}{" "}
                    <b>
                      {
                        [
                          c.rooms,
                          c.gifts,
                          c.clicks,
                          c.conversions,
                          (
                            (100 * c.conversions) /
                            Math.max(c.gifts, 1)
                          ).toFixed(1) + "%",
                        ][i]
                      }
                    </b>
                  </p>
                ))}
              </div>
            )}
            <h3>{C.ui.popular}</h3>
            <small>{C.ui.statsHint}</small>
            {data.top.map((p) => (
              <p key={p.perfume}>
                {C.perfumes[p.perfume]?.name} · {p.count}
              </p>
            ))}
            <hr />
            <form onSubmit={save}>
              <h3>{C.ui.schedule}</h3>
              {["ramadan", "eid", "code", "expires", "coupon"].map((k, i) => (
                <label key={k}>
                  {
                    [
                      C.ui.ramadan,
                      C.ui.eid,
                      C.ui.coupon,
                      C.ui.until,
                      "كوبون المتجر عند ١٠ هدايا",
                    ][i]
                  }
                  <input
                    name={k}
                    type={i === 2 || i === 4 ? "text" : "date"}
                    defaultValue={
                      i < 2 ? data.settings[k].slice(0, 10) : data.settings[k]
                    }
                    required={i < 2}
                  />
                  {i < 2 && (
                    <small>
                      {C.ui.sunset + " "}
                      {new Date(data.settings[k]).toLocaleTimeString("ar-SA", {
                        timeZone: "Asia/Riyadh",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                  )}
                </label>
              ))}
              <button className="gold" disabled={busy}>
                {C.ui.save}
              </button>
            </form>
            <h3>
              {C.ui.reports}
              {data.reports.length})
            </h3>
            {data.reports.map((a) => (
              <div key={a.id}>
                <p>
                  {C.ui.room + " "}
                  {a.name} · {a.sender}
                </p>
                <blockquote>{a.message || C.ui.lockedMessage}</blockquote>
                <div className="actions">
                  <button
                    onClick={() => submit({ action: "dismiss", id: a.id })}
                  >
                    {C.ui.dismiss}
                  </button>
                  <button
                    onClick={() => submit({ action: "remove", id: a.id })}
                  >
                    {C.ui.deleteGift}
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
        <p role="status">{note}</p>
      </section>
    </main>
  );
}
