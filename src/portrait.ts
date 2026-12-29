import * as T from "three";
import type { View } from "./orbit";

const smooth = (n: number) => n * n * (3 - 2 * n);
const shortest = (angle: number) =>
  Math.atan2(Math.sin(angle), Math.cos(angle));
const initial = (): View => ({ yaw: 0, pitch: 0.115, scale: 1 });

// Keep the orbit independent of the courtyard and of replaceable outfit meshes.
export class Portrait {
  view = initial();
  goal = initial();
  selected: number | undefined;
  private depth = 0;
  private layout = 0;
  private point = new T.Vector3();
  private parentOrigin = new T.Vector3();
  private destination = new T.Vector3();
  private size = 1;
  private facing = 0;
  private previous = 0;
  private lastTurn = 0;
  private until = 0;
  get progress() {
    return smooth(this.depth);
  }
  get moving() {
    return performance.now() < this.until;
  }
  reset() {
    this.goal = initial();
    this.goal.yaw = this.view.yaw + shortest(-this.view.yaw);
  }
  frame(
    cam: T.PerspectiveCamera,
    canvas: HTMLCanvasElement,
    room: View,
    now: number,
    editing: boolean,
    index: number | undefined,
    person: T.Object3D | undefined,
    reduced: boolean,
  ) {
    const elapsed = Math.min(80, Math.max(0, now - this.previous));
    this.previous = now;
    const focus = index !== undefined && !!person;
    const enter = focus && this.depth === 0;

    if (
      this.selected !== index ||
      (editing ? this.layout < 1 : this.layout > 0)
    )
      this.until = now + 720;
    this.selected = index;
    const approach = (value: number, target: boolean, duration: number) =>
      reduced
        ? Number(target)
        : T.MathUtils.clamp(
            value + ((target ? 1 : -1) * elapsed) / duration,
            0,
            1,
          );
    this.layout = approach(this.layout, editing, 450);
    this.depth = approach(this.depth, focus, 620);
    if (!this.layout && !this.depth) return;
    const k = this.progress,
      l = smooth(this.layout);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const stacked = matchMedia("(max-aspect-ratio:11/10)").matches;
    const fraction = stacked ? Math.min(1, (innerHeight * 0.38) / h) : 1;
    const fov = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
    const dist = cam.position.distanceTo(
      this.point.set(0, editing ? 1.41 : cam.aspect > 1.1 ? 1.38 : 1.93, 0),
    );
    const bearing = Math.atan2(cam.position.x, cam.position.z);
    const tilt = Math.asin(
      T.MathUtils.clamp((cam.position.y - this.point.y) / dist, -1, 1),
    );
    this.point.y = T.MathUtils.lerp(cam.aspect > 1.1 ? 1.38 : 1.93, 1.41, l);
    if (focus) {
      person.getWorldPosition(this.destination);
      const scale = person.scale.x;
      // Ignore breathing and greetings when tracking the seat.
      this.destination.y =
        person.parent!.getWorldPosition(this.parentOrigin).y +
        0.62 +
        scale * 1.92;
      const follow = enter || reduced ? 1 : 1 - Math.exp(-elapsed / 120);

      this.center.lerp(this.destination, follow);
      this.size = T.MathUtils.lerp(this.size, scale, follow);
      this.facing = T.MathUtils.lerp(this.facing, person.rotation.y, follow);
    }
    const yaw = this.facing + this.view.yaw;
    if (k === 1 || enter) this.lastTurn = shortest(yaw - bearing);
    else this.lastTurn += shortest(yaw - bearing - this.lastTurn);
    const angle = bearing + k * this.lastTurn;
    const pitch = T.MathUtils.lerp(tilt, this.view.pitch, k);
    this.point.lerp(this.center, k);
    const radius = T.MathUtils.lerp(dist, 5.84 * this.size, k);
    cam.position
      .setFromSphericalCoords(radius, Math.PI / 2 - pitch, angle)
      .add(this.point);
    cam.lookAt(this.point);
    const groupZoom =
      Math.min(fraction * 1.15, stacked ? 1 : 0.84) * room.scale;
    const portraitZoom =
      this.view.scale *
      (stacked ? 1.82 : 2) *
      fov *
      Math.min(fraction, cam.aspect * (stacked ? 1 : 0.52));
    cam.zoom = T.MathUtils.lerp(
      T.MathUtils.lerp(cam.zoom, groupZoom, l),
      portraitZoom,
      k,
    );
    const ox = T.MathUtils.lerp(
      cam.aspect > 1.1 ? 0.163 : 0,
      stacked ? 0 : -0.24,
      l,
    );
    // Leave room for the live roof sign above the family on portrait tablets.
    const signMargin = stacked
      ? 0.045 * T.MathUtils.smoothstep(w, 440, 720)
      : 0;
    const oy =
      ((1 - fraction) * 0.5 - signMargin * (1 - k)) * l -
      (stacked ? Math.min(23 / h, 0.06) : 0) * k;
    cam.setViewOffset(w, h, w * ox, h * oy, w, h);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  private center = new T.Vector3();
}
const cameras = new WeakMap<HTMLCanvasElement, Portrait>();
export function portraitFor(canvas: HTMLCanvasElement) {
  let camera = cameras.get(canvas);
  if (!camera) {
    camera = new Portrait();
    cameras.set(canvas, camera);
  }
  return camera;
}
