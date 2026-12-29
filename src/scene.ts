import { orbit, type Controls, type View } from "./orbit";
import { courtyard } from "./courtyard";
import { sound } from "./sound";
import { perfumeModel } from "./bottle";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  config as C,
  platinumAt,
  type Look,
  type Gift,
  type Wrap,
} from "../config";
import { printBox, texture, mark, tag, positions, tableFull } from "./art";

// A new fabric, bottle or ribbon rebuilds its meshes, not the animation clocks.
const clocks = new WeakMap<
  HTMLCanvasElement,
  {
    world: number;
    pack: number;
    lid: number;
    last: number;
    door: boolean;
    bright: boolean;
    smoking: number;
  }
>();
export type StageData = {
  exploring: boolean;
  roomName: string;
  period?: number;
  creating?: boolean;
  member?: number;
  qualified?: number;
  station: number | null;
  channel: number;
  watching: boolean;
  powered: boolean;
  quiet: boolean;
  clip: number;
  interact: (name: string) => void;
  paused?: boolean;
  capture?: (image: HTMLCanvasElement | null) => void;
  revealId?: string;
  leave?: () => void;
  gifts: Gift[];
  look: Look;
  open: boolean;
  focus?: Wrap & { bottle: number; perfume: number };
  motion?: string;
  select: (id: string) => void;
};
const gold = "#e5a344",
  bronze = "#984016",
  dark = "#351122";
function build(scene: T.Scene, data: StageData) {
  const table = new T.Group();
  scene.add(table);
  const cache = new Map<string, T.Material>(),
    shapes = new Map<string, T.BufferGeometry>();
  function geo(key: string, fn: () => T.BufferGeometry) {
    if (!shapes.has(key)) shapes.set(key, fn());
    return shapes.get(key)!;
  }
  function mat(color: string, shine = false, draw?: () => HTMLCanvasElement) {
    const key = color + (shine ? "+" : "");
    if (!cache.has(key)) {
      const map = draw ? new T.CanvasTexture(draw()) : null;
      if (map) {
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 2;
      }
      cache.set(
        key,
        new T.MeshPhongMaterial({
          color: map ? "white" : color,
          map,
          specular: shine ? "#ffedac" : "#42212a",
          shininess: shine ? 35 : 18,
        }),
      );
    }
    return cache.get(key)!;
  }
  type Paint = string | T.Material;
  function add(
    o: T.Object3D,
    g: T.BufferGeometry,
    m: Paint,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(g, typeof m === "string" ? mat(m, m === gold) : m);
    mesh.position.set(x, y, z);
    o.add(mesh);
    return mesh;
  }
  function box(
    o: T.Object3D,
    m: Paint,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0.025,
  ) {
    return add(
      o,
      geo("b" + [w, h, d, r], () =>
        r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      ),
      m,
      x,
      y,
      z,
    );
  }
  function lathe(
    o: T.Object3D,
    m: Paint,
    pts: number[][],
    x = 0,
    y = 0,
    z = 0,
    segments = 36,
  ) {
    return add(
      o,
      geo(
        "l" + [pts, segments],
        () =>
          new T.LatheGeometry(
            pts.map(([r, h]) => new T.Vector2(r, h)),
            segments,
          ),
      ),
      m,
      x,
      y,
      z,
    );
  }
  function cyl(
    o: T.Object3D,
    m: Paint,
    r: number,
    h: number,
    x: number,
    y: number,
    z: number,
    n = 48,
  ) {
    return add(
      o,
      geo("c" + [r, h, n], () => new T.CylinderGeometry(r, r, h, n)),
      m,
      x,
      y,
      z,
    );
  }
  function orb(
    o: T.Object3D,
    m: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    const b = add(
      o,
      geo("s", () => new T.SphereGeometry(1, 24, 16)),
      m,
      x,
      y,
      z,
    );
    b.scale.set(w, h, d);
    return b;
  }
  function tube(o: T.Object3D, m: Paint, pts: number[][], r: number) {
    return add(
      o,
      geo(
        "t" + [pts, r],
        () =>
          new T.TubeGeometry(
            new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
            24,
            r,
            8,
            false,
          ),
      ),
      m,
      0,
      0,
      0,
    );
  }
  function plane(
    o: T.Object3D,
    m: Paint,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) {
    return add(
      o,
      geo("p" + [w, h], () => new T.PlaneGeometry(w, h)),
      m,
      x,
      y,
      z,
    );
  }
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function shadow(
    o: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
  ) {
    const m = mat("shadow", false, () =>
      texture(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 14, 64, 64, 64);
        g.addColorStop(0, "#110511ee");
        g.addColorStop(1, "#15010a00");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }),
    );
    m.transparent = true;
    m.depthWrite = false;
    plane(o, m, w, d, x, y, z).rotation.x = -Math.PI / 2;
  }
  function burner(o: T.Object3D, x: number, z: number) {
    const b = group(o, x, 0, z);
    shadow(b, 0, 0.006, 0, 1.6, 1.4);
    lathe(
      b,
      gold,
      [
        [0, 0],
        [0.4, 0],
        [0.41, 0.08],
        [0.32, 0.14],
        [0.3, 0.27],
        [0.15, 0.5],
        [0.17, 0.62],
        [0.42, 0.87],
        [0.44, 1.04],
        [0.39, 1.05],
        [0, 0.9],
      ],
      0,
      0,
      0,
      8,
    );
    cyl(b, dark, 0.39, 0.14, 0, 0.91, 0, 8);
    cyl(b, "#ff6321", 0.32, 0.03, 0, 1.02, 0);
    for (let j = 0; j < 8; j++)
      orb(
        b,
        gold,
        0.368 * Math.cos(j * 0.785),
        0.92,
        0.368 * Math.sin(j * 0.785),
        0.059,
      );
    return b;
  }
  function accessory(o: T.Object3D, i: number) {
    const a = group(o, 0.63, 0.14, 0.84);
    a.scale.setScalar(0.42);
    if (i === 1) burner(a, 0, 0);
    if (i === 2)
      for (let j = 0; j < 17; j++)
        orb(
          a,
          j % 4 ? gold : "#6c1830",
          0.42 * Math.cos(j * 0.37),
          0.63 + 0.61 * Math.sin(j * 0.37),
          0,
          0.095,
        );
    if (i === 3) {
      lathe(a, gold, [
        [0, 0],
        [0.38, 0],
        [0.39, 0.42],
        [0.19, 0.74],
        [0.32, 0.96],
        [0.32, 1.04],
        [0.08, 1.28],
        [0, 1.4],
      ]);
      tube(
        a,
        gold,
        [
          [0.24, 0.53, 0],
          [0.54, 0.72, 0],
          [0.76, 1.23, 0],
        ],
        0.07,
      );
      tube(
        a,
        gold,
        [
          [-0.26, 0.42, 0],
          [-0.6, 0.68, 0],
          [-0.27, 1, 0],
        ],
        0.07,
      );
    }
    if (i === 4) {
      tube(
        a,
        "#577139",
        [
          [0, 0, 0],
          [-0.16, 0.5, 0],
          [0, 1, 0],
        ],
        0.05,
      );
      for (let j = 0; j < 8; j++)
        orb(
          a,
          "#de2646",
          0.22 * Math.cos(j * 0.79),
          1 + 0.22 * Math.sin(j * 0.79),
          0,
          0.25,
        );
      orb(a, "#9a1134", 0, 1, 0.15, 0.22);
    }
  }
  function parcel(o: T.Object3D, g: Wrap) {
    const pattern = mat("city" + g.city, false, () => printBox(g.city));
    if (data.focus) {
      // Recessed velvet insert with four separate walls for the reveal.
      for (const side of [-1, 1]) {
        box(o, pattern, 1.68, 1.13, 0.065, 0, 0.58, side * 0.655, 0.025);
        box(o, pattern, 0.065, 1.13, 1.28, side * 0.805, 0.58, 0, 0.02);
        box(o, gold, 1.68, 0.021, 0.065, 0, 1.14, side * 0.655);
        box(o, gold, 0.065, 0.021, 1.28, side * 0.805, 1.14, 0);
      }
      box(o, dark, 1.56, 0.95, 1.27, 0, 0.49, 0, 0.03);
      box(o, "#dbae72", 1.34, 0.025, 1.08, 0, 0.969, 0, 0.009);
      box(o, "#3b2221", 1.27, 0.027, 1.015, 0, 0.973, 0, 0.009);
    } else box(o, pattern, 1.68, 1.16, 1.38, 0, 0.59, 0, 0.055);
    box(o, gold, 1.69, 0.035, 1.39, 0, 0.065, 0);
    const lid = group(o, 0, 1.15);
    box(lid, dark, 1.71, 0.08, 1.405, 0, -0.052, 0);
    box(lid, mat(C.boxes[g.city]), 1.78, 0.28, 1.48, 0, 0.105, 0, 0.046);
    box(lid, gold, 1.788, 0.037, 1.49, 0, 0.005, 0);
    box(lid, pattern, 1.74, 0.018, 1.415, 0, 0.246, 0);
    if (g.ribbon) {
      const ribbon = mat(C.silk[g.ribbon], true);
      for (const s of [-1, 1]) {
        box(o, ribbon, 0.21, 1.12, 0.025, -0.42, 0.57, s * 0.695);
        box(lid, ribbon, 0.23, 0.29, 0.028, -0.42, 0.11, s * 0.747);
        box(o, ribbon, 0.022, 1.12, 0.21, 0.844 * s, 0.57, 0);
        box(lid, ribbon, 0.021, 0.29, 0.21, 0.89 * s, 0.11, 0);
        const loop = tube(
          lid,
          ribbon,
          [
            [0, 0, 0],
            [s * 0.22, 0.27, -0.03],
            [s * 0.52, 0.3, 0],
            [s * 0.55, 0.14, 0.05],
            [s * 0.3, 0.048, 0.07],
            [0, 0, 0.04],
          ],
          0.051,
        );
        loop.position.set(-0.25, 0.33, 0.04);
        loop.scale.z = 2.15;
        loop.rotation.y = s * -0.22;
        const tail = box(
          lid,
          ribbon,
          0.15,
          0.022,
          0.68,
          -0.25 + s * 0.24,
          0.318,
          0.35,
          0.008,
        );
        tail.rotation.y = s * 0.58;
      }
      box(lid, ribbon, 1.8, 0.035, 0.23, 0, 0.27, 0);
      box(lid, ribbon, 0.23, 0.035, 1.51, -0.42, 0.28, 0);
      orb(lid, ribbon, -0.25, 0.4, 0.13, 0.147, 0.13, 0.14);
    }
    const card = plane(
      lid,
      mat("card" + g.card, false, () => tag(g)),
      0.65,
      0.34,
      0.38,
      -0.024,
      0.78,
    );
    card.rotation.z = -0.14;
    tube(
      lid,
      gold,
      [
        [0.11, 0.28, 0.2],
        [0.23, 0.29, 0.735],
        [0.36, 0.108, 0.787],
      ],
      0.011,
    );
    accessory(o, g.extra);
    shadow(o, 0, 0.014, 0, 3.2, 2.8);
    return lid;
  }
  function person(l: Look) {
    if (l.avatar === 4) return;
    const child = l.avatar > 1,
      female = l.avatar % 2 === 1;
    const a = data.creating
      ? group(table, 0, 0.04, -3.29)
      : group(table, 0, -0.79, -6.57);
    a.scale.setScalar((child ? 0.73 : 0.88) * (data.creating ? 1 : 1.62));
    const cloth = C.outfits[l.outfit],
      skin = "#cf845b";
    lathe(a, cloth, [
      [0, 0],
      [0.89, 0],
      [0.71, 0.78],
      [0.61, 1.08],
      [0.3, 1.23],
      [0, 1.25],
    ]);
    for (const side of [-1, 1]) {
      orb(a, cloth, side * 0.6, 0.66, 0.22, 0.24, 0.52, 0.25).rotation.z =
        side * 0.33;
      orb(a, skin, side * 0.59, 0.52, 0.44, 0.16);
      orb(
        a,
        female ? cloth : "#fff5df",
        side * 0.48,
        1.56,
        -0.07,
        0.26,
        0.73,
        0.5,
      );
    }
    orb(a, female ? cloth : "#fff5df", 0, 1.86, 0, 0.75, 0.76, 0.62);
    orb(a, skin, 0, 1.79, 0.16, 0.61, 0.59, 0.57);
    for (const x of [-0.23, 0.23]) {
      orb(a, dark, x, 1.85, 0.689, 0.055, 0.087, 0.04);
      orb(a, "#fff", x + 0.017, 1.89, 0.721, 0.016);
      orb(a, dark, x, 2.02, 0.649, 0.103, 0.026, 0.027);
    }
    if (!female) orb(a, "#23131a", 0, 2.36, 0, 0.675, 0.12, 0.585);
    if (l.avatar === 0 && l.hair === 2)
      orb(a, dark, 0, 1.42, 0.4, 0.49, 0.29, 0.26);
    if (l.avatar === 0 && l.hair)
      for (const s of [-1, 1])
        orb(a, dark, s * 0.102, 1.61, 0.715, 0.133, 0.052, 0.044).rotation.z =
          s * -0.28;
    tube(
      a,
      "#843226",
      [
        [-0.13, 1.54, 0.687],
        [0, 1.49, 0.68],
        [0.13, 1.54, 0.687],
      ],
      0.022,
    );
  }
  let glow: T.Sprite | undefined;
  const smoke: T.Sprite[] = [],
    water: T.Mesh[] = [];
  let arrival: T.Group | undefined, fountain: T.Group | undefined;
  let lid: T.Group | undefined, flask: T.Group | undefined;
  const hit: T.Mesh[] = [];
  const focus = data.focus;
  if (focus) {
    lid = parcel(table, focus);
    flask = perfumeModel(C.perfumes[focus.perfume], focus.bottle);
    table.add(flask);
  } else {
    const n = Math.min(data.gifts.length, tableFull);
    // Oval turned wood and brass table
    const base = group(table);

    base.scale.z = 0.79;
    lathe(
      base,
      "#571e15",
      [
        [0, -1.5],
        [3.88, -1.5],
        [3.98, -1.3],
        [3.8, -1],
        [4.25, -0.87],
        [4.48, -0.4],
        [4.69, -0.29],
        [4.7, -0.04],
        [0, -0.04],
      ],
      0,
      0,
      0,
      96,
    );
    for (const [y, r, h] of [
      [-0.09, 4.73, 0.08],
      [-0.25, 4.69, 0.038],
      [-0.86, 4.31, 0.058],
      [-1.3, 4, 0.09],
    ])
      cyl(base, gold, r, h, 0, y, 0, 96);
    const wood = mat("teak", false, () =>
      texture(1024, 1024, (c) => {
        c.translate(512, 512);
        const g = c.createRadialGradient(0, -220, 10, 0, 0, 541);
        g.addColorStop(0, "#bc6432");
        g.addColorStop(1, "#521a12");
        c.fillStyle = g;
        c.fillRect(-512, -512, 1024, 1024);
        if (mark.naturalWidth) {
          const inlay = texture(384, 384, (ctx) => {
            ctx.drawImage(mark, 0, 0, 384, 384);
            ctx.globalCompositeOperation = "source-in";
            const gold = ctx.createLinearGradient(0, 0, 0, 384);
            gold.addColorStop(0, "#f7bb60");
            gold.addColorStop(0.48, "#ffe5aa");
            gold.addColorStop(1, "#c7883b");
            ctx.fillStyle = gold;
            ctx.fillRect(0, 0, 384, 384);
          });
          c.save();
          c.scale(1, 1.26);
          c.shadowColor = "#3c160e";
          c.shadowOffsetY = 4;
          c.drawImage(inlay, -194, -194, 388, 388);
          c.restore();
        }
        c.strokeStyle = "#efb062";
        for (const r of [355, 395, 410, 476, 489, 503]) {
          c.lineWidth = r === 489 ? 7 : 2;
          c.beginPath();
          c.arc(0, 0, r, 0, 7);
          c.stroke();
        }
        for (let j = 0; j < 72; j++) {
          c.rotate(Math.PI / 36);
          c.stroke(
            new Path2D(
              "M0 416L19 441L0 470L-19 441ZM0 430L9 441L0 455L-9 441Z",
            ),
          );
        }
      }),
    );
    const top = add(
      base,
      geo("top", () => new T.CircleGeometry(4.7, 96)),
      wood,
      0,
      0,
      0,
    );
    top.rotation.x = -Math.PI / 2;
    person(data.look);
    const x = -3.82;
    burner(table, x, 0);
    const puff = new T.SpriteMaterial({
      map: new T.CanvasTexture(
        texture(64, 64, (c) => {
          const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
          g.addColorStop(0, "#ffefd2");
          g.addColorStop(1, "#ffefda00");
          c.fillStyle = g;
          c.fillRect(0, 0, 64, 64);
        }),
      ),
      transparent: true,
      depthWrite: false,
    });
    for (let j = 0; j < 13; j++) {
      const s = new T.Sprite(puff.clone());
      table.add(s);
      smoke.push(s);
    }
    puff.dispose();
    const light = group(table, 3.84, 0, 0);
    glow = new T.Sprite(
      new T.SpriteMaterial({
        map: new T.CanvasTexture(
          texture(128, 128, (c) => {
            const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
            g.addColorStop(0, "#ffdc77");
            g.addColorStop(0.32, "#ff930a70");
            g.addColorStop(1, "#ff9a0000");
            c.fillStyle = g;
            c.fillRect(0, 0, 128, 128);
          }),
        ),
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: data.open ? 0.94 : 0.48,
        depthWrite: false,
      }),
    );
    glow.position.set(0, 0.65, 0.4);
    glow.scale.setScalar(data.open ? 3.1 : 2);
    light.add(glow);
    shadow(light, 0, 0.02, 0, 1.62, 1.2);
    lathe(
      light,
      gold,
      [
        [0, 0],
        [0.39, 0],
        [0.42, 0.1],
        [0.32, 0.23],
        [0.32, 0.97],
        [0.38, 1],
        [0.37, 1.07],
        [0.12, 1.32],
        [0.07, 1.45],
        [0, 1.46],
      ],
      0,
      0,
      0,
      8,
    );
    cyl(
      light,
      new T.MeshBasicMaterial({ color: data.open ? "#fffdda" : "#ffb436" }),
      0.333,
      0.74,
      0,
      0.602,
      0,
      8,
    );
    for (let j = 0; j < 8; j++)
      cyl(
        light,
        bronze,
        0.038,
        0.79,
        0.335 * Math.cos(j * 0.785),
        0.6,
        0.335 * Math.sin(j * 0.785),
        8,
      );
    for (let j = 0; j < 3; j++)
      cyl(light, gold, 0.355, 0.035, 0, 0.32 + 0.28 * j, 0, 8);
    for (const side of [-1, 1]) {
      const proxy = box(
        table,
        new T.MeshBasicMaterial({ visible: false }),
        0.95,
        1.55,
        0.95,
        3.83 * side,
        0.74,
        0,
        0,
      );
      proxy.userData.id = side === 1 ? "light" : "incense";
      hit.push(proxy);
    }
    if (data.gifts.length >= 15) {
      // It stands on the carpet in its own stone basin, clear of the gifts.
      const f = (fountain = group(scene, -5.7, -1.8, 3.1));
      f.scale.setScalar(1.2);
      cyl(f, "#d9b98c", 0.86, 0.2, 0, 0.1, 0);
      cyl(f, "#b98a5c", 0.8, 0.05, 0, 0.215, 0);
      shadow(f, 0, 0.012, 0, 2.7, 2.7);
      for (let i = 0; i < 3; i++) {
        const h = 0.28 + i * 0.59,
          w = 0.67 - i * 0.167;
        lathe(
          f,
          gold,
          [
            [0, 0],
            [w * 0.42, 0],
            [w, 0.21],
            [w, 0.26],
            [w * 0.88, 0.26],
            [0, 0.18],
          ],
          0,
          h - 0.18,
          0,
        );
        cyl(f, "#62d1cf", w * 0.91, 0.024, 0, h + 0.073, 0);
        cyl(f, bronze, 0.108, 0.55, 0, h - 0.34, 0);
      }
      for (let i = 0; i < 30; i++)
        water.push(orb(f, "#98ffff", 0, 0, 0, 0.036, 0.071, 0.036));
    }
    const batches = new Map<string, { mesh: T.Mesh; matrices: T.Matrix4[] }>();
    positions(n).forEach(({ x, z, s, a }, i) => {
      const o = new T.Group();
      o.position.set(x, 0.02, z);
      o.scale.setScalar(s);
      o.rotation.y = a;
      const g = data.gifts[i];
      const cap = parcel(o, g);
      if (g.opened) {
        cap.position.y += 0.25;
        cap.rotation.z = 0.16;
      }
      if (data.motion === "placed" && i === 0) {
        arrival = o;
        table.add(o);
        return;
      }
      o.updateMatrixWorld(true);
      o.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          const k = obj.geometry.uuid + obj.material.uuid;
          if (!batches.has(k)) batches.set(k, { mesh: obj, matrices: [] });
          batches.get(k)!.matrices.push(obj.matrixWorld.clone());
        }
      });
      const target = box(
        table,
        new T.MeshBasicMaterial({ visible: false }),
        1.78 * s,
        1.75 * s,
        1.46 * s,
        x,
        0.85 * s,
        z,
        0,
      );
      target.userData.id = g.id;
      hit.push(target);
    });
    batches.forEach(({ mesh, matrices }) => {
      const inst = new T.InstancedMesh(
        mesh.geometry,
        mesh.material,
        matrices.length,
      );
      matrices.forEach((m, i) => inst.setMatrixAt(i, m));
      table.add(inst);
    });
  }
  return { table, lid, flask, smoke, hit, arrival, water, glow, fountain };
}

export function mount(
  canvas: HTMLCanvasElement,
  data: StageData,
  fail: () => void,
  pose: View,
  controls: { current: Controls | null },
  engine: { current: T.WebGLRenderer | null },
  paused: { current: boolean | undefined },
  live: { current: StageData },
  display: { current: HTMLDivElement | null },
) {
  let renderer: T.WebGLRenderer;
  try {
    renderer = engine.current ??= new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    fail();
    return;
  }
  const world = !data.focus;
  const stamp = performance.now();
  const clock = clocks.get(canvas) ?? {
    world: stamp,
    pack: 0,
    lid: 1,
    last: stamp,
    door: false,
    bright: false,
    smoking: -10000,
  };
  clocks.set(canvas, clock);
  if (world) clock.pack = 0;
  else if (!clock.pack) {
    clock.pack = stamp;
    clock.lid = data.motion === "wrapped" ? 0 : 1;
  }
  const entrance = world && !canvas.dataset.visited;
  if (world) canvas.dataset.visited = "1";
  const scene = new T.Scene(),
    cam = world
      ? new T.PerspectiveCamera(52, 1, 0.1, 100)
      : new T.OrthographicCamera(-5, 5, 3, -3, 0.1, 60);
  scene.add(
    new T.HemisphereLight(
      world ? 0xfff9f0 : 0xfff8ee,
      world ? 0xffddbc : 0xffc598,
      world ? 1.61 : 1.32,
    ),
  );
  for (const [x, y, z, p] of [
    [-5, 8, 3, 1.9],
    [4, 3, -3, 2.15],
    [1, 2, 6, 0.6],
  ]) {
    const l = new T.DirectionalLight(z < 0 ? 0xffb357 : 0xffecd9, p);
    l.position.set(x, y, z);
    if (world) {
      l.intensity = x < 0 ? 1.98 : z < 0 ? 0.96 : 0.52;
      if (x < 0) {
        l.position.set(-11, 19, 9);
        l.castShadow = true;
        l.shadow.mapSize.set(1024, 1024);
        Object.assign(l.shadow.camera, {
          left: -18,
          right: 18,
          bottom: -18,
          top: 18,
          near: 0.1,
          far: 56,
        });
        l.shadow.normalBias = 0.023;
        l.shadow.bias = -0.00045;
        l.shadow.intensity = 0.62;
        l.shadow.autoUpdate = false;
        l.shadow.needsUpdate = true;
      }
    }
    scene.add(l);
  }
  renderer.shadowMap.enabled = world;
  renderer.shadowMap.type = T.PCFShadowMap;
  const { table, lid, flask, smoke, hit, arrival, water, glow, fountain } =
    build(scene, data);
  const yard = world
    ? courtyard(
        scene,
        data.period ?? 1,
        data.look,
        data.qualified ?? data.gifts.length,
        hit,
        data.look.avatar !== 4,
        entrance,
        clock,
      )
    : null;
  if (world) {
    const period = data.period ?? 1;
    scene.children.forEach((o) => {
      if (o instanceof T.HemisphereLight) {
        o.color.set([0xf2ffff, 0xfff9f0, 0xffc6af, 0x9fbaff][period]);
        o.groundColor.set([0xffefd7, 0xffddbc, 0xff9c68, 0xb37b89][period]);
        o.intensity = [1.72, 1.61, 1.34, 0.94][period];
      }
      if (o instanceof T.DirectionalLight) {
        o.intensity *= [0.94, 1, 0.81, 0.34][period];
        o.color.set([0xfff7e8, 0xffe1ba, 0xffac62, 0xaabfff][period]);
      }
    });
    table.scale.setScalar(0.79);
    table.position.set(0, -0.595, 1.4);
    scene.fog = new T.Fog(
      ["#f7f6df", "#fff0ce", "#ffa778", "#393660"][data.period ?? 1],
      32,
      67,
    );
    const cast = (o: T.Object3D) => {
      if (
        o instanceof T.Mesh &&
        !o.material.transparent &&
        o.material.visible
      ) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    };
    table.traverse(cast);
    fountain?.traverse(cast);
  }

  const interaction = orbit(
    canvas,
    cam,
    { ...data, entrance },
    pose,
    hit,
    (id) => {
      if (live.current.watching) {
        if (id.startsWith("tv") && id !== "tv") {
          canvas.dataset.lastAction = id;
          data.interact(id);
        }
        return;
      }
      if (id === "light") {
        clock.bright = !clock.bright;
        canvas.dataset.lastAction = "light";
        sound("glass");
        return;
      }
      if (id === "incense") {
        clock.smoking = performance.now();
        sound("smoke");
        return;
      }
      if (
        yard &&
        /^(family[0-5]|cannon|fire|camel|cat|door|window|radio|tv|coffee)$/.test(
          id,
        )
      ) {
        yard.activate(id, (performance.now() - clock.world) / 1000);
        activeUntil = performance.now() + 2200;
        if (id === "cannon") sound("cannon");
        if (id === "door") sound("gift");
        if (id === "coffee") sound("glass");
        canvas.dataset.lastAction = id;
        data.interact(id);
        return;
      }
      data.select(id);
    },
  );
  controls.current = interaction.controls;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let raf = 0,
    prev = -1000,
    t0 = performance.now();
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(
      devicePixelRatio,
      1.45,
      Math.sqrt(1250000 / (w * h)),
    );
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (
      renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);
    const span = data.focus
      ? Math.max(4.55, (3.65 * h) / w)
      : Math.max((10.3 * h) / w, 5.2);
    if (cam instanceof T.OrthographicCamera) {
      cam.top = span / 2;
      cam.bottom = -span / 2;
      cam.left = (-span * w) / h / 2;
      cam.right = -cam.left;
    }
    interaction.fit();

    prev = -1000;
  }
  const resize = new ResizeObserver(size);
  resize.observe(canvas);
  size();
  let people = yard?.people ?? [];
  let activeUntil = t0 + 1250;
  const wake = (event: Event) => {
    if (event.type === "pointermove" && !(event as PointerEvent).buttons)
      return;
    activeUntil = performance.now() + 1100;
  };
  const events = [
    "pointerdown",
    "pointermove",
    "pointerup",
    "wheel",
    "keydown",
    "click",
  ] as const;
  events.forEach((type) =>
    canvas.addEventListener(type, wake, { passive: true }),
  );
  function animate(now: number) {
    raf = requestAnimationFrame(animate);
    const capture = world && live.current.capture;
    if ((paused.current && !capture) || document.hidden) return;
    const active =
      now < activeUntil ||
      now - clock.smoking < 3500 ||
      interaction.moving() ||
      interaction.portrait.moving ||
      interaction.portrait.selected !== live.current.member;
    const interval = active
      ? 15
      : reduced
        ? 500
        : world || data.focus || water.length
          ? 48
          : 80;
    if (now - prev < interval) return;
    prev = now;
    if (yard) people = yard.updateFamily(live.current.look);
    const index = live.current.member;
    interaction.frame(
      now,
      !!live.current.creating,
      live.current.watching,
      index,
      index !== undefined ? people[index] : undefined,
      live.current.exploring,
    );
    const closeup = interaction.portrait.progress;
    if (world) {
      table.visible = closeup < 0.55;
      if (fountain) fountain.visible = closeup < 0.2;
      if (table.visible)
        table.position.y = -0.595 - 4 * Math.min(1, closeup / 0.55) ** 2;
    }
    const t = (now - t0) * 0.001,
      phase = reduced ? 0 : (now - (world ? clock.world : clock.pack)) / 1000;
    if (lid && flask) {
      const close = data.motion === "close",
        reveal = data.motion === "reveal",
        wrapped = data.motion === "wrapped";
      const target = wrapped ? 0 : 1;
      const dt = Math.min(70, Math.max(0, now - clock.last));
      clock.last = now;
      clock.lid = reduced
        ? target
        : T.MathUtils.clamp(clock.lid + ((wrapped ? -1 : 1) * dt) / 380, 0, 1);
      const k = close
        ? reduced
          ? 0
          : Math.max(0, 1 - t * 2.3)
        : reveal
          ? reduced
            ? 1
            : Math.min(1, t * 1.2)
          : clock.lid;
      const layout =
        close || reveal ? 1 : T.MathUtils.smoothstep(clock.lid, 0, 1);
      if (cam instanceof T.OrthographicCamera) {
        const h = canvas.clientHeight,
          w = canvas.clientWidth;
        const span = Math.max(3.2 + layout * 1.35, (3.65 * h) / w);
        cam.top = span / 2;
        cam.bottom = -span / 2;
        cam.right = (span * w) / h / 2;
        cam.left = -cam.right;
        cam.updateProjectionMatrix();
      }
      const f = T.MathUtils.smoothstep(k, 0, 0.78);
      const rise = T.MathUtils.smoothstep(k, 0.32, 1);
      table.position.y = -0.86 - 0.69 * layout;
      flask.visible = rise > 0.001;
      flask.scale.setScalar(0.05 + rise * 0.95);
      table.rotation.y = Math.sin(phase * 0.82) * 0.24 - 0.16;
      if (close)
        table.scale.setScalar(Math.max(0.01, 1 - Math.max(0, t - 0.43) * 2.3));
      lid.position.set(
        -0.55 * f,
        1.15 + f * 0.45 + Math.sin(f * Math.PI) * 0.48,
        -f * 0.88,
      );
      lid.rotation.x = -0.94 * f;
      lid.rotation.z = 0.26 * f;
      flask.position.set(0.22 * rise, 0.98 + rise * 0.36, 0.04 + 0.2 * rise);
    } else {
      if (arrival)
        arrival.position.y =
          0.02 + (reduced ? 0 : Math.pow(1 - Math.min(t * 1.75, 1), 2) * 2.8);
      water.forEach((drop, i) => {
        const t = (phase * 1.32 + i * 0.117) % 1,
          a = i * 2.399;
        drop.position.set(
          0.65 * t * Math.cos(a),
          1.51 + 0.74 * Math.sin(t * Math.PI) - 1.1 * t * t,
          0.65 * t * Math.sin(a),
        );
      });
      if (!world) table.position.y = -0.35;
      yard?.sign(live.current.roomName);
      yard?.frame(
        (now - clock.world) / 1000,
        cam,
        reduced,
        live.current.station,
        live.current.channel,
        live.current.clip,
        live.current.watching,
        interaction.tvProgress(),
        display.current,
        canvas.clientWidth,
        canvas.clientHeight,
        closeup > 0.45,
        !!live.current.creating,
      );
      // Cut away only people between the camera and the selected seat.
      const selected = index === undefined ? undefined : people[index];
      const dx = selected ? cam.position.x - selected.position.x : 0;
      const dz = selected ? cam.position.z - selected.position.z : 0;
      const length = Math.hypot(dx, dz) || 1;
      for (const person of people) {
        if (!person) continue;
        person.visible = true;
        if (!selected || selected === person || closeup < 0.7) continue;
        const x = person.position.x - selected.position.x,
          z = person.position.z - selected.position.z;
        const along = (dx * x + dz * z) / length;
        if (
          along > 0.3 &&
          along < length + 1.2 &&
          Math.abs(x * dz - z * dx) / length < 1.85 * person.scale.x
        )
          person.visible = false;
      }
      if (glow) {
        const pulse =
          (clock.bright ? 1.78 : 1) +
          (reduced ? 0 : 0.05 * Math.sin(phase * 4.8));
        glow.scale.setScalar((data.open ? 3 : 2.25) * pulse);
        glow.material.opacity = clock.bright ? 1 : data.open ? 0.88 : 0.63;
      }
      const smokePower = Math.max(0, 1 - (now - clock.smoking) / 3400);
      smoke.forEach((s, j) => {
        const k = (phase * 0.34 + j / smoke.length) % 1;
        s.position.set(
          -3.82 + 0.17 * Math.sin(k * 7 + phase) + k * 0.32,
          1.05 + (2 + smokePower * 0.55) * k,
          0,
        );
        s.scale.setScalar(0.26 + k * 0.7 + smokePower * 0.36);
        s.material.opacity =
          (1 - k) * ((data.open ? 0.45 : 0.27) + smokePower * 0.45);
      });
    }
    if (capture) {
      // A one-frame photograph, independent of the user's zoom and screen shape.
      // Copy before WebGL clears its buffer. Never capture the surrounding UI.
      const photo = document.createElement("canvas");
      photo.width = photo.height = 1080;
      const camera = new T.PerspectiveCamera(55, 1, 0.1, 100);
      camera.position.set(0, 7.25, 14.9);
      camera.lookAt(0, 2, 0);
      const size = renderer.getSize(new T.Vector2()),
        ratio = renderer.getPixelRatio();
      try {
        renderer.setDrawingBufferSize(1080, 1080, 1);
        renderer.render(scene, camera);
        photo.getContext("2d")!.drawImage(canvas, 0, 0);
        capture(photo);
      } catch {
        capture(null);
      } finally {
        renderer.setDrawingBufferSize(size.x, size.y, ratio);
      }
    } else renderer.render(scene, cam);
  }
  animate(t0);
  canvas.addEventListener("webglcontextlost", fail);
  return () => {
    events.forEach((type) => canvas.removeEventListener(type, wake));
    cancelAnimationFrame(raf);
    resize.disconnect();
    canvas.removeEventListener("webglcontextlost", fail);
    interaction.dispose();
    yard?.dispose();
    controls.current = null;
    // Keep shaders linked until the replacement scene has drawn once.
    window.setTimeout(() => {
      const materials = new Set<T.Material & { map?: T.Texture }>();
      const geometries = new Set<T.BufferGeometry>();
      scene.traverse((o) => {
        if (o instanceof T.DirectionalLight) o.shadow.dispose();
        if (o instanceof T.InstancedMesh) o.dispose();
        if (
          o instanceof T.Mesh ||
          o instanceof T.Sprite ||
          o instanceof T.Line
        ) {
          geometries.add(o.geometry);
          materials.add(o.material);
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
    }, 80);
    renderer.renderLists.dispose();
  };
}
