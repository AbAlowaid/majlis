import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Play, Power, Repeat2 } from "lucide-react";
import { config as C } from "../config";

export default function Television({
  channel,
  clip,
  interact,
  flat,
}: {
  channel: number;
  clip: number;
  interact: (id: string) => void;
  flat: boolean;
}) {
  const power = useRef<HTMLButtonElement>(null);
  const show = C.television[channel];
  const current = show.clips[clip];
  const url = "https://www.youtube.com/watch?v=" + current.id;
  useEffect(() => {
    power.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      const id = (
        {
          Escape: "tvClose",
          ArrowLeft: "tvNext",
          ArrowRight: "tvPrev",
        } as Record<string, string>
      )[event.key];
      if (id) {
        event.preventDefault();
        interact(id);
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [interact]);
  return (
    <div
      className={"television" + (flat ? " simple-tv" : "")}
      role="region"
      aria-label={C.ui.tv}
    >
      <button
        ref={power}
        className="kicker tv-back"
        onClick={() => interact("tvClose")}
      >
        <Power size={17} />
        {C.ui.exitTour}
      </button>
      {flat && (
        <a
          className="tv-static"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img
            src={"https://i.ytimg.com/vi/" + current.id + "/mqdefault.jpg"}
            referrerPolicy="no-referrer"
            alt={current.title}
          />
        </a>
      )}
      <div className="tv-remote">
        <div className="tv-program">
          <button
            aria-label={C.ui.prevChannel}
            onClick={() => interact("tvPrev")}
          >
            <ChevronRight />
          </button>
          <div aria-live="polite" aria-atomic="true">
            <strong>{show.name}</strong>
            <small>{current.title}</small>
          </div>
          <button
            aria-label={C.ui.nextChannel}
            onClick={() => interact("tvNext")}
          >
            <ChevronLeft />
          </button>
        </div>
        <div className="tv-play">
          <button onClick={() => interact("tvClip")}>
            <Repeat2 size={17} />
            {C.ui.switchClip}
          </button>
          <a
            className="tv-watch"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Play size={16} fill="currentColor" />
            {C.ui.watch}
          </a>
        </div>
      </div>
    </div>
  );
}
