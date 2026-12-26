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
  function focus(camera: T.Camera, k: number) {
    if (k <= 0 || !(camera instanceof T.PerspectiveCamera)) return;
    // Fit the set in portrait and landscape without clipping the controls.
    const aspect = camera.aspect;
    const side = matchMedia(
      "(max-height:520px) and (orientation:landscape)",
    ).matches;
    tv.localToWorld(center.set(0, 1.55, 0.73));
    tv.localToWorld(from.set(1.08, 2.45, 6.66));
    cameraGoal.position.copy(from);
    cameraGoal.lookAt(center);
    const height = Math.max(side ? 4.05 : 4.68, (side ? 4.96 : 3.06) / aspect);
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
    focus,
    dispose() {
      alive = false;
      if (request) request.onload = request.onerror = null;
    },
  };
}
