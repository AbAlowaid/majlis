import * as T from "three";
import { type Tools, group, pi, ivory, wood, honey, red, teal } from "./craft";

export function village(
  root: T.Group,
  b: Tools,
  region: number,
  time: number,
  leaf: T.BufferGeometry,
  green: T.Material,
  facade: T.Group,
  switches: { lantern: boolean },
) {
  const { box, put, rod, ball, shadow, target } = b,
    night = time === 3;
  const clay = ["#d39456", "#e9ddbe", "#e0ba80", "#aa8062", "#976247"][region],
    trim = [teal, "#34597a", "#3f794c", "#91243b", "#67242c"][region];
  const lit = new T.MeshBasicMaterial({ color: night ? "#ffbc62" : "#653b2d" });
  // Crenellated roof lines and projecting wooden screens.
  for (let j = 0; j < 32; j++) {
    const a = (j * pi) / 16,
      h = 5 + ((j * 7) % 9) + [1, 4, 0, 2, 0][region],
      r = 30 + (j % 3) * 4;
    if (j >= 5 && j <= 11) continue;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      rot = -a - pi / 2;
    const block = (
      u: number,
      y: number,
      d: number,
      w: number,
      v: number,
      l: number,
      c: string | T.Material,
    ) =>
      box(
        root,
        c,
        x + Math.cos(rot) * u + Math.sin(rot) * d,
        y,
        z - Math.sin(rot) * u + Math.cos(rot) * d,
        w,
        v,
        l,
        rot,
      );
    block(0, h / 2, 0, 7, h, 6, j % 2 ? clay : "#c59972");
    block(0, h, 0, 7.3, 0.35, 6.4, ivory);
    if (region === 3)
      for (let y = 1; y < h; y += 1.3)
        block(0, y, 0, 7.18, 0.14, 6.17, "#5e4c47");
    if (region === 4) block(0, h - 0.55, 0, 7.1, 0.67, 6.1, "#472025");
    if (region === 0 || region === 2)
      for (let i = -2; i <= 2; i++)
        block(i * 1.36, h + 0.44, 2.9, 0.69, 0.75, 0.54, ivory);
    for (let k = 2; k < h - 1; k += 3)
      for (let i = -1; i <= 1; i++) {
        if (region === 1) {
          block(2 * i, k, 3.34, 1.77, 2.53, 1.21, trim);
          for (const d of [-1, 1])
            block(2 * i, k + d * 1.19, 3.42, 1.95, 0.15, 1.48, wood);
          for (let l = -2; l <= 2; l++)
            block(2 * i + l * 0.28, k, 3.97, 0.13, 2.18, 0.08, wood);
          continue;
        }
        block(2 * i, k, 3.1, 1.24, 1.94, 0.41, trim);
        block(2 * i, k, 3.33, 0.84, 1.42, 0.15, lit);
        block(2 * i, k, 3.45, 0.11, 1.57, 0.11, wood);
      }
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 3.8,
      z = 22 + ((i * i) % 5);
    put(root, "rod", wood, x, 4, z, 0.32, 8, 0.32);
    put(root, leaf, green, x, 8, z, 0.93, 1, 0.93, 0, i);
    box(root, wood, x, 0.82, 20, 0.19, 1.6, 0.19);
    if (region >= 2) continue;
    box(root, "#80983d", x, 0.1, 31, 3, 0.28, 12);
    for (let n = -1; n <= 1; n++)
      box(root, "#486332", x + n, 0.38, 31, 0.65, 0.55, 11);
    box(root, "#65b4ae", x + 1.72, 0.06, 31, 0.45, 0.11, 12);
  }
  for (let y of [0.6, 1.3]) box(root, wood, 0, y, 20, 38, 0.14, 0.16);
  for (let i = 0; i < 15; i++)
    if (region !== 2 || Math.sin(i * 2.4) < 0.65)
      ball(
        root,
        region === 3 ? "#606c4d" : "#bd8a66",
        Math.cos(i * 2.4) * 47,
        0,
        Math.sin(i * 2.4) * 47,
        17,
        7 + (i % 5) * (region === 3 ? 4 : 1.5),
        14,
      );
  const herd = group(root, 0, 0, 17);
  const heads: T.Group[] = [];
  for (let j = 0; j < 3; j++) {
    const body = group(herd, j * 4.9 - 4, 0, j % 2),
      fur = ["#c77e40", "#f4d19f", "#97522a"][j];
    body.scale.setScalar(j === 1 ? 0.75 : 1.02);
    ball(body, fur, 0, 2.22, 0, 1.55, 0.86, 0.71);
    ball(body, fur, -0.28, 2.95, 0, 0.79, 0.67, 0.61);
    for (let s of [-1, 1])
      for (let q of [-1, 1]) {
        rod(
          body,
          fur,
          [s * 0.97, 2, q * 0.38],
          [s * 1.06, 0.14, q * 0.43],
          0.135,
        );
        ball(body, wood, s * 1.06, 0.15, q * 0.43, 0.24, 0.14, 0.17);
        box(body, trim, 0, 2.41, q * 0.68, 1.31, 0.89, 0.065);
        box(body, honey, 0, 2.15, q * 0.73, 1.31, 0.1, 0.05);
      }
    const neck = group(body, 1.07, 2.16, 0);
    heads.push(neck);
    rod(neck, fur, [0, 0, 0], [0.87, 1.86, 0], 0.34);
    ball(neck, fur, 1.1, 1.86, 0, 0.66, 0.37, 0.35);
    for (const s of [-1, 1]) {
      ball(neck, wood, 1.14, 1.97, s * 0.32, 0.068);
      ball(neck, fur, 0.82, 2.19, s * 0.19, 0.1, 0.21, 0.1);
    }
    shadow(body, 0, 0, 4, 2);
    target(body, "camel", 0, 2.35, 0, 3.4, 3, 1.4);
  }
  const crescent = group(root, 0.19, 0, 5.8),
    gold = new T.MeshBasicMaterial({ color: "#ffcb55" });
  put(crescent, "metal", honey, 0, 0.15, 0, 0.77, 0.26, 0.77);
  rod(crescent, honey, [0, 0.2, 0], [0, 0.7, 0], 0.077);
  for (let i = -16; i <= 16; i++) {
    const a = i * 0.124;
    ball(
      crescent,
      gold,
      -0.81 * Math.cos(a),
      1.43 + 0.88 * Math.sin(a),
      0,
      0.047 + 0.142 * (1 - Math.abs(i) / 17),
      0.119,
      0.12,
    );
  }
  const lamp = group(crescent, 0.03, 2.26, 0);
  rod(lamp, honey, [0, 0, 0], [0, -0.45, 0], 0.024);
  const flame = new T.MeshBasicMaterial({ color: "#fff396" });
  put(lamp, "pot", flame, 0, -0.82, 0, 0.32, 0.65, 0.32);
  for (let i = 0; i < 6; i++) {
    let x = 0.3 * Math.cos((i * pi) / 3),
      z = 0.3 * Math.sin((i * pi) / 3);
    rod(lamp, wood, [x, -1.15, z], [x * 0.74, -0.51, z * 0.74], 0.024);
  }
  for (const y of [-0.48, -1.18])
    put(lamp, "metal", honey, 0, y, 0, 0.34, 0.1, 0.34);
  target(crescent, "lantern", 0, 1.21, 0, 1.93, 2.5, 1);
  const gun = group(facade, 6.3, 9.51, -12.97);
  gun.scale.setScalar(1.58);
  box(facade, ivory, 6.3, 9.1, -13, 4.6, 0.86, 2.25);
  box(facade, wood, 6.3, 9.5, -13, 4.72, 0.14, 2.31);
  box(gun, wood, -0.33, 0.5, 0, 1.9, 0.28, 0.8);
  rod(gun, wood, [-1.57, 0.09, 0], [0, 0.68, 0], 0.16);
  gun.rotation.y = -0.49;
  for (const z of [-0.47, 0.47]) {
    put(gun, "ring", wood, 0, 0.55, z, 0.54, 0.54, 0.81);
    for (let i = 0; i < 8; i++)
      rod(
        gun,
        honey,
        [0, 0.55, z],
        [0.5 * Math.cos((i * pi) / 4), 0.55 + 0.5 * Math.sin((i * pi) / 4), z],
        0.038,
      );
    ball(gun, honey, 0, 0.55, z, 0.15);
  }
  const barrel = group(gun, 0, 0.8, 0);
  barrel.rotation.z = -1.11;
  put(barrel, "pot", "#314743", 0, 0.21, 0, 0.4, 2.06, 0.4);
  for (const y of [-0.69, -0.15, 0.96, 1.23])
    put(
      barrel,
      "metal",
      honey,
      0,
      y,
      0,
      0.413 - y * 0.048,
      0.104,
      0.413 - y * 0.048,
    );
  put(barrel, "rod", "#161821", 0, 1.3, 0, 0.257, 0.06, 0.257);
  target(gun, "cannon", 0.1, 0.84, 0, 3.08, 2.22, 1.6);
  const cloud = group(barrel, 0, 1.3, 0);
  for (let i = 0; i < 9; i++)
    ball(
      cloud,
      i < 3 ? gold : ivory,
      Math.sin(i) * 0.3,
      i * 0.19,
      Math.cos(i) * 0.32,
      0.31,
    );
  const hearth = group(root, -3.7, 0, 5.75);
  hearth.visible = night;
  put(hearth, "pot", "#58322a", 0, 0.33, 0, 0.92, 0.6, 0.92, pi);
  for (let i = 0; i < 7; i++)
    put(hearth, "rod", wood, 0, 0.72, 0, 0.12, 1.41, 0.12, pi / 2, i);
  const flames = group(hearth, 0, 0.68, 0);
  for (let i = 0; i < 11; i++)
    put(
      flames,
      "cone",
      i % 2 ? gold : flame,
      Math.sin(i * 7) * 0.42,
      0.41,
      Math.cos(i * 7) * 0.4,
      0.22,
      0.82 + (i % 4) * 0.2,
      0.19,
      0.28 * Math.cos(i),
      0,
      0.25 * Math.sin(i),
    );
  target(hearth, "fire", 0, 1, 0, 1.94, 2, 1.94);
  const fire = new T.PointLight(0xff963b, 0, 15, 1.5);
  root.add(fire);
  fire.position.set(-3.7, 2, 5.75);
  const moon = new T.MeshBasicMaterial({
    color: night ? "#ffefbc" : "#fff2ba",
  });
  ball(root, moon, 6, [18, 24, 14, 16][time], -38, 2.25);
  if (night)
    for (let i = 0; i < 186; i++)
      ball(
        root,
        moon,
        Math.cos(i * 2.4) * 39,
        10 + (i % 29),
        Math.sin(i * 2.4) * 39,
        0.05 + (i % 4) * 0.026,
      );
  let shot = -9,
    stoke = -8,
    pet = -8;
  return {
    touch(id: string, t: number) {
      if (id === "lantern") switches.lantern = !switches.lantern;
      if (id === "cannon") shot = t;
      if (id === "fire") stoke = t;
      if (id === "camel") pet = t;
    },
    frame(t: number, reduce: boolean) {
      const v = reduce ? 0 : t,
        d = t - shot;
      cloud.visible = d >= 0 && d < 1;
      cloud.scale.setScalar(
        reduce ? 0.35 : Math.sqrt(Math.max(0, Math.sin(Math.min(1, d) * pi))),
      );
      cloud.position.y = 1.3 + Math.min(d, 1) * 2;
      barrel.position.x = reduce ? 0 : -0.41 * Math.max(0, 1 - d * 3);
      lamp.rotation.z = 0.14 * Math.sin(v * 2);
      flame.color.set(switches.lantern ? "#fff193" : "#9f692d");
      flames.scale.y =
        1 + 0.15 * Math.sin(v * 9) + 0.6 * Math.max(0, 1 - (t - stoke) / 3);
      fire.intensity = night ? 18 * flames.scale.y + 8 : time === 2 ? 6 : 0;
      herd.position.x = 4 * Math.sin(v * 0.18);
      heads.forEach(
        (n, i) =>
          (n.rotation.z =
            0.16 * Math.sin(v + i) + 0.6 * Math.max(0, 1 - (t - pet) / 2)),
      );
    },
  };
}
