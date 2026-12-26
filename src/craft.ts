import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { texture } from "./art";

export type Paint = string | T.Material;
export type Point = [number, number, number];
export const pi = Math.PI,
  honey = "#ecac4b",
  wood = "#69351e",
  ivory = "#fff2cb",
  teal = "#117773",
  red = "#b32e24";
const up = new T.Vector3(0, 1, 0);
export function group(o: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  o.add(g);
  return g;
}
export function fabric(
  size: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const map = new T.CanvasTexture(texture(size, size, draw));
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  return new T.MeshLambertMaterial({ map });
}
// Batch repeated shapes in the local coordinates of each moving joint.
export function workshop(hit: T.Mesh[]) {
  const shapes = {
    block: new T.BoxGeometry(),
    soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.105),
    oval: new T.SphereGeometry(1, 16, 11),
    bead: new T.SphereGeometry(1, 9, 6),
    rod: new T.CylinderGeometry(1, 1, 1, 12),
    cone: new T.CylinderGeometry(0.01, 1, 1, 10),
    pot: new T.CylinderGeometry(0.72, 1, 1, 18),
    ring: new T.TorusGeometry(1, 0.105, 6, 28),
    flag: new T.CylinderGeometry(1, 1, 1, 3),
    metal: new T.CylinderGeometry(1, 1, 1, 24),
  };
  const clay = new T.MeshLambertMaterial(),
    hidden = new T.MeshBasicMaterial({ visible: false });
  const batches = new Map<
    T.Object3D,
    Map<
      string,
      { geom: T.BufferGeometry; mat: T.Material; parts: [T.Matrix4, T.Color][] }
    >
  >();
  const unit = new T.Object3D();
  const shade = fabric(64, (c) => {
    const grad = c.createRadialGradient(32, 32, 1, 32, 32, 32);
    grad.addColorStop(0, "#351202c7");
    grad.addColorStop(0.55, "#541e0d65");
    grad.addColorStop(1, "#350a0100");
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
  });
  shade.transparent = true;
  shade.depthWrite = false;
  const contact = new T.PlaneGeometry(1, 1);
  function put(
    parent: T.Object3D,
    shape: keyof typeof shapes | T.BufferGeometry,
    p: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx: number | T.Quaternion = 0,
    ry = 0,
    rz = 0,
  ) {
    const mat = typeof p === "string" ? clay : p,
      geom = typeof shape === "string" ? shapes[shape] : shape;
    const key = geom.id + "-" + mat.id;
    if (!batches.has(parent)) batches.set(parent, new Map());
    const batch = batches.get(parent)!;
    if (!batch.has(key)) batch.set(key, { geom, mat, parts: [] });
    unit.position.set(x, y, z);
    unit.scale.set(w, h, d);
    if (typeof rx === "number") unit.rotation.set(rx, ry, rz, "YXZ");
    else unit.quaternion.copy(rx);
    unit.updateMatrix();
    batch
      .get(key)!
      .parts.push([
        unit.matrix.clone(),
        new T.Color(typeof p === "string" ? p : "white"),
      ]);
  }
  function finish() {
    for (const [parent, sets] of batches)
      for (const { geom, mat, parts } of sets.values()) {
        const mesh = new T.InstancedMesh(geom, mat, parts.length);
        parts.forEach(([matrix, color], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, color);
        });
        mesh.castShadow =
          mat !== shade && !(mat instanceof T.MeshBasicMaterial);
        mesh.receiveShadow = true;
        parent.add(mesh);
      }
    batches.clear();
  }
  function target(
    parent: T.Object3D,
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(shapes.block, hidden);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.userData.id = id;
    parent.add(m);
    hit.push(m);
    return m;
  }
  function shadow(
    o: T.Object3D,
    x: number,
    z: number,
    w: number,
    d: number,
    y = 0.036,
  ) {
    put(o, contact, shade, x, y, z, w, d, 1, -pi / 2);
  }
  function box(
    o: T.Object3D,
    p: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) {
    put(o, "block", p, x, y, z, w, h, d, rx, ry, rz);
  }
  function ball(
    o: T.Object3D,
    p: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    rz = 0,
    rx = 0,
  ) {
    put(o, w < 0.13 ? "bead" : "oval", p, x, y, z, w, h, d, rx, 0, rz);
  }
  function rod(
    o: T.Object3D,
    p: Paint,
    a: Point,
    b: Point,
    r: number,
    shape: "rod" | "cone" | "pot" | "block" = "rod",
  ) {
    const v = new T.Vector3(...a),
      u = new T.Vector3(...b).sub(v),
      len = u.length();
    v.addScaledVector(u, 0.5);
    put(
      o,
      shape,
      p,
      v.x,
      v.y,
      v.z,
      r,
      len,
      r,
      new T.Quaternion().setFromUnitVectors(up, u.normalize()),
    );
  }
  function line(o: T.Object3D, p: Paint, pts: Point[], r: number) {
    for (let i = 1; i < pts.length; i++) rod(o, p, pts[i - 1], pts[i], r);
  }
  return { put, box, ball, rod, line, shadow, target, finish };
}
export type Tools = ReturnType<typeof workshop>;
