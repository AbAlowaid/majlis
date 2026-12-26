// Load the recordings only in response to an explicit user gesture.
const levels = {
  dusk: 0.43,
  glass: 0.31,
  lid: 0.44,
  spray: 0.42,
  cannon: 0.61,
};
type Clip = keyof typeof levels;
let ctx: AudioContext | undefined,
  master: GainNode | undefined,
  bed: AudioBufferSourceNode | undefined;
let enabled = false,
  sequence = 0;
const recordings = new Map<Clip, Promise<AudioBuffer>>();
const playing = new Set<AudioBufferSourceNode>();
function load(id: Clip) {
  if (!recordings.has(id))
    recordings.set(
      id,
      fetch("/audio/" + id + ".mp3")
        .then((response) => response.arrayBuffer())
        .then((bytes) => ctx!.decodeAudioData(bytes))
        .catch((e) => {
          recordings.delete(id);
          throw e;
        }),
    );
  return recordings.get(id)!;
}
async function play(id: Clip, delay = 0, pitch = 1) {
  if (!ctx || !master || !enabled || document.hidden) return;
  const session = sequence,
    at = ctx.currentTime + delay;
  try {
    const buffer = await load(id);
    if (!enabled || session !== sequence || document.hidden) return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = pitch;
    gain.gain.value = levels[id];
    source.connect(gain).connect(master);
    if (id === "dusk") {
      if (bed) return;
      bed = source;
      source.loop = true;
    } else playing.add(source);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start(Math.max(ctx.currentTime, at));
  } catch {
    /* A missing recording should never block a gift. */
  }
}
function apply() {
  if (!ctx || !master) return;
  const active = enabled && !document.hidden;
  sequence++;
  master.gain.cancelScheduledValues(ctx.currentTime);
  if (active) master.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
  else master.gain.setValueAtTime(0, ctx.currentTime);
  if (active) {
    void ctx.resume().catch(() => {});
    void play("dusk");
  } else {
    for (const s of playing) s.stop(ctx.currentTime + 0.12);
    bed?.stop(ctx.currentTime + 0.12);
    bed = undefined;
  }
}
document.addEventListener("visibilitychange", apply);
export function setSound(on: boolean) {
  if (!window.AudioContext || (!on && !ctx)) return;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  enabled = on;
  apply();
  if (on) {
    void play("glass", 0.06);
    for (const id of ["cannon", "lid", "spray"] as const)
      void load(id).catch(() => {});
  }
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
