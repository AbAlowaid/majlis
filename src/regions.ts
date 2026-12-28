import * as T from "three";
import { texture } from "./art";
import { group, honey, ivory, red, wood, pi, type Tools } from "./craft";

export const palettes = [
  ["#991f29", "#156b68", "#ecab56", "#ba4822", "#ffe7bc"],
  ["#154e56", "#27878a", "#9fc9bd", "#af6a38", "#fff1cd"],
  ["#1c674e", "#498e86", "#e6ab45", "#2d5866", "#ffedcb"],
  ["#302635", "#188057", "#d03932", "#eca82e", "#2c5dae"],
  ["#472025", "#991e27", "#f2d0a3", "#261d21", "#d47739"],
];

export function marquee(parent: T.Group, b: Tools, region: number) {
  const board = group(parent, 0, 9.65, -11.92);
  const { box, ball } = b;
  box(board, wood, 0, 0, 0, 7.6, 2.34, 0.42);
  box(board, honey, 0, 0, 0.2, 7.44, 2.22, 0.08);
  const bulb = new T.MeshBasicMaterial({ color: "#fff6b4" });
  for (const s of [-1, 1]) {
    for (let j = -9; j <= 9; j++)
      ball(board, bulb, j * 0.39, s * 1.01, 0.278, 0.061);
    for (let j = -2; j <= 2; j++)
      ball(board, bulb, s * 3.56, j * 0.36, 0.278, 0.061);
  }
  const canvas = texture(1024, 288, () => {}),
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const panel = new T.Mesh(
    new T.PlaneGeometry(7.29, 2.1),
    new T.MeshBasicMaterial({ map }),
  );
  panel.position.z = 0.25;
  board.add(panel);
  let last = "";
  return (name: string) => {
    const title = name.trim() ? "مجلس " + name.trim() : "مجلس جزل";
    const key = title + document.fonts.status;
    if (key === last) return;
    last = key;
    const c = canvas.getContext("2d")!;
    c.fillStyle = palettes[region][0];
    c.fillRect(0, 0, 1024, 288);
    c.fillStyle = "#180c13a8";
    c.fillRect(0, 0, 1024, 288);
    c.strokeStyle = "#de9c57";
    c.lineWidth = 4;
    c.strokeRect(47, 29, 930, 230);
    c.direction = "rtl";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 156px Amiri, serif";
    const size = Math.min(156, (156 * 875) / c.measureText(title).width);
    c.font = "bold " + size + "px Amiri, serif";
    const m = c.measureText(title);
    c.fillStyle = "#fff6cf";
    c.shadowColor = "#ffad3b";
    c.shadowBlur = 15;
    c.fillText(
      title,
      512,
      144 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      875,
    );
    map.needsUpdate = true;
  };
}

// Roof edges, stone courses and painted friezes follow the wall lengths.
export function parapet(
  o: T.Group,
  b: Tools,
  r: number,
  x: number,
  w: number,
  top: number,
  h: number,
) {
  const { box, put } = b;
  const n = Math.round(w / 1.05),
    step = w / n;
  if (r === 3) {
    for (let y = 1; y < h - 0.5; y += 1.12)
      box(o, "#544741", x, top - y, -12.39, w, 0.1, 0.26);
    for (const dy of [0.26, 0.98])
      box(o, ivory, x, top - dy, -12.32, w, 0.13, 0.18);
  }
  for (let j = 0; j < n; j++) {
    const u = x - w / 2 + (j + 0.5) * step;
    if (r === 1) {
      box(o, ivory, u, top + 0.41, -13, 0.22, 0.84, 0.82);
      box(o, ivory, u, top + 0.87, -13, step, 0.18, 0.94);
      box(o, "#33747a", u, top - 0.49, -12.32, 0.25, 0.25, 0.12, 0, pi / 4);
    } else if (r === 2) {
      if (j % 2 === 0)
        put(o, "pot", ivory, u, top + 0.24, -13, 0.35, 0.56, 0.35);
      box(o, ivory, u, top - 0.5, -12.3, 0.49, 0.43, 0.13, 0, pi / 4);
    } else if (r === 3) {
      put(
        o,
        "flag",
        palettes[r][1 + (j % 4)],
        u,
        top - 0.65,
        -12.2,
        0.53,
        0.07,
        0.39,
        pi / 2,
      );
      box(
        o,
        ivory,
        u,
        top + 0.16,
        -13,
        0.65,
        0.32,
        0.82,
        0,
        j % 2 ? 0.08 : -0.08,
      );
    } else {
      box(o, "#392526", u, top - 0.74, -12.32, step, 0.86, 0.18);
      for (const d of [-1, 1])
        box(o, "#c64430", u, top - 0.74 + d * 0.34, -12.2, step, 0.09, 0.08);
      box(o, ivory, u, top - 0.74, -12.18, 0.34, 0.34, 0.07, 0, pi / 4);
    }
  }
}

export function windowFrame(
  o: T.Group,
  b: Tools,
  r: number,
  x: number,
  y: number,
) {
  const { box, rod } = b;
  if (r === 1) {
    const paint = "#185761";
    for (let k = -4; k <= 4; k++)
      for (const d of [-1, 1])
        box(o, paint, x + d * 1.88, y + k * 0.4, -11.47, 0.27, 0.19, 1.63);
    for (const d of [-1, 1]) {
      box(o, paint, x + d * 1.69, y, -11.78, 0.22, 3.94, 1.48);
      box(o, paint, x, y + d * 1.92, -11.67, 3.98, 0.27, 1.81);
      box(o, honey, x, y + d * 1.74, -10.82, 3.63, 0.085, 0.12);
      rod(
        o,
        paint,
        [x + d * 1.27, y - 2.69, -12.41],
        [x + d * 1.27, y - 2, -10.93],
        0.12,
      );
      for (let i = -6; i <= 6; i++)
        box(o, paint, x + i * 0.25, y + d * 1.44, -10.91, 0.11, 0.61, 0.13);
    }
  } else if (r === 2) {
    for (const d of [-1, 1]) {
      box(o, ivory, x + d * 1.55, y - 0.25, -11.78, 0.36, 3.09, 0.48);
      for (let j = 0; j < 8; j++) {
        const pt = (i: number): [number, number, number] => [
          x + d * 1.55 * (1 - (i / 8) ** 2),
          y + 1.23 + i * 0.177,
          -11.78,
        ];
        rod(o, ivory, pt(j), pt(j + 1), 0.21);
      }
    }
  } else if (r === 3) {
    for (const d of [-1, 1]) {
      box(o, ivory, x + 2.76 * d, y, -12.34, 0.72, 4.7, 0.25);
      for (let j = -4; j <= 4; j++)
        box(
          o,
          palettes[r][1 + ((j + 4) % 4)],
          x + 2.76 * d,
          y + j * 0.5,
          -12.19,
          0.34,
          0.34,
          0.13,
          0,
          pi / 4,
        );
    }
  } else if (r === 4) {
    for (const s of [-1, 1]) {
      box(o, "#281c21", x + s * 2.02, y - 0.01, -11.39, 0.85, 3.65, 0.18);
      for (let j = -3; j <= 3; j++)
        box(
          o,
          j % 2 ? ivory : red,
          x + s * 2.02,
          y + 0.48 * j,
          -11.27,
          0.36,
          0.36,
          0.08,
          0,
          pi / 4,
        );
    }
    for (const d of [-1, 1])
      box(
        o,
        "#281c21",
        x + d * 1.29,
        y + 1.99,
        -11.36,
        2.78,
        0.17,
        2.75,
        0,
        -d * 0.22,
      );
    for (const s of [-1, 1])
      rod(
        o,
        wood,
        [x + s * 2.5, 0, -10.15],
        [x + s * 2.5, y + 1.87, -10.15],
        0.09,
      );
  }
}

export function landscape(root: T.Group, b: Tools, r: number, time: number) {
  const { box, put, ball, rod } = b;
  const night = time === 3;
  const horizon = texture(2048, 384, (c) => {
    for (let k = 0; k < 3; k++) {
      c.fillStyle = (
        night
          ? ["#4c4666", "#393757", "#30294a"]
          : time === 2
            ? ["#e39577", "#b8695b", "#8f5851"]
            : r === 3
              ? ["#87b9b2", "#648c80", "#46665d"]
              : ["#ecc18d", "#d8a374", "#c98759"]
      )[k];
      c.beginPath();
      c.moveTo(0, 384);
      for (let x = 0; x <= 2048; x += 4) {
        const a = (x * pi) / 1024;
        c.lineTo(
          x,
          201 +
            k * 48 +
            (r === 3 ? 67 : 32) *
              (Math.sin(7 * a + k) +
                0.44 * Math.cos(17 * a - k) +
                0.2 * Math.sin(39 * a)),
        );
      }
      c.lineTo(2048, 384);
      c.fill();
    }
  });
  const map = new T.CanvasTexture(horizon);
  map.colorSpace = T.SRGBColorSpace;
  const ring = new T.Mesh(
    new T.CylinderGeometry(55, 55, 30, 96, 1, true),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  ring.position.y = 14.7;
  root.add(ring);
  const clouds = new T.CanvasTexture(
    texture(256, 96, (c) => {
      for (let j = 0; j < 6; j++) {
        const x = 49 + 31 * j,
          y = 54 - 14 * Math.sin(j * 2.5),
          g = c.createRadialGradient(x, y, 1, x, y, 40);
        g.addColorStop(0, "#fff4db9a");
        g.addColorStop(1, "#fff4db00");
        c.fillStyle = g;
        c.fillRect(x - 40, y - 40, 80, 80);
      }
    }),
  );
  const mist = new T.SpriteMaterial({
    map: clouds,
    opacity: night ? 0.12 : 0.64,
    depthWrite: false,
  });
  for (let j = 0; j < 14; j++) {
    const puff = new T.Sprite(mist);
    puff.position.set(
      42 * Math.sin(j * 2.4),
      14 + (j % 5) * 2,
      42 * Math.cos(j * 2.4),
    );
    puff.scale.set(13, 4, 1);
    root.add(puff);
  }
  const tower = group(root, -14, 0, -27);
  put(tower, "pot", ivory, 0, 7, 0, 1.22, 14, 1.22);
  for (const y of [11, 14])
    put(tower, "metal", honey, 0, y, 0, 1.54, 0.32, 1.54);
  put(tower, "rod", ivory, 0, 15, 0, 0.68, 2, 0.68);
  put(tower, "cone", palettes[r][1], 0, 17, 0, 0.88, 2.52, 0.88);
  ball(tower, honey, 0, 18.41, 0, 0.24);
  for (let j = 0; j < 16; j++) {
    const a = (j * pi) / 8;
    if (Math.cos(a) > 0.65 || Math.abs(Math.sin(a)) < 0.3) continue;
    const block = group(root, 22 * Math.sin(a), 0, 22 * Math.cos(a));
    block.rotation.y = a + pi;
    const h = 4 + ((j * 7) % 4);
    box(
      block,
      ["#c7824b", "#f4e2bf", "#e6cc9a", "#8d7162", "#bc7852"][r],
      0,
      h / 2,
      0,
      7.7,
      h,
      5,
    );
    box(block, ivory, 0, h, 0, 7.88, 0.29, 5.25);
    for (const x of [-2, 0, 2]) {
      box(block, palettes[r][0], x, h - 1.63, 2.55, 1.16, 1.82, 0.29);
      box(
        block,
        night ? "#ffbc6e" : "#563726",
        x,
        h - 1.63,
        2.72,
        0.81,
        1.48,
        0.09,
      );
    }
  }
  if (r === 2) {
    box(root, "#318e9e", 0, 0.14, 41, 72, 0.29, 31);
    for (let j = 0; j < 84; j++)
      box(
        root,
        "#91d8ca",
        30 * Math.sin(j * 4),
        0.3,
        26 + (j % 22),
        1 + (j % 4),
        0.02,
        0.12,
      );
  }
  if (r === 3)
    for (let j = 0; j < 6; j++)
      box(
        root,
        j % 2 ? "#75914a" : "#52703d",
        0,
        j * 0.87,
        28 + j * 2.68,
        48 - j * 3,
        1.8,
        3,
      );
  if (r === 4)
    for (const d of [-1, 1]) {
      const tent = group(root, d * 13, 0, 18);
      for (const s of [-1, 1]) {
        box(tent, "#272026", s * 2.4, 3.82, 0, 5.12, 0.22, 6, 0, -s * 0.31);
        box(tent, "#302128", s * 4.75, 1.55, 0, 0.13, 3.1, 6);
        for (const y of [1, 2.4])
          box(tent, "#c8382c", s * 4.75, y, 0, 0.2, 0.22, 6);
        rod(tent, wood, [s * 4.7, 3, -3], [s * 5.8, 0, -4], 0.044);
      }
      box(tent, "#271c22", 0, 1.55, 2.91, 9.5, 3.1, 0.16);
      for (const y of [0.8, 1.2, 2.2])
        box(tent, y === 1.2 ? ivory : "#aa3129", 0, y, 2.8, 9.5, 0.17, 0.1);
      rod(tent, wood, [0, 0, -3], [0, 4.7, -3], 0.094);
    }
}
