import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipForward, X } from "lucide-react";
import { config as C } from "../config";
import "./radio.css";

const tracks = C.radio.chapters;

// One media element keeps the original tap's playback permission for the playlist.
export function useRadio(onStart: () => void, onError: () => void) {
  const element = useRef<HTMLAudioElement>(null);
  const selected = useRef<number | null>(null);
  const request = useRef(0);
  const [index, setIndex] = useState<number | null>(null);
  const [active, setActive] = useState(false);
  function pause() {
    request.current++;
    element.current?.pause();
    setActive(false);
  }
  function close() {
    pause();
    const audio = element.current;
    if (audio) {
      audio.onended = audio.onpause = audio.onerror = null;
      audio.removeAttribute("src");
      audio.load();
      element.current = null;
    }
    selected.current = null;
    setIndex(null);
  }
  function tune(i: number, resume = false) {
    if (document.hidden) return;
    const audio = (element.current ??= new Audio());
    const seq = ++request.current;
    onStart();
    selected.current = i;
    setIndex(i);
    setActive(true);
    const fail = () => {
      if (seq !== request.current) return;
      pause();
      onError();
    };
    audio.onended = () => {
      if (seq === request.current && audio.ended && !document.hidden) next();
    };
    audio.onpause = () => {
      if (seq === request.current && audio.paused && !audio.ended)
        setActive(false);
    };
    audio.onerror = () => {
      if (audio.error) fail();
    };
    if (!resume || audio.error || audio.ended) audio.src = tracks[i].src;
    void audio.play().catch(fail);
  }
  function next() {
    tune(((selected.current ?? -1) + 1) % tracks.length);
  }
  function toggle() {
    if (active) pause();
    else tune(selected.current ?? 0, true);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", pause);
      close();
    };
  }, []);
  return { index, active, next, pause, toggle, close };
}

export function RadioPlayer({ radio }: { radio: ReturnType<typeof useRadio> }) {
  if (radio.index === null) return null;
  return (
    <section className="recitation" aria-label={C.ui.radio}>
      <button
        className="listen"
        onClick={radio.toggle}
        aria-label={radio.active ? C.ui.radioPause : C.ui.radioResume}
      >
        {radio.active ? (
          <Pause size={17} fill="currentColor" />
        ) : (
          <Play size={17} fill="currentColor" />
        )}
      </button>
      <div aria-live="polite" aria-atomic="true">
        <b>{tracks[radio.index].name}</b>
        <small>{C.radio.reciter}</small>
      </div>
      <button onClick={radio.next} aria-label={C.ui.radioNext}>
        <SkipForward size={19} />
      </button>
      <button onClick={radio.close} aria-label={C.ui.radioOff}>
        <X size={18} />
      </button>
    </section>
  );
}
