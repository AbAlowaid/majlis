/// <reference types="youtube" />
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Power,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { config as C } from "../config";

type Program = {
  channel: number;
  clip: number;
  interact: (id: string) => void;
};

let api: Promise<void> | undefined;
function loadPlayer() {
  if (window.YT?.Player) return Promise.resolve();
  return (api ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    (
      window as Window & { onYouTubeIframeAPIReady?: () => void }
    ).onYouTubeIframeAPIReady = resolve;
    script.onerror = () => {
      api = undefined;
      script.remove();
      reject();
    };
    document.head.appendChild(script);
  }));
}

// Only changing the programme or switching the set off tears down the player.
// The camera, the gift editor and the scene renderer can all change independently.
export function Broadcast({
  channel,
  clip,
  interact,
  watching,
  quiet,
}: Program & {
  watching: boolean;
  quiet: boolean;
}) {
  const show = C.television[channel];
  const current = show.clips[clip];
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YT.Player | null>(null);
  const latest = useRef({ interact, quiet, watching });
  latest.current = { interact, quiet, watching };
  const nearVolume = useRef(100);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const node = host.current!;
    const frame = document.createElement("iframe");
    const query = new URLSearchParams({
      autoplay: "1",
      playsinline: "1",
      rel: "0",
      hl: "ar",
      enablejsapi: "1",
      origin: location.origin,
      mute: latest.current.quiet ? "1" : "0",
    });
    frame.title = show.name + " · " + current.title;
    frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    // Send only the app origin for YouTube's embed identity check, never the majlis path.
    frame.referrerPolicy = "strict-origin";
    frame.src =
      "https://www.youtube-nocookie.com/embed/" + current.id + "?" + query;
    node.replaceChildren(frame);
    setFailed(false);
    let disposed = false,
      control: YT.Player | undefined;
    loadPlayer()
      .then(() => {
        if (disposed) return;
        control = new YT.Player(frame, {
          events: {
            onReady({ target }) {
              if (disposed) return;
              player.current = target;
              if (latest.current.quiet) target.mute();
              nearVolume.current = target.getVolume() ?? 100;
              if (!latest.current.watching)
                target.setVolume(Math.round(nearVolume.current * 0.52));
              if (document.hidden) target.pauseVideo();
            },
            onStateChange({ data }) {
              if (!disposed && data === YT.PlayerState.ENDED)
                latest.current.interact("tvEnded");
            },
            onError() {
              if (!disposed) setFailed(true);
            },
          },
        });
      })
      .catch(() => {
        // The native player still works if the optional control script was blocked.
      });
    return () => {
      disposed = true;
      player.current = null;
      control?.destroy();
      node.replaceChildren();
    };
  }, [current, show]);
  useEffect(() => {
    if (quiet) player.current?.mute();
    else player.current?.unMute();
  }, [quiet]);
  useEffect(() => {
    const pauseHidden = () => {
      if (document.hidden) player.current?.pauseVideo();
    };
    document.addEventListener("visibilitychange", pauseHidden);
    return () => document.removeEventListener("visibilitychange", pauseHidden);
  }, []);
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    if (!watching) nearVolume.current = p.getVolume();
    p.setVolume(
      watching ? nearVolume.current : Math.round(nearVolume.current * 0.52),
    );
  }, [watching]);
  useEffect(() => {
    const frame = host.current?.querySelector("iframe");
    if (frame) frame.tabIndex = watching ? 0 : -1;
  }, [watching, current]);
  return (
    <>
      <div ref={host} className="tv-player" hidden={failed} />
      {failed && (
        <button className="tv-error" onClick={() => interact("tvClip")}>
          {C.ui.tvUnavailable}
        </button>
      )}
    </>
  );
}

export default function Television({
  channel,
  clip,
  interact,
  flat,
  powered,
}: Program & { flat: boolean; powered: boolean }) {
  const back = useRef<HTMLButtonElement>(null);
  const show = C.television[channel];
  const current = show.clips[clip];
  useEffect(() => {
    back.current?.focus({ preventScroll: true });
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
        ref={back}
        className="kicker tv-back"
        onClick={() => interact("tvClose")}
      >
        <ArrowRight size={17} />
        {C.ui.tvBack}
      </button>
      {powered && (
        <button
          className="round tv-off"
          aria-label={C.ui.tvStop}
          onClick={() => interact("tvOff")}
        >
          <Power size={20} />
        </button>
      )}
      {flat && !powered && (
        <button
          className="tv-static"
          onClick={() => interact("tvWatch")}
          aria-label={C.ui.watch}
        >
          <img
            src={"https://i.ytimg.com/vi/" + current.id + "/mqdefault.jpg"}
            referrerPolicy="no-referrer"
            alt={current.title}
          />
        </button>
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
          {powered ? (
            <>
              <button
                aria-label={C.ui.prevClip}
                onClick={() => interact("tvPreviousClip")}
              >
                <SkipForward size={18} />
                {C.ui.prevClip}
              </button>
              <b dir="ltr">
                {clip + 1} / {show.clips.length}
              </b>
            </>
          ) : (
            <button className="tv-watch" onClick={() => interact("tvWatch")}>
              <Play size={16} fill="currentColor" />
              {C.ui.watch}
            </button>
          )}
          <button onClick={() => interact("tvClip")}>
            <SkipBack size={17} />
            {C.ui.switchClip}
          </button>
        </div>
      </div>
    </div>
  );
}
