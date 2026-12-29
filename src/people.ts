import * as T from "three";
import { config } from "../config";
import { perfumeModel } from "./bottle";
import {
  fabric,
  group,
  honey,
  ivory,
  pi,
  red,
  wood,
  type Paint,
  type Point,
  type Tools,
} from "./craft";
import type { Outfit } from "./wardrobe";

/* One figure is about 4.7 units tall standing and 3.6 seated, with y = 0 at the
   seat. The head is a separate joint at (0, 2.65, 0.075). Every shell of cloth
   is turned from a profile of [radius, height] pairs, listed from the hem up. */
type Profile = [number, number][];
/** Height of the ground under a standing figure, before scaling. */
export const floor = -1.12;
const body: Profile = [
  [0.95, 0.2],
  [0.93, 0.55],
  [0.83, 0.9],
  [0.75, 1.25],
  [0.7, 1.5],
  [0.58, 1.68],
  [0.36, 1.79],
];
const deep = 0.77;
function girth(y: number) {
  if (y <= body[0][1]) return body[0][0];
  for (let i = 1; i < body.length; i++) {
    const [r, h] = body[i],
      [r0, h0] = body[i - 1];
    if (y <= h) return r0 + ((r - r0) * (y - h0)) / (h - h0);
  }
  return body[body.length - 1][0];
}
/** The body profile between two heights, grown to sit over what is below it. */
function over(from: number, to: number, grow: number): Profile {
  const heights = [from, ...body.map((p) => p[1]), to].filter(
    (y, i, all) => y >= from && y <= to && all.indexOf(y) === i,
  );
  return heights.sort((a, b) => a - b).map((y) => [girth(y) + grow, y]);
}
/** Round off a hand-drawn profile. */
function rounded(profile: Profile, rows = 24): Profile {
  return new T.SplineCurve(profile.map(([r, y]) => new T.Vector2(r, y)))
    .getPoints(rows)
    .map((p) => [Math.max(0, p.x), p.y]);
}
const mix = (a: string, b: string, k: number) =>
  "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString();

/** Cloth, shells and the perfume, shared by every figure in one scene. */
export function tailor() {
  const shells = new Map<string, T.BufferGeometry>(),
    cloths = new Map<string, T.Material>();
  function shell(profile: Profile, gap: number | number[] = 0, turns = 26) {
    const key = JSON.stringify([profile, gap, turns]);
    let geom = shells.get(key);
    if (!geom) {
      // A closed shell has its seam at the back; an open one parts in front.
      geom = new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        turns,
        typeof gap === "number" ? gap || pi : 0,
        2 * pi - 2 * (typeof gap === "number" ? gap : 0),
      );
      if (typeof gap !== "number") {
        // The opening follows its own line, such as the oval of a face.
        const { position, normal } = geom.attributes;
        for (let i = 0; i < position.count; i++) {
          const row = i % profile.length,
            t = Math.floor(i / profile.length) / turns,
            from = 2 * pi * t,
            a = gap[row] + t * (2 * pi - 2 * gap[row]);
          const n =
            normal.getX(i) * Math.sin(from) + normal.getZ(i) * Math.cos(from);
          position.setX(i, profile[row][0] * Math.sin(a));
          position.setZ(i, profile[row][0] * Math.cos(a));
          normal.setX(i, n * Math.sin(a));
          normal.setZ(i, n * Math.cos(a));
          // Keep the weave even where the opening narrows.
          geom.attributes.uv.setX(i, a / (2 * pi));
        }
      }
      const run = [0];
      profile.forEach(([r, y], i) => {
        if (i)
          run.push(
            run[i - 1] +
              Math.hypot(r - profile[i - 1][0], y - profile[i - 1][1]),
          );
      });
      const uv = geom.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setY(i, run[i % profile.length] / run[run.length - 1]);
      shells.set(key, geom);
    }
    return geom;
  }
  function loop(tube: number) {
    const key = "loop" + tube;
    if (!shells.has(key)) shells.set(key, new T.TorusGeometry(1, tube, 8, 26));
    return shells.get(key)!;
  }
  /** A finer sphere, where two of them meet in a visible line. */
  function round() {
    if (!shells.has("round"))
      shells.set("round", new T.SphereGeometry(1, 36, 24));
    return shells.get("round")!;
  }
  function cloth(
    key: string,
    size: number,
    draw: (c: CanvasRenderingContext2D) => void,
    repeat: [number, number] = [1, 1],
  ) {
    let material = cloths.get(key);
    if (!material) {
      const made = fabric(size, draw);
      made.map!.wrapS = made.map!.wrapT = T.RepeatWrapping;
      made.map!.repeat.set(...repeat);
      made.side = T.DoubleSide;
      cloths.set(key, (material = made));
    }
    return material;
  }
  let flask: T.Group | undefined;
  return {
    shell,
    loop,
    round,
    cloth,
    /** One set of geometry, label and reflections among all the hands. */
    perfume: () =>
      (flask ??= perfumeModel(
        {
          ...config.perfumes[0],
          shape: "round",
          label: "#eba022",
          ink: "#44220d",
        },
        0,
        true,
      )).clone(),
  };
}
export type Tailor = ReturnType<typeof tailor>;

function shemagh(kit: Tailor, color: string) {
  const ink = color === "check" ? "#bd1e25" : color;
  return kit.cloth(
    "shemagh" + ink,
    256,
    (c) => {
      c.fillStyle = "#fff6dc";
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = ink;
      c.lineWidth = 9;
      for (let i = -256; i <= 512; i += 32) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i + 256, 256);
        c.moveTo(i, 0);
        c.lineTo(i - 256, 256);
        c.stroke();
      }
      c.fillStyle = ink;
      c.fillRect(0, 236, 256, 8);
    },
    [4, 1],
  );
}
function halabi(kit: Tailor, color: string) {
  const thread = mix(color, "#8c3a16", 0.62);
  return kit.cloth(
    "halabi" + color,
    128,
    (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = thread;
      for (const [x, y] of [
        [32, 32],
        [96, 96],
      ])
        for (let i = 0; i < 4; i++) {
          c.save();
          c.translate(x, y);
          c.rotate((i * pi) / 2 + 0.4);
          c.beginPath();
          c.ellipse(0, 11, 5, 11, 0, 0, 7);
          c.fill();
          c.restore();
        }
      c.fillStyle = mix(color, "#ffffff", 0.45);
      c.fillRect(0, 60, 128, 4);
    },
    [7, 2],
  );
}
function wizra(kit: Tailor) {
  return kit.cloth(
    "wizra",
    128,
    (c) => {
      const stripes = [
        ["#7d2224", 34],
        ["#f1dfb4", 7],
        ["#24433f", 20],
        ["#f1dfb4", 5],
        ["#c9782f", 14],
        ["#2a1c22", 10],
        ["#c9782f", 6],
        ["#7d2224", 20],
        ["#f1dfb4", 4],
        ["#24433f", 8],
      ] as const;
      let y = 0;
      for (const [color, h] of stripes) {
        c.fillStyle = color;
        c.fillRect(0, y, 128, h);
        y += h;
      }
      c.fillStyle = "#ffffff1c";
      for (let x = 0; x < 128; x += 8) c.fillRect(x, 0, 3, 128);
    },
    [1, 2],
  );
}
function threads(o: Outfit) {
  if (o.pattern === "asiri")
    return ["#c5352f", "#f0bd2e", "#2f8a5f", "#ee7f2d", "#3a72b0"];
  if (o.pattern === "sadu") return ["#b3282b", "#f3e7c6", "#1d1a22"];
  return [o.trim, o.second];
}
/** Embroidered dresses, with the worked panel in the middle of the front. */
function needlework(kit: Tailor, o: Outfit, skirt: boolean): Paint {
  if (!o.pattern) return skirt ? "~" + o.dress : o.dress;
  const colors = threads(o);
  return kit.cloth(
    [o.pattern, o.dress, o.trim, o.second, skirt].join(),
    512,
    (c) => {
      const diamond = (x: number, y: number, r: number, color: string) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x, y - r * 1.5);
        c.lineTo(x + r, y);
        c.lineTo(x, y + r * 1.5);
        c.lineTo(x - r, y);
        c.fill();
      };
      const band = (y: number, h: number, color: string) => {
        c.fillStyle = color;
        c.fillRect(0, y, 512, h);
      };
      band(0, 512, o.dress);
      if (o.pattern === "bands") {
        for (let x = 0; x < 512; x += 64) {
          c.fillStyle = o.trim;
          c.fillRect(x - 2, 0, 4, 512);
          for (let y = 20; y < 512; y += 44) diamond(x + 32, y, 5, o.trim);
        }
        c.fillStyle = o.second;
        c.fillRect(214, 0, 84, 512);
        c.fillStyle = o.trim;
        for (const x of [210, 224, 284, 298]) c.fillRect(x, 0, 5, 512);
        for (let y = 26; y < 512; y += 46) {
          diamond(256, y, 17, o.trim);
          diamond(256, y, 8, o.dress);
        }
      } else if (o.pattern === "nashal") {
        // Sequins scattered over a sheer dress around one gold panel.
        for (let y = 14; y < 512; y += 34)
          for (let x = (y % 68 ? 0 : 20) + 8; x < 512; x += 40) {
            c.fillStyle = o.trim;
            c.beginPath();
            c.ellipse(x, y, 4, 6, 0, 0, 7);
            c.fill();
          }
        c.fillStyle = o.trim;
        c.fillRect(218, 0, 76, 512);
        c.fillStyle = o.second;
        c.fillRect(225, 0, 62, 512);
        for (let y = 22; y < 512; y += 40) {
          for (let i = 0; i < 6; i++) {
            c.fillStyle = o.trim;
            c.beginPath();
            c.arc(
              256 + 13 * Math.cos((i * pi) / 3),
              y + 14 * Math.sin((i * pi) / 3),
              5,
              0,
              7,
            );
            c.fill();
          }
          diamond(256, y, 5, "#fff3cf");
        }
      } else if (o.pattern === "asiri") {
        // Close rows of coloured silk, widest at the chest.
        for (const x of [120, 160, 352, 392]) {
          c.fillStyle = colors[x % 3];
          c.fillRect(x - 3, 0, 6, 512);
        }
        const rows = skirt ? 512 : 420;
        for (let y = 0, i = 0; y < rows; y += 14, i++) {
          const w = skirt ? 50 : 104 - y * 0.13;
          c.fillStyle = colors[i % 5];
          c.fillRect(256 - w, y, 2 * w, 10);
          if (i % 4 === 2)
            for (let x = 256 - w + 9; x < 256 + w; x += 18)
              diamond(x, y + 5, 5, "#fff3cf");
        }
      } else {
        const rows = skirt ? [300, 400] : [40, 210];
        for (const y of rows) {
          band(y - 10, 84, colors[0]);
          band(y - 14, 6, colors[1]);
          band(y + 70, 6, colors[1]);
          for (let x = 0; x < 512; x += 32) {
            diamond(x + 16, y + 32, 13, colors[1]);
            diamond(x + 16, y + 32, 7, colors[2]);
          }
        }
        c.fillStyle = colors[1];
        for (const x of [232, 274]) c.fillRect(x, 0, 6, 512);
        for (let y = 14; y < 512; y += 26) diamond(256, y, 7, colors[0]);
      }
      if (skirt) {
        band(448, 5, colors[0]);
        band(462, 26, o.pattern === "asiri" ? colors[1] : o.trim);
        for (let x = 0; x < 512; x += 32)
          diamond(x + 16, 475, 8, colors[1] === o.trim ? o.dress : colors[0]);
        band(497, 5, colors[0]);
      }
    },
  );
}

export function figure(
  parent: T.Object3D,
  b: Tools,
  o: Outfit,
  kit: Tailor,
  options: { perfume?: boolean; stands?: boolean; perfumeGuest?: boolean } = {},
) {
  const { put, ball, rod, line } = b;
  const { shell, loop } = kit;
  const man = o.kind === 0,
    woman = o.kind === 1,
    boy = o.kind === 2,
    girl = o.kind === 3,
    kid = boy || girl,
    male = man || boy;
  const { skin, hair, dress, trim, second, layer, cover } = o;
  const root = group(parent),
    lap = group(root),
    head = group(root, 0, 2.65, 0.075),
    eyes = group(head);
  const ink = "#321a1a",
    white = "#fff9e8",
    pearl = "#fff3cf",
    silver = "#cfd3d6",
    leaf = "#3f7a3a";
  // Outer garments belong to the men's wardrobe.
  const wear = male ? o.wear : 1,
    bisht = wear === 2,
    vest = wear === 3,
    daqla = wear === 4,
    farwa = wear === 5,
    dagger = wear === 6;
  const sleeve = bisht || daqla || farwa ? layer : dress,
    cuff = daqla || farwa ? layer : dress;
  const colors = threads(o);

  /** A string of cloth, cord or beads along the open edges of a shell. */
  function edges(
    at: T.Object3D,
    profile: Profile,
    gap: number,
    paint: Paint,
    r: number,
    squash = deep,
    z = 0,
  ) {
    for (const s of [-1, 1])
      line(
        at,
        paint,
        profile.map(([w, y]): Point => [
          s * Math.sin(gap) * w,
          y,
          Math.cos(gap) * w * squash + z,
        ]),
        r,
      );
  }
  function wrap(
    at: T.Object3D,
    profile: Profile,
    paint: Paint,
    gap: number | number[] = 0,
    squash = deep,
    z = 0,
  ) {
    put(at, shell(profile, gap), paint, 0, 0, z, 1, 1, squash);
  }
  function globe(
    p: Paint,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    put(head, kit.round(), p, 0, y, z, w, h, d);
  }
  function blossom(at: T.Object3D, p: Point, r: number, color: string) {
    ball(at, color, ...p, r);
    ball(at, pearl, p[0], p[1], p[2] + r * 0.7, r * 0.45);
  }

  // Tunic, folded knees and the embroidery along their edge.
  wrap(root, body, needlework(kit, o, false));
  const lower: Paint = o.wrap ? wizra(kit) : dress;
  for (const s of [-1, 1]) {
    ball(lap, lower, 0.54 * s, 0.36, 0.43, 0.77, 0.4, 0.65, s * 0.08);
    ball(lap, lower, 0.29 * s, 0.29, 0.88, 0.64, 0.285, 0.43);
    if (daqla || farwa || bisht)
      ball(lap, layer, 0.76 * s, 0.35, 0.28, 0.68, 0.45, 0.66, s * 0.08);
    if (!male)
      for (let j = 0; j < 6; j++)
        put(
          lap,
          "block",
          colors[j % colors.length],
          s * (0.12 + 0.125 * j),
          0.56 - 0.004 * j * j,
          1.075 - 0.012 * j * j,
          0.115,
          0.115,
          0.07,
          -0.5,
          0,
          pi / 4,
        );
  }
  const robe = options.stands ? group(root) : undefined;
  if (robe) {
    robe.visible = false;
    const hem = floor + (male ? 0.13 : 0.03);
    for (const s of [-1, 1])
      ball(
        robe,
        "#5b2f1c",
        0.33 * s,
        floor + 0.09,
        male ? 0.42 : 0.3,
        0.24,
        0.1,
        0.4,
      );
    if (o.wrap) {
      wrap(
        robe,
        [
          [0.86, hem],
          [0.88, -0.1],
        ],
        wizra(kit),
      );
      wrap(
        robe,
        [
          [1.02, -0.32],
          [0.95, 0.24],
        ],
        "~" + dress,
      );
    } else
      wrap(
        robe,
        [
          [male ? 0.93 : 1.08, hem],
          [male ? 0.91 : 0.98, -0.4],
          [0.95, 0.24],
        ],
        needlework(kit, o, true),
      );
    if (daqla || farwa || bisht) {
      const grow = bisht ? 0.13 : farwa ? 0.17 : 0.07,
        gap = bisht ? 0.55 : farwa ? 0.48 : 0.24;
      const coat: Profile = [
        [1.04 + grow, hem + 0.08],
        [0.99 + grow, -0.4],
        [girth(0.42) + grow - 0.012, 0.42],
      ];
      wrap(robe, coat, "~" + layer, gap);
      edges(robe, coat, gap, farwa ? ivory : honey, farwa ? 0.1 : 0.04);
    }
  }

  // Neck opening, buttons and what is worn over the dress.
  if (male) {
    for (const s of [-1, 1])
      rod(
        root,
        trim,
        [0, 1.2, 0.63],
        [0.34 * s, 1.75, 0.36],
        kid ? 0.042 : 0.034,
      );
    for (let j = 0; j < 3; j++)
      ball(root, honey, 0, 1.1 - j * 0.15, 0.625 + j * 0.025, 0.045);
    // The eastern thobe closes with a woven tassel.
    if (o.region === 2) {
      rod(root, trim, [0, 1.2, 0.65], [0.02, 0.86, 0.72], 0.028);
      put(root, "cone", trim, 0.02, 0.78, 0.735, 0.075, 0.2, 0.06);
    }
  }
  if (vest) {
    const cut = over(0.72, 1.72, 0.055);
    wrap(root, cut, "~" + layer, 0.42);
    edges(root, cut, 0.42, trim, 0.034);
    for (const s of [-1, 1])
      for (let j = 0; j < 4; j++)
        ball(root, trim, s * 0.43, 0.88 + j * 0.17, 0.665 - j * 0.03, 0.036);
    if (o.region === 1) {
      // A wide sash with one end tucked over it.
      const sash = over(0.72, 1.02, 0.09);
      wrap(root, sash, halabi(kit, second));
      ball(root, second, 0.3, 0.87, 0.72, 0.13, 0.12, 0.1);
      put(root, "pot", second, 0.35, 0.7, 0.79, 0.12, 0.3, 0.05, -0.2, 0, 0.12);
    }
  }
  if (daqla) {
    const coat = over(0.3, 1.74, 0.065);
    wrap(root, coat, "~" + layer, 0.3);
    edges(root, coat, 0.3, honey, 0.04);
  }
  if (bisht) {
    const cloak = over(0.24, 1.8, 0.14);
    wrap(root, cloak, "~" + layer, 0.6);
    edges(root, cloak, 0.6, honey, 0.05);
  }
  if (farwa) {
    const coat = over(0.26, 1.76, 0.2);
    wrap(root, coat, "~" + layer, 0.5);
    wrap(root, over(0.28, 1.74, 0.16), "~" + ivory, 0.52);
    for (const s of [-1, 1])
      for (let j = 0; j < 19; j++) {
        const y = 0.36 + j * 0.078,
          w = girth(y) + 0.19;
        ball(
          root,
          j % 2 ? ivory : "#f6e3b8",
          s * Math.sin(0.5) * w,
          y,
          Math.cos(0.5) * w * deep,
          0.115,
          0.085,
          0.1,
        );
      }
  }
  const belt = (y: number, grow: number, paint: Paint) =>
    wrap(root, over(y - 0.085, y + 0.085, grow), paint);
  if (daqla && man) {
    // Two leather straps cross the chest over the belt.
    belt(0.86, 0.1, second);
    for (const s of [-1, 1]) {
      const strap: Point[] = [];
      for (let j = 0; j <= 6; j++) {
        const y = 1.68 - j * 0.13,
          x = s * (0.42 - j * 0.15),
          w = girth(y) + 0.1;
        strap.push([x, y, deep * Math.sqrt(Math.max(0.05, w * w - x * x))]);
      }
      line(root, second, strap, 0.058);
      for (const [x, y, z] of strap.slice(1, 6))
        ball(root, honey, x, y, z + 0.055, 0.034);
    }
    put(root, "soft", honey, 0, 0.86, 0.76, 0.24, 0.2, 0.08);
  }
  if (dagger) {
    // The sheath curves up at its tip, worn upright at the belt.
    belt(0.93, 0.06, second);
    for (let j = -3; j <= 3; j++)
      if (j) ball(root, honey, j * 0.16, 0.93, 0.7 - 0.012 * j * j, 0.034);
    line(
      root,
      "#6b3a1f",
      [
        [0, 1.0, 0.76],
        [0, 0.72, 0.86],
        [-0.09, 0.62, 0.89],
        [-0.23, 0.63, 0.88],
        [-0.3, 0.75, 0.85],
      ],
      0.082,
    );
    for (const p of [
      [0, 0.9, 0.795],
      [-0.02, 0.68, 0.87],
      [-0.3, 0.76, 0.85],
    ] as Point[])
      ball(root, silver, ...p, 0.1, 0.055, 0.1);
    rod(root, "#e0b071", [0, 0.99, 0.77], [0, 1.24, 0.75], 0.06);
    put(root, "soft", silver, 0, 1.27, 0.75, 0.25, 0.1, 0.12);
    ball(root, honey, 0, 1.12, 0.81, 0.036);
  }

  // Head covers. `crown` hair would push through cloth, `sides` hang below it.
  const veiled = woman || (girl && o.head === 2),
    kufiya = (man && o.head <= 2) || (boy && o.head === 3),
    turban = (man && o.head === 3) || (boy && o.head === 4),
    garland = (man && o.head === 4) || (boy && o.head === 5),
    cap = (man && o.head === 5) || (boy && o.head === 2),
    mandil =
      (woman && (o.head === 3 || o.head === 4)) || (girl && o.head === 3);
  const dome: Profile = rounded(
    [
      [1.0, 0.4],
      [0.97, 0.58],
      [0.87, 0.81],
      [0.65, 1.0],
      [0.34, 1.1],
      [0, 1.13],
    ],
    12,
  );
  const cloak: Profile = [
    ...rounded(
      [
        [1.21, -1.12],
        [1.14, -0.75],
        [1.07, -0.32],
        [1.03, 0.05],
        [1.0, 0.4],
      ],
      18,
    ),
    ...dome.slice(1),
  ];
  /** Half the angle left open at each height, closing above the brow. */
  const opening = (wide: number, top: number, square: number, hem = wide) =>
    cloak.map(([, y]) =>
      y >= top
        ? 0
        : y > 0
          ? wide * (1 - (y / top) ** square) ** (1 / square)
          : wide + ((hem - wide) * y) / -1.12,
    );
  if (kufiya) {
    const paint: Paint =
      man && o.head === 2 ? "~" + cover : shemagh(kit, cover);
    wrap(head, cloak, paint, opening(0.86, 0.47, 5), 0.93, -0.04);
    for (const y of [0.78, 0.9])
      put(
        head,
        "ring",
        "#211a20",
        0,
        y,
        -0.03,
        1.62 - y * 0.83,
        1.55 - y * 0.83,
        0.72,
        pi / 2,
      );
  }
  if (veiled) {
    // Black cloth frames the face under a coloured mandil.
    const scarf = mandil ? layer : cover;
    const face = opening(0.8, 0.52, 2.4, 0.5);
    wrap(head, cloak, "~" + scarf, face, 0.93, -0.04);
    ball(head, scarf, 0, -0.92, 0.07, 0.82, 0.36, 0.62);
    const cape: Profile = [
      [1.04, woman ? 1.26 : 1.02],
      [0.97, 1.48],
      [0.78, 1.7],
      [0.6, 1.86],
    ];
    wrap(root, cape, "~" + scarf, 0, 0.8);
    const stitch =
      o.region === 1 || girl || o.region === 2 ? (girl ? trim : honey) : "";
    if (stitch) {
      cloak.forEach(([r, y], j) => {
        if (y < -0.35 || y > 0.52) return;
        // Even beads along the opening, closer where it turns over the brow.
        const y1 = cloak[j + 1][1],
          steps = y > 0.3 ? 4 : 1;
        for (let k = 0; k < steps; k++)
          for (const s of [-1, 1]) {
            const t = k / steps,
              a = face[j] + (face[j + 1] - face[j]) * t;
            ball(
              head,
              stitch,
              s * Math.sin(a) * (r + 0.015),
              y + (y1 - y) * t,
              Math.cos(a) * (r + 0.015) * 0.93 - 0.04,
              0.036,
            );
          }
      });
      for (let j = -6; j <= 6; j++) {
        const a = j * 0.2;
        ball(
          root,
          stitch,
          1.05 * Math.sin(a),
          cape[0][1] + 0.03,
          0.84 * Math.cos(a),
          0.042,
        );
      }
    }
    if (girl)
      for (let j = 0; j < 3; j++)
        put(
          root,
          "block",
          trim,
          0,
          1.14 + j * 0.13,
          0.85 - j * 0.052,
          0.11,
          0.11,
          0.05,
          0,
          0,
          pi / 4,
        );
  }
  if (woman && o.head === 2) {
    // White mehrama: a folded band above the brow, over the wrapped veil.
    for (const s of [-1, 1])
      ball(head, cover, 0.38 * s, 0.68, 0.5, 0.6, 0.2, 0.42, -s * 0.3);
    ball(head, second, 0, 0.66, 0.9, 0.1, 0.1, 0.05);
  }
  if (mandil) {
    const top: Profile = dome.map(([r, y]) => [r ? r + 0.05 : 0, y + 0.05]);
    wrap(head, top, "~" + cover, 0, 0.95, -0.02);
    const back: Profile = cloak
      .slice(4, 20)
      .map(([r, y]): [number, number] => [r + 0.05, y + 0.05]);
    wrap(head, back, "~" + cover, girl ? 1.5 : 1.15, 0.95, -0.04);
    for (let j = -7; j <= 7; j++) {
      const a = j * 0.17;
      ball(
        head,
        ["#c5352f", "#2f8a5f", "#ee7f2d"][(j + 9) % 3],
        1.06 * Math.sin(a),
        0.48,
        1.01 * Math.cos(a) - 0.02,
        0.055,
      );
    }
  }
  if (woman && o.head === 4) {
    // A wide palm-straw hat with wool tassels.
    const hat = group(head, 0, 0.05, -0.08);
    hat.rotation.x = -0.1;
    wrap(
      hat,
      [
        [1.5, 0.66],
        [1.16, 0.8],
        [0.78, 0.9],
        [0.7, 1.2],
        [0.55, 1.42],
        [0, 1.5],
      ],
      "~#dcb163",
      0,
      0.96,
    );
    wrap(
      hat,
      [
        [0.81, 0.92],
        [0.77, 1.08],
      ],
      red,
      0,
      0.96,
    );
    for (const [r, y] of [
      [1.5, 0.66],
      [1.16, 0.81],
    ])
      put(hat, loop(0.02), "#b98438", 0, y, 0, r, r * 0.96, 1.6, pi / 2);
    for (let j = 0; j < 5; j++)
      ball(
        hat,
        ["#c5352f", "#2f8a5f", "#ee7f2d"][j % 3],
        0.83 * Math.sin(j * 1.257),
        0.97,
        0.8 * Math.cos(j * 1.257),
        0.1,
      );
  }
  if (woman && o.head === 5) {
    put(head, loop(0.085), red, 0, 0.52, -0.02, 1.0, 0.95, 1.15, pi / 2);
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.2;
      ball(
        head,
        j % 2 ? "#d5452f" : silver,
        1.05 * Math.sin(a),
        0.43,
        1.0 * Math.cos(a),
        0.075,
        0.085,
        0.035,
      );
    }
    for (const s of [-1, 1])
      for (let j = 0; j < 6; j++)
        ball(
          head,
          j % 2 ? "#d5452f" : silver,
          s * (0.87 + 0.025 * j),
          0.3 - 0.13 * j,
          0.62 - 0.02 * j,
          0.058,
        );
  }
  if (turban) {
    const paint = halabi(kit, cover),
      k = boy ? 0.94 : 1;
    wrap(
      head,
      [
        [0.8 * k, 0.72],
        [0.62 * k, 1.0],
        [0.32 * k, 1.13],
        [0, 1.16],
      ],
      "~" + ivory,
      0,
      0.96,
      -0.04,
    );
    for (const [y, r, x, z] of [
      [0.6, 0.86, 0.12, 0.1],
      [0.74, 0.8, -0.05, -0.16],
      [0.88, 0.68, 0.08, 0.12],
    ])
      put(
        head,
        loop(0.23),
        paint,
        0,
        y,
        -0.04,
        r * k,
        r * k * 0.97,
        0.92,
        pi / 2 + x,
        z,
      );
  }
  if (cap) {
    wrap(
      head,
      rounded(
        [
          [0.985, 0.43],
          [0.955, 0.63],
          [0.83, 0.86],
          [0.56, 1.03],
          [0.25, 1.1],
          [0, 1.11],
        ],
        14,
      ),
      "~" + cover,
      0,
      0.96,
      -0.03,
    );
    const stitch = cover === "#fffaf0" ? "#e6cd9c" : trim;
    for (const [y, r] of [
      [0.46, 0.985],
      [0.64, 0.957],
    ])
      put(head, loop(0.018), stitch, 0, y, -0.03, r, r * 0.96, 1, pi / 2);
    for (let j = 0; j < 22; j++)
      put(
        head,
        "block",
        stitch,
        0.975 * Math.sin(j * 0.2856),
        0.55,
        0.937 * Math.cos(j * 0.2856) - 0.03,
        0.07,
        0.07,
        0.03,
        0,
        j * 0.2856,
        pi / 4,
      );
  }
  if (garland) {
    put(head, loop(0.12), cover, 0, 0.55, -0.04, 0.93, 0.9, 1.05, pi / 2);
    for (let j = 0; j < 30; j++) {
      const a = j * 0.2094,
        y = 0.62 + 0.07 * Math.sin(j * 2.6);
      ball(
        head,
        j % 2 ? leaf : "#6d9b45",
        1.02 * Math.sin(a),
        y,
        0.98 * Math.cos(a) - 0.04,
        0.12,
        0.17,
        0.1,
        0.6 * Math.sin(j * 4.1),
      );
      if (j % 3 === 0)
        blossom(
          head,
          [1.09 * Math.sin(a), y + 0.07, 1.06 * Math.cos(a) - 0.04],
          0.1,
          ["#f0bd2e", white, "#d8432f", "#ee7f2d"][(j / 3) % 4],
        );
    }
  }
  if (girl && o.head === 5) {
    const metal = o.jewel === 3 ? silver : honey;
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.19;
      ball(
        head,
        metal,
        1.0 * Math.sin(a),
        0.62 - 0.06 * a * a,
        0.93 * Math.cos(a),
        0.075,
      );
    }
    for (let j = 0; j < 7; j++)
      ball(
        head,
        metal,
        0,
        0.72 + 0.4 * Math.sin(j * 0.22),
        0.82 - j * 0.13,
        0.055,
      );
    ball(head, metal, 0, 0.47, 0.91, 0.125, 0.145, 0.05);
    ball(head, red, 0, 0.47, 0.95, 0.055);
  }
  if (girl && o.head === 4)
    for (const s of [-1, 1]) {
      const knot: Point = [s * 0.64, 0.76, 0.6];
      for (const k of [-1, 1]) {
        put(
          head,
          "cone",
          cover,
          knot[0] + k * 0.17,
          knot[1] + 0.03,
          knot[2],
          0.18,
          0.34,
          0.075,
          0,
          0,
          k * (pi / 2 + 0.2),
        );
      }
      ball(head, second, knot[0], knot[1], knot[2] + 0.02, 0.095);
    }

  const bearded = man && o.beard !== 5;
  // Hair, wherever the cover leaves it showing.
  const style = man
    ? ["short", "wavy", "long"][o.cut]
    : boy
      ? ["smooth", "curly", "buzz", "spiky", "long"][o.cut]
      : ["braids", "straight", "curly", "tail", "buns", "bob"][o.cut];
  if (!veiled && !kufiya) {
    const crown = !turban && !cap && !mandil;
    const shorn = style === "buzz";
    globe(
      shorn ? mix(hair, skin, 0.22) : hair,
      shorn ? 0.075 : 0.12,
      shorn ? -0.05 : -0.1,
      shorn ? 0.952 : 1.0,
      0.96,
      shorn ? 0.9 : 0.94,
    );
    if (!shorn)
      for (const s of [-1, 1])
        ball(head, hair, 0.85 * s, 0.17, 0.25, 0.13, 0.36, 0.2);
    // A row of locks over the brow.
    if ((kid && !shorn && style !== "spiky" && crown) || (girl && mandil))
      for (let j = crown ? -2 : -1; j <= (crown ? 2 : 1); j++)
        ball(
          head,
          hair,
          j * 0.298,
          (crown ? 0.579 : 0.49) - 0.045 * Math.abs(j),
          0.625 - 0.037 * j * j,
          0.366,
          0.219,
          0.229,
          j * 0.27 + 0.21,
        );
    if ((style === "curly" || style === "wavy") && (crown || girl)) {
      const curly = style === "curly",
        n = curly ? 80 : 58,
        r = curly ? 0.215 : 0.24;
      for (let j = 0; j < n; j++) {
        const y = 1 - (2 * (j + 0.5)) / n,
          w = Math.sqrt(1 - y * y),
          x = w * Math.sin(j * 2.4),
          z = w * Math.cos(j * 2.4);
        // Grow one half and mirror it, clear of the face.
        if (x < 0 || (z > 0.22 && y < 0.55) || (!crown && y > 0.3)) continue;
        if (y < (girl ? -0.75 : 0.05)) continue;
        const out = girl && y < 0.3 ? 1.1 : curly ? 1 : 0.93;
        for (const s of [-1, 1])
          put(
            head,
            "bead",
            hair,
            s * x * 0.97 * out,
            y * 0.95 + 0.1,
            z * 0.9 - 0.09,
            r,
            curly ? r : r * 0.75,
            r,
          );
      }
    }
    if (style === "spiky" && crown)
      for (let j = 0; j < 30; j++) {
        const y = 1 - j / 38,
          w = Math.sqrt(1 - y * y),
          x = w * Math.sin(j * 2.4),
          z = w * Math.cos(j * 2.4);
        if (z > 0.5 && y < 0.55) continue;
        rod(
          head,
          hair,
          [x * 0.8, 0.1 + y * 0.8, z * 0.75 - 0.08],
          [x * 1.13, 0.16 + y * 1.17, z * 1.08 - 0.02],
          0.22,
          "cone",
        );
      }
    if (style === "long" || style === "straight" || style === "bob") {
      const end = style === "bob" ? -0.62 : girl ? -1.4 : -0.95;
      wrap(
        head,
        [
          [style === "bob" ? 0.93 : 1.0, end],
          [1.07, end + 0.3],
          [1.05, -0.1],
          [1.0, 0.3],
        ],
        "~" + hair,
        girl ? 0.98 : 1.2,
        0.94,
        -0.1,
      );
      if (girl || boy || !bearded)
        for (const s of [-1, 1])
          ball(
            head,
            hair,
            s * 0.87,
            (end - 0.05) / 2,
            0.36,
            0.13,
            -end / 2 + 0.14,
            0.16,
          );
    }
    if (style === "braids")
      for (const s of [-1, 1]) {
        for (let j = 0; j < 5; j++)
          ball(
            head,
            hair,
            s * (0.86 + 0.03 * Math.sin(j * 3)),
            -0.31 - 0.19 * j,
            0.17,
            0.2,
            0.22,
            0.215,
          );
        ball(head, trim, s * 0.86, -1.13, 0.17, 0.21, 0.09, 0.22);
        ball(head, hair, s * 0.86, -1.3, 0.17, 0.12, 0.16, 0.13);
      }
    if (style === "tail") {
      // Gathered high to one side, so it shows from the front.
      if (crown) {
        ball(head, trim, 0.56, 0.9, -0.42, 0.2, 0.17, 0.2, -0.7);
        for (let j = 0; j < 7; j++)
          ball(
            head,
            hair,
            0.74 + 0.5 * Math.sin(j * 0.42),
            1.04 - 0.05 * j - 0.028 * j * j,
            -0.46,
            0.27 - j * 0.017,
          );
      } else
        for (let j = 0; j < 5; j++)
          ball(head, hair, 0.3 + j * 0.12, -0.5 - j * 0.16, -0.95, 0.24);
    }
    if (style === "buns" && crown)
      for (const s of [-1, 1]) {
        ball(head, hair, s * 0.68, 0.93, -0.12, 0.37);
        put(
          head,
          "ring",
          trim,
          s * 0.57,
          0.78,
          -0.12,
          0.27,
          0.27,
          0.5,
          pi / 2,
          0,
          -s * 0.7,
        );
      }
  }

  // Friendly face: eyes with highlights, cheek tint and a curved smile.
  globe(skin, 0, 0.08, 0.932, 0.93, 0.868);
  if (!veiled && !kufiya && style !== "straight" && style !== "bob")
    for (const s of [-1, 1])
      ball(head, skin, 0.92 * s, -0.04, 0.1, 0.15, 0.215, 0.14);
  if (options.perfumeGuest) {
    // Narrower cheeks, arched brows, trimmed jaw and separate chin patch.
    head.scale.set(0.94, 1.06, 1);
    const black = "#20191b";
    for (const s of [-1, 1]) {
      ball(eyes, "#fff1df", s * 0.334, 0.017, 0.885, 0.151, 0.093, 0.053);
      ball(eyes, "#57362c", s * 0.327, 0.019, 0.925, 0.085, 0.091, 0.039);
      ball(eyes, "#191519", s * 0.327, 0.019, 0.953, 0.057, 0.061, 0.026);
      ball(eyes, white, s * 0.327 - 0.023, 0.048, 0.978, 0.021);
      line(
        head,
        black,
        [
          [s * 0.162, 0.214, 0.914],
          [s * 0.32, 0.269, 0.866],
          [s * 0.428, 0.265, 0.82],
          [s * 0.538, 0.2, 0.767],
        ],
        0.039,
      );
      ball(head, black, s * 0.317, 0.247, 0.872, 0.155, 0.047, 0.038, s * 0.16);
      ball(
        head,
        black,
        s * 0.156,
        -0.304,
        0.913,
        0.207,
        0.078,
        0.078,
        -s * 0.23,
      );
      ball(
        head,
        black,
        s * 0.316,
        -0.391,
        0.851,
        0.068,
        0.134,
        0.061,
        s * 0.28,
      );
      ball(
        head,
        black,
        s * 0.695,
        -0.362,
        0.552,
        0.119,
        0.394,
        0.118,
        -s * 0.39,
      );
      ball(head, black, s * 0.504, -0.604, 0.58, 0.254, 0.35, 0.166, -s * 0.62);
      ball(
        head,
        black,
        s * 0.261,
        -0.761,
        0.565,
        0.31,
        0.245,
        0.218,
        -s * 0.42,
      );
      ball(head, skin, s * 0.087, -0.193, 0.964, 0.073, 0.056, 0.074);
    }
    ball(head, skin, 0, -0.078, 0.94, 0.089, 0.194, 0.092);
    ball(head, skin, 0, -0.169, 1.008, 0.122, 0.095, 0.095);
    ball(head, black, 0, -0.858, 0.522, 0.375, 0.202, 0.219);
    ball(head, black, 0, -0.621, 0.767, 0.106, 0.143, 0.091);
    ball(head, "#b66552", 0, -0.442, 0.855, 0.17, 0.044, 0.033);
    line(
      head,
      "#622e25",
      [
        [-0.222, -0.387, 0.856],
        [-0.12, -0.421, 0.883],
        [0, -0.432, 0.89],
        [0.12, -0.421, 0.883],
        [0.222, -0.387, 0.856],
      ],
      0.021,
    );
    for (const s of [-1, 1])
      ball(
        root,
        "#292734",
        s * 0.199,
        1.66,
        0.459,
        0.217,
        0.113,
        0.054,
        s * 0.52,
      );
  } else {
    const tall = kid ? 0.144 : 0.116;
    for (const s of [-1, 1]) {
      ball(eyes, o.iris, 0.339 * s, 0.007, 0.887, 0.092, tall, 0.064);
      ball(eyes, ink, 0.339 * s, 0.007, 0.912, 0.054, tall * 0.64, 0.05);
      ball(eyes, white, 0.339 * s - 0.025, 0.05, 0.953, 0.027);
      if (!male)
        for (const k of [0, 1])
          rod(
            eyes,
            ink,
            [s * 0.4, 0.05 + k * 0.05, 0.9],
            [s * (0.475 - k * 0.02), 0.085 + k * 0.075, 0.872],
            0.014,
          );
      ball(
        head,
        man ? hair : mix(hair, ink, 0.25),
        0.362 * s,
        0.267,
        0.85,
        0.162,
        man ? 0.055 : 0.043,
        0.045,
        -s * 0.105,
      );
      ball(
        head,
        kid ? "#df765a" : "#c97255",
        0.51 * s,
        -0.175,
        0.778,
        0.116,
        0.055,
        0.034,
      );
    }
    ball(head, skin, 0, -0.144, 0.941, 0.106, 0.093, 0.088);
    const y = bearded ? -0.446 : -0.36;
    line(
      head,
      "#7b2a1c",
      [
        [-0.167, y + 0.042, 0.855],
        [-0.09, y - 0.017, 0.873],
        [0, y - 0.034, 0.876],
        [0.09, y - 0.017, 0.873],
        [0.167, y + 0.042, 0.855],
      ],
      0.025,
    );
    if (bearded) {
      const [full, lip, chin, light, long] = [0, 1, 2, 3, 4].map(
        (n) => o.beard === n,
      );
      const tone = light ? mix(hair, skin, 0.35) : hair;
      for (const s of [-1, 1]) {
        ball(
          head,
          tone,
          0.136 * s,
          -0.291,
          0.925,
          lip ? 0.23 : 0.195,
          light ? 0.05 : 0.088,
          light ? 0.045 : 0.076,
          -s * 0.24,
        );
        if (lip)
          ball(head, tone, 0.35 * s, -0.31, 0.86, 0.09, 0.055, 0.05, s * 0.5);
        if (full || long) {
          ball(
            head,
            tone,
            0.59 * s,
            -0.532,
            0.482,
            0.222,
            0.438,
            0.19,
            -s * 0.64,
          );
          ball(head, tone, 0.33 * s, -0.769, 0.51, 0.36, 0.355, 0.245);
        }
      }
      if (light) globe(tone, -0.16, 0, 0.955, 0.82, 0.862);
      if (full || long) ball(head, tone, 0, -0.898, 0.547, 0.474, 0.304, 0.27);
      if (long) {
        ball(head, tone, 0, -1.12, 0.6, 0.4, 0.42, 0.24);
        ball(head, tone, 0, -1.4, 0.66, 0.22, 0.32, 0.17);
      }
      if (chin) {
        ball(head, tone, 0, -0.76, 0.66, 0.2, 0.2, 0.15);
        ball(head, tone, 0, -0.9, 0.62, 0.13, 0.17, 0.11);
        for (const s of [-1, 1])
          ball(head, tone, s * 0.24, -0.47, 0.8, 0.055, 0.16, 0.055, s * 0.14);
      }
    }
  }
  if (o.face) {
    const frame = o.face === 1 ? "#995933" : "#2a2024";
    for (const s of [-1, 1]) {
      if (o.face === 1)
        put(head, "ring", frame, s * 0.357, 0.002, 0.94, 0.246, 0.207, 0.193);
      if (o.face === 2)
        line(
          head,
          frame,
          [
            [s * 0.13, 0.17, 0.97],
            [s * 0.6, 0.17, 0.9],
            [s * 0.58, -0.18, 0.9],
            [s * 0.16, -0.18, 0.97],
            [s * 0.13, 0.17, 0.97],
          ],
          0.03,
        );
      if (o.face === 3) {
        ball(head, frame, s * 0.35, 0, 0.93, 0.255, 0.2, 0.06, 0, 0.02);
        ball(
          head,
          "#6d6a80",
          s * 0.35 - 0.08,
          0.07,
          0.982,
          0.07,
          0.035,
          0.02,
          0.5,
        );
      }
      rod(head, frame, [s * 0.59, 0.04, 0.9], [s * 0.93, 0.06, 0.2], 0.022);
    }
    rod(head, frame, [-0.14, 0.02, 0.965], [0.14, 0.02, 0.965], 0.026);
  }

  // Necklaces lie over the veil or the dress.
  if (o.jewel > 1) {
    const out = veiled ? 0.87 : farwa ? 0.74 : 0.72,
      top = veiled ? 1.3 : 1.18;
    const hang = (w: number, drop: number, n: number) =>
      Array.from({ length: n }, (_, j): Point => {
        const k = (2 * j) / (n - 1) - 1,
          y = top - drop + (0.42 + drop * 0.7) * k * k;
        return [w * k, y, out - (y - top) * 0.42 - 0.16 * k * k];
      });
    if (o.jewel === 2) {
      for (const p of hang(0.5, 0, 13)) ball(root, honey, ...p, 0.056);
      for (const [j, p] of hang(0.58, 0.2, 15).entries()) {
        ball(root, honey, ...p, 0.05);
        if (j > 3 && j < 11 && j % 2)
          ball(root, honey, p[0], p[1] - 0.1, p[2] + 0.02, 0.05, 0.075, 0.03);
      }
      ball(root, honey, 0, top - 0.33, out + 0.09, 0.13, 0.14, 0.05);
      ball(root, red, 0, top - 0.33, out + 0.135, 0.055);
    } else if (o.jewel === 3) {
      for (const [drop, n] of [
        [0, 13],
        [0.2, 15],
      ])
        for (const [j, p] of hang(0.5 + drop * 0.4, drop, n).entries())
          ball(root, j % 3 === 1 ? "#d5452f" : silver, ...p, 0.06);
      rod(
        root,
        silver,
        [-0.17, top - 0.32, out + 0.09],
        [0.17, top - 0.32, out + 0.09],
        0.07,
      );
      for (const x of [-0.12, 0, 0.12])
        ball(root, "#d5452f", x, top - 0.44, out + 0.12, 0.04);
    } else
      for (const [j, p] of hang(0.56, 0.16, 19).entries()) {
        ball(root, j % 2 ? leaf : "#6d9b45", ...p, 0.085, 0.12, 0.07, j);
        if (j % 3 === 0) ball(root, white, p[0], p[1], p[2] + 0.08, 0.055);
      }
  }

  // The arm that waves, then the one that lifts whatever it holds.
  const side = man || girl ? -1 : 1;
  const hand = side * 0.22;
  const arm = group(root, 0.671 * side, 1.56, 0.085);
  rod(arm, sleeve, [0, 0, 0], [side * 0.294, -0.594, 0.248], 0.247, "pot");
  ball(arm, sleeve, 0, 0, 0, 0.25);
  ball(arm, sleeve, side * 0.29, -0.57, 0.25, 0.207);
  rod(
    arm,
    cuff,
    [side * 0.29, -0.57, 0.25],
    [hand, -0.75, 0.739],
    farwa ? 0.25 : 0.217,
  );
  const cuffs =
    !male && o.pattern ? colors.slice(0, 3) : [daqla ? honey : trim];
  cuffs.forEach((color, j) =>
    ball(
      arm,
      farwa ? ivory : color,
      hand + side * 0.01 * j,
      -0.74 + j * 0.022,
      0.727 - j * 0.09,
      0.228,
      0.216,
      farwa ? 0.11 : 0.06,
      0,
      0.24,
    ),
  );
  ball(arm, skin, side * 0.2, -0.77, 0.875, 0.177, 0.155, 0.196);
  ball(arm, skin, side * 0.063, -0.723, 0.878, 0.086, 0.087, 0.144);

  const shoulder = group(root, -side * 0.616, 1.585, 0.02),
    upper = group(shoulder, side * 0.616, -1.585, -0.02);
  rod(
    upper,
    sleeve,
    [-side * 0.616, 1.585, 0.02],
    [-side * 0.837, 0.884, 0.371],
    0.259,
  );
  ball(upper, sleeve, -side * 0.63, 1.57, 0.03, 0.25);
  ball(upper, cuff, -side * 0.82, 0.889, 0.371, 0.26);
  // Rotate the complete forearm, hand and held item together around the elbow.
  const elbow = group(upper, -side * 0.82, 0.889, 0.371),
    forearm = group(elbow, side * 0.82, -0.889, -0.371);
  rod(
    forearm,
    cuff,
    [-side * 0.82, 0.889, 0.371],
    [-side * 0.46, 0.903, 0.77],
    farwa ? 0.245 : 0.223,
  );
  for (const [j, color] of cuffs.entries())
    put(
      forearm,
      loop(0.2),
      farwa ? ivory : color,
      -side * (0.475 + j * 0.06),
      0.903,
      0.752 - j * 0.067,
      0.19,
      0.19,
      0.19,
      0,
      -side * 0.735,
    );
  ball(forearm, skin, -side * 0.398, 0.916, 0.882, 0.19);

  const grip = -side * 0.408;
  let bottle: T.Group | undefined;
  /** An open palm with curled fingers, for things that stand on it. */
  function palm() {
    const at = group(forearm, -side * 0.49, 0.91, 1.06);
    ball(at, skin, 0, -0.016, -0.014, 0.219, 0.093, 0.204);
    ball(at, skin, -side * 0.18, 0.115, 0.08, 0.118, 0.144, 0.143);
    ball(at, skin, side * 0.154, 0.085, 0.117, 0.104, 0.113, 0.134);
    for (let finger = 0; finger < 2; finger++)
      ball(
        at,
        skin,
        -side * (0.144 + finger * 0.01),
        0.085 + finger * 0.091,
        0.19,
        0.104,
        0.054,
        0.066,
      );
    return at;
  }
  if (options.perfume || o.hold === 2) {
    const at = palm();
    bottle = kit.perfume();
    bottle.scale.setScalar(kid ? 0.61 : 0.57);
    at.add(bottle);
  } else if (o.hold === 0) {
    put(forearm, "pot", ivory, grip, 1.098, 0.963, 0.154, 0.266, 0.154, pi);
    put(forearm, "rod", honey, grip, 1.191, 0.963, 0.156, 0.032, 0.156);
    put(forearm, "rod", wood, grip, 1.232, 0.963, 0.133, 0.012, 0.133);
  } else if (o.hold === 3) {
    for (let j = 0; j < 17; j++) {
      const a = (j / 17) * 2 * pi;
      ball(
        forearm,
        j % 6 ? "#c9701d" : honey,
        grip + 0.17 * Math.sin(a),
        0.79 + 0.21 * Math.cos(a),
        1.1 - 0.09 * Math.cos(a),
        0.05,
      );
    }
    rod(forearm, honey, [grip, 0.57, 1.19], [grip, 0.44, 1.25], 0.026);
    put(forearm, "cone", red, grip, 0.4, 1.27, 0.06, 0.16, 0.06);
  } else if (o.hold === 4) {
    const top: Point = [grip - side * 0.05, 1.42, 1.05];
    line(forearm, leaf, [[grip, 0.72, 0.99], [grip, 1.06, 1.05], top], 0.026);
    for (const s of [-1, 1])
      ball(
        forearm,
        leaf,
        grip + s * 0.09,
        1.16 + s * 0.05,
        1.05,
        0.1,
        0.045,
        0.06,
        s * 0.6,
      );
    for (let j = 0; j < 6; j++)
      ball(
        forearm,
        j % 2 ? "#d8432f" : "#b5202f",
        top[0] + 0.085 * Math.sin(j * 1.047),
        top[1] + 0.02,
        top[2] + 0.085 * Math.cos(j * 1.047),
        0.095,
        0.12,
        0.095,
      );
    ball(forearm, "#e8604a", top[0], top[1] + 0.08, top[2], 0.085);
  } else if (o.hold === 5) {
    const at = palm();
    put(at, "pot", honey, 0, 0.11, 0, 0.2, 0.09, 0.2);
    put(at, "rod", "#ffe58a", 0, 0.31, 0, 0.125, 0.32, 0.125);
    for (let j = 0; j < 6; j++)
      rod(
        at,
        honey,
        [0.15 * Math.sin(j * 1.047), 0.14, 0.15 * Math.cos(j * 1.047)],
        [0.15 * Math.sin(j * 1.047), 0.48, 0.15 * Math.cos(j * 1.047)],
        0.017,
      );
    put(at, "cone", honey, 0, 0.58, 0, 0.21, 0.2, 0.21);
    put(at, "ring", honey, 0, 0.74, 0, 0.075, 0.075, 0.12);
  } else if (o.hold === 6) {
    const at = palm();
    put(at, "pot", wood, 0, 0.12, 0, 0.19, 0.12, 0.19);
    put(at, "pot", honey, 0, 0.32, 0, 0.235, 0.3, 0.235, pi);
    for (const s of [-1, 1])
      put(
        at,
        "block",
        wood,
        s * 0.1,
        0.33,
        0.165,
        0.09,
        0.09,
        0.05,
        0,
        0,
        pi / 4,
      );
    for (let j = 0; j < 5; j++)
      ball(
        at,
        j % 2 ? "#ef6a24" : "#38242a",
        0.1 * Math.sin(j * 1.257),
        0.48,
        0.1 * Math.cos(j * 1.257),
        0.075,
      );
  }
  return {
    root,
    head,
    eyes,
    arm,
    shoulder,
    elbow,
    side,
    bottle,
    kid,
    /** Swap the folded knees for a robe down to the ground. */
    stand(up: boolean) {
      if (!robe) return;
      lap.visible = !up;
      robe.visible = up;
    },
  };
}
export type Figure = ReturnType<typeof figure>;
