// The wind and distant birds have different loop lengths so they drift naturally.
const levels = {
  courtyard: 0.085,
  dusk: 0.12,
  glass: 0.26,
  lid: 0.39,
  spray: 0.38,
  cannon: 0.59,
};
type Clip = keyof typeof levels;
let ctx: AudioContext | undefined,
  master: GainNode | undefined,
  air: GainNode | undefined,
  effects: GainNode | undefined;
let enabled = false,
  reciting = false,
  sequence = 0;
const recordings = new Map<Clip, Promise<AudioBuffer>>();
const loops = new Set<Clip>();
const playing = new Set<AudioBufferSourceNode>();
let status: (audible: boolean) => void = () => {};

function load(id: Clip) {
  if (!recordings.has(id))
    recordings.set(
      id,
      fetch("/audio/" + id + ".mp3")
        .then((response) => response.arrayBuffer())
        .then((bytes) => ctx!.decodeAudioData(bytes))
        .catch((error) => {
          recordings.delete(id);
          throw error;
        }),
    );
  return recordings.get(id)!;
}
async function play(id: Clip, delay = 0, pitch = 1) {
  const loop = id === "courtyard" || id === "dusk";
  if (!ctx || !enabled || document.hidden || (loop ? loops.has(id) : reciting))
    return;
  const session = sequence,
    at = ctx.currentTime + delay;
  try {
    const buffer = await load(id);
    if (
      !enabled ||
      document.hidden ||
      session !== sequence ||
      (loop ? loops.has(id) : reciting)
    )
      return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = pitch;
    gain.gain.value = levels[id];
    source.connect(gain).connect(loop ? air! : effects!);
    if (loop) loops.add(id);
    else playing.add(source);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start(Math.max(ctx.currentTime, at));
  } catch {
    /* Media availability should never block a gift. */
  }
}

function fade(node: GainNode, target: number, time: number) {
  const now = ctx!.currentTime;
  node.gain.cancelScheduledValues(now);
  node.gain.setTargetAtTime(target, now, time);
}
export function mixRadio(on: boolean, tv = false, watching = false) {
  reciting = on;
  if (!air || !effects) return;
  fade(
    air,
    on ? 0.47 : tv ? (watching ? 0.1 : 0.18) : 1,
    on || tv ? 0.14 : 0.48,
  );
  fade(effects, on ? 0 : 1, 0.06);
  if (on) for (const source of playing) source.stop(ctx!.currentTime + 0.16);
}

function sync() {
  if (!ctx || !master) return;
  const active = enabled && !document.hidden && ctx.state === "running";
  status(active);
  if (!active) {
    sequence++;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0, ctx.currentTime);
    for (const source of playing) source.stop();
    if (ctx.state === "running") void ctx.suspend().catch(() => {});
    return;
  }
  fade(master, 1, 0.32);
  void play("courtyard");
  void play("dusk");
}
function wake() {
  if (!ctx || !enabled || document.hidden) return;
  if (ctx.state === "running") sync();
  else void ctx.resume().catch(() => {});
}
export function setSound(on: boolean) {
  enabled = on;
  if (on) wake();
  else sync();
}
export function startAmbience(onChange: typeof status) {
  if (!window.AudioContext) return;
  status = onChange;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      air = ctx.createGain();
      air.connect(master);
      effects = ctx.createGain();
      effects.connect(master);
      ctx.onstatechange = sync;
    }
  } catch {
    return;
  }
  enabled = true;
  // Some mobile browsers hold AudioContext suspended until a trusted gesture.
  const unlock = (e: Event) => {
    if (e.target instanceof Element && e.target.closest("[data-audio-control]"))
      return;
    if (ctx?.state !== "running") wake();
  };
  const visible = () => (document.hidden ? sync() : wake());
  const gestures = ["pointerdown", "touchend", "keydown", "click"] as const;
  for (const event of gestures)
    document.addEventListener(event, unlock, { capture: true, passive: true });
  document.addEventListener("visibilitychange", visible);
  window.addEventListener("pageshow", visible);
  if (ctx.state === "running") sync();
  else if (navigator.userActivation?.hasBeenActive) wake();
  return () => {
    for (const event of gestures)
      document.removeEventListener(event, unlock, true);
    document.removeEventListener("visibilitychange", visible);
    window.removeEventListener("pageshow", visible);
    status = () => {};
    setSound(false);
  };
}

// Short mechanical selector click and a soft burst of tuning noise.
export function televisionClick() {
  if (!ctx || !effects || !enabled || reciting || document.hidden) return;
  const n = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * 0.13),
    ctx.sampleRate,
  );
  const a = n.getChannelData(0);
  for (let i = 0; i < a.length; i++) {
    const t = i / ctx.sampleRate;
    a[i] =
      (Math.random() * 2 - 1) *
      (0.29 * Math.exp(-t * 300) + 0.038 * Math.exp(-t * 32));
  }
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1210;
  filter.Q.value = 0.46;
  src.buffer = n;
  src.connect(filter).connect(effects);
  src.onended = () => {
    src.disconnect();
    filter.disconnect();
  };
  src.start();
}
export function sound(
  event: "open" | "gift" | "close" | "cannon" | "glass" | "smoke",
) {
  if (event === "open") {
    void play("lid");
    void play("spray", 0.8);
  } else if (event === "gift") void play("lid", 0, 1.12);
  else if (event === "close") void play("glass", 0.35, 0.79);
  else if (event === "smoke") void play("spray", 0, 0.74);
  else void play(event);
}
