import { portraitFor } from "./portrait";
import * as T from "three";

export type Controls = {
  turn: (angle: number) => void;
  zoom: (factor: number) => void;
  reset: () => void;
  activate: (id: string) => void;
};
export type View = { yaw: number; pitch: number; scale: number };
export function view(): View {
  return { yaw: 0, pitch: 0.37, scale: 1 };
}
export function orbit(
  canvas: HTMLCanvasElement,
  cam: T.OrthographicCamera | T.PerspectiveCamera,
  options: { tour?: boolean; focus?: unknown; entrance?: boolean },
  pose: View,
  hit: T.Mesh[],
  onTap: (id: string) => void,
) {
  let tour = !!options.tour,
    watching = false,
    closeup = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let spin = 0,
    start = 0,
    sliding = false,
    lastMove = 0,
    previous = 0;
  const arrivalEnd = reduce || !options.entrance ? 0 : performance.now() + 1100;
  const fingers = new Map<number, T.Vector2>();
  const ray = new T.Raycaster();
  const portrait = portraitFor(canvas);
  const worldGoal = { ...pose };
  let goal = worldGoal;
  let active = pose;
  const zoom = (factor: number) =>
    (goal.scale = T.MathUtils.clamp(
      goal.scale * factor,
      goal === worldGoal ? 0.54 : 0.76,
      goal !== worldGoal
        ? 1.85
        : cam instanceof T.PerspectiveCamera
          ? 2.6
          : 1.6,
    ));
  const turn = (n: number) => {
    spin = 0;
    goal.yaw += n;
  };
  function tilt(amount: number) {
    goal.pitch = T.MathUtils.clamp(
      goal.pitch + amount,
      goal !== worldGoal ? -0.16 : options.focus ? -0.5 : 0.055,
      1.45,
    );
  }
  function reset() {
    spin = 0;
    if (goal !== worldGoal) {
      portrait.reset();
      goal = portrait.goal;
      return;
    }
    goal.scale = 1;
    goal.pitch = 0.37;
    goal.yaw = Math.round(pose.yaw / (2 * Math.PI)) * 2 * Math.PI;
  }
  function fit() {
    if (cam instanceof T.PerspectiveCamera) {
      const aspect = canvas.clientWidth / canvas.clientHeight;
      cam.aspect = aspect;
      const wide =
        aspect > 1.1 && !matchMedia("(max-aspect-ratio:11/10)").matches;
      cam.fov = T.MathUtils.radToDeg(
        2 * Math.atan(Math.max(wide ? 0.49 : 0.5, 0.488 / aspect)),
      );
      cam.clearViewOffset();
      if (wide && !tour)
        cam.setViewOffset(
          canvas.clientWidth,
          canvas.clientHeight,
          canvas.clientWidth * 0.163,
          0,
          canvas.clientWidth,
          canvas.clientHeight,
        );
    }
    cam.updateProjectionMatrix();
  }
  function frame(
    now: number,
    full = !!options.tour,
    tv = watching,
    index?: number,
    person?: T.Object3D,
    exploring = false,
  ) {
    const selected = index !== undefined && !!person;
    if (selected !== (active !== pose) || portrait.selected !== index) spin = 0;
    if (selected && portrait.progress === 0) {
      portrait.view = { yaw: 0, pitch: 0.115, scale: 1 };
      portrait.goal = { ...portrait.view };
    }
    active = selected ? portrait.view : pose;
    goal = selected ? portrait.goal : worldGoal;
    watching = tv;
    if (tour !== full) {
      tour = full;
      fit();
    }
    const dt = Math.min(50, Math.max(1, now - previous));
    previous = now;
    closeup = reduce
      ? Number(tv)
      : T.MathUtils.clamp(closeup + ((tv ? 1 : -1) * dt) / 580, 0, 1);
    if (tv) spin = 0;
    if (!fingers.size) {
      goal.yaw += spin * dt;
      spin *= Math.exp(-dt / 230);
    }
    const ease = reduce ? 1 : 1 - Math.exp(-dt / (fingers.size ? 22 : 92));
    for (const key of ["pitch", "yaw", "scale"] as const)
      active[key] += (goal[key] - active[key]) * ease;
    const arrival = T.MathUtils.clamp((arrivalEnd - now) / 1100, 0, 1);
    const easeIn = arrival * arrival * (3 - 2 * arrival);
    const { pitch, scale } = pose,
      yaw = pose.yaw - 0.138 * easeIn;
    const world = cam instanceof T.PerspectiveCamera;
    const wide =
      world &&
      cam.aspect > 1.1 &&
      !matchMedia("(max-aspect-ratio:11/10)").matches;
    const radius = world ? 15.8 + easeIn * 1.16 : 21,
      cy = world ? (tour ? 1.41 : wide ? 1.38 : 1.93) : 0;
    const elevation = world
      ? Math.max(0.055, pitch + easeIn * 0.064 - (wide ? 0.103 : 0.025))
      : pitch;
    cam.position.set(
      Math.sin(yaw) * Math.cos(elevation) * radius,
      cy + Math.sin(elevation) * radius,
      Math.cos(yaw) * Math.cos(elevation) * radius,
    );
    cam.lookAt(0, cy, 0);
    cam.zoom =
      scale *
      (!world && !options.focus
        ? 1 / (1 + Math.max(0, elevation - 0.4) * 0.74)
        : 1);
    if (cam instanceof T.PerspectiveCamera) {
      const k = tvProgress();
      cam.near = 0.1;
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const landscape = height <= 520 && width > height;
      const offsetX =
        (wide && !tour && !exploring ? 0.163 : 0) * (1 - k) +
        (landscape ? 0.19 : 0) * k;
      const offsetY = (landscape ? 0 : Math.min(0.145, 75 / height)) * k;
      if (offsetX || offsetY)
        cam.setViewOffset(
          width,
          height,
          width * offsetX,
          height * offsetY,
          width,
          height,
        );
      else if (cam.view?.enabled) cam.clearViewOffset();
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    if (world)
      portrait.frame(cam, canvas, pose, now, full, index, person, reduce);
  }
  const tvProgress = () => closeup * closeup * (3 - 2 * closeup);
  const gap = () => {
    const [a, b] = fingers.values();
    return a && b ? a.distanceTo(b) : 0;
  };
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    if (!fingers.size) {
      start = 0;
      spin = 0;
      sliding = false;
      lastMove = e.timeStamp;
    } else sliding = true;
    fingers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    const p = fingers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === "mouse")
        canvas.style.cursor = pick(e) ? "pointer" : "";
      return;
    }
    const d = gap(),
      deltaX = e.clientX - p.x,
      deltaY = e.clientY - p.y;
    p.set(e.clientX, e.clientY);
    if (watching) {
      start += Math.abs(deltaX) + Math.abs(deltaY);
      if (!sliding && start > 30 && Math.abs(deltaX) > Math.abs(deltaY)) {
        sliding = true;
        onTap(deltaX < 0 ? "tvNext" : "tvPrev");
      }
      return;
    }
    if (fingers.size >= 2) {
      if (d > 8) zoom(gap() / d);
      spin = 0;
      return;
    }
    start += Math.hypot(deltaX, deltaY);
    if (start < 5) return;
    sliding = true;
    const mouse = e.pointerType === "mouse";
    const dx = mouse
      ? (-deltaX * 2 * Math.PI) /
        Math.max(1150, canvas.clientWidth) /
        Math.max(1, goal.scale)
      : (-deltaX * Math.PI * 1.55) /
        Math.max(320, Math.min(canvas.clientWidth, 780));
    goal.yaw += dx;
    tilt(
      deltaY *
        (mouse
          ? 2.2 / Math.max(620, canvas.clientHeight) / Math.max(1, goal.scale)
          : 0.005),
    );
    spin =
      reduce || mouse
        ? 0
        : T.MathUtils.clamp(
            dx / Math.max(10, e.timeStamp - lastMove),
            -0.004,
            0.004,
          );
    lastMove = e.timeStamp;
  };
  canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId);
    spin = 0;
    sliding = true;
  };
  canvas.onlostpointercapture = (e) => fingers.delete(e.pointerId);
  function pick(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ),
      cam,
    );
    return ray.intersectObjects(hit, false).find(({ object }) => {
      if (tour && !object.userData.id?.startsWith("family")) return false;
      if (watching && !object.userData.id?.startsWith("tv")) return false;
      for (let p: T.Object3D | null = object; p; p = p.parent)
        if (!p.visible) return false;
      return true;
    })?.object.userData.id as string | undefined;
  }
  canvas.onpointerup = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (e.timeStamp - lastMove > 75) spin = 0;
    if (sliding || fingers.size || options.focus || (watching && start >= 12))
      return;
    const id = pick(e);
    if (id) onTap(id);
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (!watching)
      zoom(
        Math.exp(
          -T.MathUtils.clamp(
            e.deltaY *
              (e.deltaMode === 1
                ? 16
                : e.deltaMode === 2
                  ? canvas.clientHeight
                  : 1),
            -150,
            150,
          ) * 0.0013,
        ),
      );
  };
  canvas.ondblclick = () => {
    if (!watching) reset();
  };
  canvas.onkeydown = (e) => {
    if (watching) return;
    const fn: Record<string, () => unknown> = {
      ArrowRight: () => turn(0.36),
      ArrowLeft: () => turn(-0.36),
      ArrowUp: () => tilt(0.15),
      ArrowDown: () => tilt(-0.15),
      "+": () => zoom(1.2),
      "-": () => zoom(1 / 1.2),
      Home: reset,
    };
    if (fn[e.key]) {
      e.preventDefault();
      fn[e.key]();
    }
  };
  return {
    moving: () =>
      fingers.size > 0 ||
      Math.abs(active.yaw - goal.yaw) +
        Math.abs(active.pitch - goal.pitch) +
        Math.abs(active.scale - goal.scale) >
        0.001,
    tvProgress,
    portrait,
    controls: { reset, turn, zoom, activate: onTap },
    fit,
    frame,
    dispose: () => {
      canvas.style.cursor = "";
      canvas.onpointercancel =
        canvas.onpointerup =
        canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onlostpointercapture =
        canvas.onwheel =
        canvas.ondblclick =
        canvas.onkeydown =
          null;
    },
  };
}
