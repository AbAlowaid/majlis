import * as T from "three";
import { config as C } from "../config";

// The poster is painted onto the curved glass in the existing WebGL scene.
// No iframe, video decoder or thumbnail request before the TV is selected.
export function receiver(
  tv: T.Group,
  screen: HTMLCanvasElement,
  map: T.CanvasTexture,
) {
  const ctx = screen.getContext("2d")!;
  const still = document.createElement("canvas");
  still.width = screen.width;
  still.height = screen.height;
  still.getContext("2d")!.drawImage(screen, 0, 0);
  let request: HTMLImageElement | undefined;
  let active = "",
    alive = true;
  const cameraGoal = new T.PerspectiveCamera();
  const center = new T.Vector3();
  const from = new T.Vector3();
  const W = 640,
    H = 512;
  function broadcast(channel: number, clip: number, on: boolean) {
    const show = C.television[channel],
      id = on ? show.clips[clip].id : "";
    if (active === id) return;
    active = id;
    if (request) request.onload = request.onerror = null;
    if (screen.width !== (on ? W : still.width)) {
      map.dispose();
      screen.width = on ? W : still.width;
      screen.height = on ? H : still.height;
    }
    if (!on) {
      ctx.drawImage(still, 0, 0);
      map.needsUpdate = true;
      return;
    }
    const draw = (image?: HTMLImageElement) => {
      if (!alive || active !== id) return;
      ctx.fillStyle = "#111e20";
      ctx.fillRect(0, 0, W, H);
      if (image) ctx.drawImage(image, 0, 65, W, 360);
      else ctx.drawImage(still, 0, 65, W, 360);
      ctx.fillStyle = "#a0f2ba";
      ctx.textAlign = "left";
      ctx.direction = "ltr";
      ctx.font = "bold 34px monospace";
      ctx.fillText("CH " + String(channel + 1).padStart(2, "0"), 42, 48);
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText(show.name, 595, 47, 380);
      ctx.fillStyle = "rgba(0,0,0,.13)";
      for (let j = 0; j < H; j += 5) ctx.fillRect(0, j, W, 1.4);
      const shade = ctx.createRadialGradient(270, 158, 30, 320, 241, 411);
      shade.addColorStop(0, "#fff8da14");
      shade.addColorStop(0.76, "#04292b09");
      shade.addColorStop(1, "#08161399");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#0a1219b5";
      ctx.beginPath();
      ctx.arc(320, 245, 50, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(307, 220);
      ctx.lineTo(347, 245);
      ctx.lineTo(307, 270);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.font = "bold 33px sans-serif";
      ctx.fillStyle = "#fff5de";
      ctx.fillText(show.clips[clip].title, W / 2, 473, 523);
      map.needsUpdate = true;
    };
    draw();
    const image = new Image();
    request = image;
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";
    image.onload = () => draw(image);
    image.src = "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg";
  }
  // Convert local player pixels to the physical glass, then through the same
  // camera and viewport as WebGL. Keeping the iframe in place preserves playback.
  const plane = new T.Matrix4().makeScale(1.65 / 360, -1.32 / 288, 1);
  plane.setPosition(-0.24 - 1.65 / 2, 1.49 + 1.32 / 2, 0.971);
  const pixels = new T.Matrix4(),
    localEye = new T.Vector3();
  function project(
    camera: T.Camera,
    display: HTMLDivElement,
    width: number,
    height: number,
  ) {
    tv.worldToLocal(localEye.copy(camera.position));
    center.set(-0.24, 1.49, 0.971).applyMatrix4(tv.matrixWorld).project(camera);
    const dock =
      localEye.z <= 0.971 ||
      Math.abs(center.x) > 0.98 ||
      Math.abs(center.y) > 0.98 ||
      center.z > 1;
    if (display.classList.contains("docked") !== dock)
      display.classList.toggle("docked", dock);
    if (dock) {
      return;
    }
    pixels
      .set(
        width / 2,
        0,
        0,
        width / 2,
        0,
        -height / 2,
        0,
        height / 2,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
      )
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(tv.matrixWorld)
      .multiply(plane);
    const e = pixels.elements;
    if (e[15] <= 0) {
      return;
    }
    pixels.multiplyScalar(1 / e[15]);
    e[10] = 1;
    display.style.transform = "matrix3d(" + e.join(",") + ")";
    display.style.visibility = "visible";
  }
  let tuning = 0;
  function focus(camera: T.Camera, k: number, on: boolean) {
    if (k <= 0 || !(camera instanceof T.PerspectiveCamera)) return;
    const goal = Number(on);
    tuning = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? goal
      : T.MathUtils.lerp(tuning, goal, 0.32);
    if (Math.abs(goal - tuning) < 0.001) tuning = goal;
    // Fit the set in portrait and landscape without clipping the controls.
    const aspect = camera.aspect;
    const side = matchMedia(
      "(max-height:520px) and (orientation:landscape)",
    ).matches;
    const z = tuning;
    const aim = side ? 0 : -0.05 * z;
    tv.localToWorld(center.set(aim, 1.55 - 0.06 * z, 0.73 + 0.241 * z));
    tv.localToWorld(from.set(1.08 * (1 - z) + aim, 2.45 - 0.96 * z, 6.66));
    cameraGoal.position.copy(from);
    cameraGoal.lookAt(center);
    const normal = Math.max(side ? 4.05 : 4.68, (side ? 4.96 : 3.06) / aspect);
    const full = Math.max(side ? 2.42 : 3.15, (side ? 4.3 : 2.56) / aspect);
    const height = T.MathUtils.lerp(normal, full, z);
    const zoom =
      (from.distanceTo(center) *
        2 *
        Math.tan(T.MathUtils.degToRad(camera.fov / 2))) /
      height;
    camera.position.lerp(from, k);
    camera.quaternion.slerp(cameraGoal.quaternion, k);
    camera.zoom = T.MathUtils.lerp(camera.zoom, zoom, k);
    camera.near = T.MathUtils.lerp(0.1, from.distanceTo(center) - 2.15, k);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  return {
    broadcast,
    project,
    focus,
    dispose() {
      alive = false;
      if (request) request.onload = request.onerror = null;
    },
  };
}
