import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  Ellipsis,
  Gift as Present,
  LockKeyhole,
  LockOpen,
  Search,
  X,
} from "lucide-react";
import { config as C, type Gift } from "../config";

function searchable(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[ـ\u064b-\u065f\u0670]/g, "")
    .replace(/[أإآٱ]/g, "ا");
}

export function GiftList({
  list,
  selected,
  available,
  done,
  select,
  actions,
}: {
  list: Gift[];
  selected: string;
  available: boolean;
  done: (gift: Gift) => boolean | number;
  select: (id: string) => void;
  actions: (gift: Gift) => ReactNode;
}) {
  const [query, search] = useState("");
  const [more, expand] = useState("");
  const picked = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    picked.current?.scrollIntoView({ block: "center" });
  }, [selected]);
  const term = searchable(query);
  const matches = term
    ? list.filter((g) => searchable(g.sender).includes(term))
    : list;
  return (
    <div className="gift-list">
      {(list.length > 5 || query) && (
        <>
          <div className="sender-search">
            <Search size={19} />
            <input
              ref={input}
              value={query}
              placeholder="ابحث باسم المُهدي"
              aria-label="ابحث باسم المُهدي"
              enterKeyHint="search"
              onChange={(e) => {
                search(e.target.value);
                expand("");
              }}
            />
            {query && (
              <button
                aria-label="مسح البحث"
                onClick={() => {
                  search("");
                  input.current?.focus();
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>
          <small role="status">
            {!matches.length
              ? "ما لقينا هدية بهالاسم. جرّب جزء من الاسم."
              : term
                ? matches.length + " من " + list.length
                : ""}
          </small>
        </>
      )}
      {matches.map((g) => {
        const open = more === g.id;
        const status = !available
          ? "مقفلة"
          : done(g)
            ? "مفتوحة"
            : "افتح الهدية";
        return (
          <div
            key={g.id}
            ref={selected === g.id ? picked : undefined}
            className={"row" + (selected === g.id ? " picked" : "")}
          >
            <button
              className="gift-sender"
              disabled={!available}
              onClick={() => select(g.id)}
              aria-label={g.sender + "، " + status}
            >
              <Present color={C.boxes[g.city]} fill={C.boxes[g.city]} />
              <bdi>{g.sender}</bdi>
              {!available ? (
                <LockKeyhole size={16} />
              ) : done(g) ? (
                <Check size={19} />
              ) : (
                <LockOpen size={18} />
              )}
            </button>
            <button
              className="more-gift"
              aria-label={"خيارات هدية " + g.sender}
              aria-expanded={open}
              onClick={() => expand(open ? "" : g.id)}
            >
              <Ellipsis size={22} />
            </button>
            {open && actions(g)}
          </div>
        );
      })}
    </div>
  );
}
