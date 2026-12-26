import { useEffect, useRef, useState } from "react";
import { config as C, platinumAt, type Wrap } from "../config";
import Television, { Broadcast } from "./Television";
import type { StageData } from "./scene";
import { positions, motif, bottleSvg } from "./art";
import { view, type Controls } from "./orbit";
import {
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Gift,
  Flame,
  Radio,
  Tv,
  Power,
} from "lucide-react";
function FlatBox({ g }: { g: Wrap }) {
  return (
    <div className="flatbox" style={{ backgroundColor: C.boxes[g.city] }}>
      <svg viewBox="0 0 180 120">
        {Array.from({ length: 6 }, (_, j) => (
          <path
            key={j}
            transform={
              "translate(" + (j % 3) * 60 + "," + Math.floor(j / 3) * 60 + ")"
            }
            fill="none"
            stroke="#ffde8766"
            strokeWidth={3}
            d={motif(g.city)}
          />
        ))}
      </svg>
      <strong>{C.brand}</strong>
      <i style={{ background: C.silk[g.ribbon] }} />
      <b style={{ backgroundColor: C.boxes[g.city] }}>{C.cards[g.card]}</b>
      {!!g.extra && <small>{C.extras[g.extra]}</small>}
    </div>
  );
}
export default function Stage(props: StageData) {
  const display = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null),
    select = useRef(props.select);
  select.current = props.select;
  const live = useRef(props);
  live.current = props;
  const [flat, setFlat] = useState(
    () =>
      location.search.includes("2d") ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ??
        8) <= 2,
  );
  const { focus, gifts, look, open, motion, tour } = props;
  const controls = useRef<Controls | null>(null),
    pose = useRef(view()),
    [inspected, inspect] = useState("");
  useEffect(() => {
    inspect("");
  }, [tour]);
  const selected = gifts.find((g) => g.id === inspected);
  const [flatAngle, setAngle] = useState(0),
    [flatScale, setScale] = useState(1);
  const flatDrag = useRef(0);
  function turn(amount: number) {
    if (flat) setAngle((a) => a + amount);
    else controls.current?.turn(amount);
  }
  function zoom(amount: number) {
    if (flat) setScale((a) => Math.max(0.65, Math.min(1.9, a * amount)));
    else controls.current?.zoom(amount);
  }
  function reset() {
    setAngle(0);
    setScale(1);
    inspect("");
    controls.current?.reset();
  }
  useEffect(() => {
    pose.current = view();
    inspect("");
    setScale(1);
    setAngle(0);
  }, [!!props.creating, !!focus, props.revealId]);
  const engine = useRef<import("three").WebGLRenderer | null>(null);
  const paused = useRef(props.paused);
  paused.current = props.paused;
  useEffect(
    () => () => {
      engine.current?.dispose();
      engine.current = null;
    },
    [flat],
  );
  // Opening acknowledgements and polling must never rewind the selected gift.
  const lastScene = useRef("");
  const sig = props.paused
    ? lastScene.current
    : JSON.stringify(
        focus
          ? [
              props.revealId,
              focus.city,
              focus.card,
              focus.extra,
              focus.ribbon,
              focus.bottle,
              focus.perfume,
              motion,
            ]
          : [
              props.creating,
              gifts.slice(0, 12).map((g) => [g.id, g.opened]),
              gifts.length,
              look,
              open,
              motion,
            ],
      );

  useEffect(() => {
    if (flat || !sig) return;
    lastScene.current = sig;
    let cancelled = false,
      dispose: (() => void) | undefined;
    import("./scene")
      .then(({ mount }) => {
        if (ref.current && !cancelled)
          dispose = mount(
            ref.current,
            {
              ...props,
              interact: (id) => live.current.interact(id),
              select: (id) =>
                live.current.tour ? inspect(id) : select.current(id),
            },
            () => setFlat(true),
            pose.current,
            controls,
            engine,
            paused,
            live,
            display,
          );
      })
      .catch(() => setFlat(true));
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [sig, flat]);
  return (
    <>
      <div
        className={
          "stage " +
          (flat ? "flat " : !focus && !props.creating ? "world " : "") +
          (flat && gifts.length >= platinumAt ? "platinum-family " : "") +
          (props.paused ? "paused " : "") +
          (focus ? "view " : "") +
          (motion || "")
        }
      >
        {!flat ? (
          <canvas
            tabIndex={0}
            ref={ref}
            aria-label={focus ? C.ui.preview : C.ui.table}
          />
        ) : focus ? (
          <div className="flatview" key={props.revealId}>
            <img
              style={{
                borderRadius: 18,
                border: "4px solid " + C.bottles[focus.bottle],
              }}
              src={C.perfumes[focus.perfume].image || bottleSvg(focus.bottle)}
            />
            <FlatBox g={focus} />
          </div>
        ) : (
          <div
            className="flatroom"
            onPointerDown={(e) => {
              flatDrag.current = e.clientX;
              if (e.target === e.currentTarget)
                e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!e.buttons) return;
              turn((e.clientX - flatDrag.current) * 0.013);
              flatDrag.current = e.clientX;
            }}
            style={{ transform: "scale(" + flatScale + ")" }}
          >
            {look.avatar !== 4 && (
              <div
                className="avatar"
                style={{ background: C.outfits[look.outfit] }}
              >
                {
                  [
                    look.hair === 2 ? "🧔🏽‍♂️" : look.hair === 1 ? "👨🏽" : "👳🏽‍♂️",
                    "🧕🏽",
                    "👦🏽",
                    "👧🏽",
                  ][look.avatar]
                }
              </div>
            )}
            <div
              className="table"
              style={
                gifts.length >= 3
                  ? {
                      boxShadow:
                        "0 12px 0 #461b10,0 16px 0 #9c4228,0 26px 0 8px #722139",
                    }
                  : {}
              }
            />
            {gifts.length >= 15 && gifts.length < platinumAt && (
              <span className="flatWater">⛲</span>
            )}
            <Flame className="burn" />
            {positions(Math.min(12, gifts.length)).map(({ x, z, s }, j) => (
              <button
                key={gifts[j].id}
                style={{
                  left:
                    50 +
                    (x * Math.cos(flatAngle) + z * Math.sin(flatAngle)) * 9 +
                    "%",
                  top:
                    47 +
                    (z * Math.cos(flatAngle) - x * Math.sin(flatAngle)) * 8 +
                    "%",
                  width: 16 * s + "%",
                }}
                onClick={() =>
                  tour ? inspect(gifts[j].id) : props.select(gifts[j].id)
                }
              >
                <FlatBox g={gifts[j]} />
              </button>
            ))}
          </div>
        )}
        {!props.watching &&
          !flat &&
          !focus &&
          !props.creating &&
          !props.paused && (
            <div className="keyboard-scene">
              {(
                [
                  ["family0", C.ui.family],
                  ["door", C.ui.door],
                  ["cat", C.ui.cat],
                  ["radio", C.ui.radio],
                  ["tv", C.ui.tv],
                  ["coffee", C.ui.coffee],
                ] as const
              ).map(([id, title]) => (
                <button
                  key={id}
                  className={id}
                  aria-pressed={
                    id === "radio" ? props.station !== null : undefined
                  }
                  onClick={() => controls.current?.activate(id)}
                >
                  {title}
                </button>
              ))}
            </div>
          )}
        {motion === "reveal" && (
          <div className="spray" key={props.revealId}>
            {Array.from({ length: 24 }, (_, i) => (
              <i
                key={i}
                style={{
                  transform:
                    "rotate(" +
                    i * 15 +
                    "deg) translateY(" +
                    (45 + (i % 5) * 15) +
                    "px)",
                }}
              />
            ))}
          </div>
        )}
      </div>
      {flat &&
        !props.watching &&
        !props.paused &&
        !focus &&
        !props.creating && (
          <button
            className="flat-radio round"
            onClick={() => props.interact("radio")}
            aria-label={C.ui.radio}
            aria-pressed={props.station !== null}
          >
            <Radio size={20} />
          </button>
        )}
      {flat &&
        !props.watching &&
        !props.paused &&
        !focus &&
        !props.creating &&
        !tour && (
          <button
            className="flat-tv round"
            onClick={() => props.interact("tv")}
            aria-label={C.ui.tv}
          >
            <Tv size={20} />
          </button>
        )}
      {props.powered && (
        <div className={"tv-plane" + (flat ? " simple-plane" : "")}>
          <div className="tv-glass" ref={display}>
            <Broadcast
              channel={props.channel}
              clip={props.clip}
              interact={props.interact}
              quiet={props.quiet}
              watching={props.watching}
            />
          </div>
          {!props.watching && (
            <button
              className="tv-mini-stop round"
              aria-label={C.ui.tvStop}
              onClick={() => props.interact("tvOff")}
            >
              <Power size={16} />
            </button>
          )}
        </div>
      )}
      {props.watching && (
        <Television
          powered={props.powered}
          channel={props.channel}
          clip={props.clip}
          interact={props.interact}
          flat={flat}
        />
      )}
      {tour && !props.watching && (
        <div className="tour-hud">
          <div className="tour-head">
            <button className="kicker" onClick={props.leave}>
              <ArrowRight size={18} />
              {C.ui.exitTour}
            </button>
            <button className="kicker" onClick={() => props.interact("tv")}>
              <Tv size={17} />
              {C.ui.tv}
            </button>
            <button
              className="round"
              onClick={reset}
              aria-label={C.ui.resetView}
            >
              <RotateCcw size={18} />
            </button>
          </div>
          <div className="tour-foot">
            {selected ? (
              <button
                className="gift-caption"
                onClick={() => select.current(selected.id)}
              >
                <Gift />
                {C.ui.from} {selected.sender} · {C.ui.fromCity}{" "}
                {C.cities[selected.city]}
                <ChevronLeft size={16} />
              </button>
            ) : (
              <>
                <b>{C.ui.explore}</b>
                {!flat && <small>{C.ui.tourTip}</small>}
              </>
            )}
            <div className="camera-controls" dir="ltr">
              <button
                aria-label={C.ui.turnLeft}
                onClick={() => turn(-Math.PI / 4)}
              >
                <ChevronLeft />
              </button>
              <button aria-label={C.ui.farther} onClick={() => zoom(1 / 1.23)}>
                <ZoomOut />
              </button>
              <button aria-label={C.ui.closer} onClick={() => zoom(1.23)}>
                <ZoomIn />
              </button>
              <button
                aria-label={C.ui.turnRight}
                onClick={() => turn(Math.PI / 4)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
      )}
      {flat &&
        !focus &&
        !tour &&
        gifts.length >= 8 &&
        gifts.length < platinumAt && (
          <svg
            className="chandelier"
            width={84}
            viewBox="0 0 84 240"
            preserveAspectRatio="none"
            fill="none"
            stroke="currentColor"
          >
            <path d="M42 0V180M42 131L12 174M42 131L72 174M6 173Q42 209 78 173M42 188V225" />
            {[12, 27, 42, 57, 72].map((x, i) => (
              <g
                key={i}
                transform={
                  "translate(" +
                  x +
                  " " +
                  (173 + Math.sin((i * Math.PI) / 4) * 12) +
                  ")"
                }
              >
                <path d="M0 0V-12M0 0V18L-4 22L0 27L4 22L0 18" fill="#ffe9b5" />
                <ellipse cy={-16} rx={4} ry={8} fill="#fff4b2" />
              </g>
            ))}
            <path d="M42 218L36 226L42 237L48 226Z" fill="#ffcf69" />
          </svg>
        )}
    </>
  );
}
