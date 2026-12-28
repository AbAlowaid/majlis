import { landscape, parapet, palettes, windowFrame, marquee } from "./regions";
import { life } from "./life";
import { village } from "./Village";
import type { Look } from "../config";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { config, platinumAt } from "../config";
import {
  fabric,
  workshop,
  group,
  honey,
  red,
  teal,
  wood,
  ivory,
  pi,
  type Tools,
  type Point,
} from "./craft";
import { receiver } from "./crt";
import { relatives } from "./family";
import { texture } from "./art";
// Woven diamonds and stepped bands, used on the central carpet and back cushions.
function textile(style: number) {
  const map = new T.CanvasTexture(
    texture(512, 512, (c) => {
      c.fillStyle = palettes[style][0];
      c.fillRect(0, 0, 512, 512);
      const gold = palettes[style][2],
        ivory = "#fec489",
        dark = "#291421";
      function diamond(x: number, y: number, d: number, color: string) {
        c.beginPath();
        c.moveTo(x - d, y);
        c.lineTo(x, y - d);
        c.lineTo(x + d, y);
        c.lineTo(x, y + d);
        c.closePath();
        c.fillStyle = color;
        c.fill();
      }
      for (let side = 0; side < 4; side++) {
        c.translate(512, 0);
        c.rotate(Math.PI / 2);
        for (const y of [5, 10, 47, 51, 66, 70]) {
          c.fillStyle = y === 51 ? dark : gold;
          c.fillRect(y, y, 512 - 2 * y, 2);
        }
        for (let j = 0; j < 13; j++) {
          diamond(42 + j * 36, 29, 16, dark);
          diamond(42 + j * 36, 29, 10, ivory);
          diamond(42 + j * 36, 29, 6, "#97372a");
        }
        for (let i = 0; i < 6; i++)
          diamond(88 + i * 12, 88 + i * 12, 7, i % 2 ? gold : dark);
      }
      for (let i = 0; i < 8; i++) {
        c.save();
        c.translate(256, 256);
        c.rotate((i * Math.PI) / 4);
        diamond(0, 110, 55, gold);
        diamond(0, 110, 48, dark);
        diamond(0, 110, 31, ivory);
        diamond(0, 110, 20, "#842831");
        c.restore();
      }
      for (const [i, d] of [83, 76, 59, 48, 34, 16].entries())
        diamond(256, 256, d, [dark, ivory, dark, gold, "#802328", ivory][i]);
      for (let y = 0; y < 512; y += 3) {
        c.fillStyle = "#00000024";
        c.fillRect(0, y, 512, 1);
      }
      const g = c.createRadialGradient(250, 175, 65, 256, 256, 360);
      g.addColorStop(0, "#ffd8890a");
      g.addColorStop(1, "#1c071393");
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
    }),
  );
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshLambertMaterial({ map });
}

// Folded date leaves with separate leaflets on both sides of the spine.
function palmFronds() {
  const v: number[] = [],
    colors: number[] = [];
  for (let j = 0; j < 16; j++) {
    const a = j * 2.4,
      l = 3.5 + (j % 5) * 0.43,
      arch = 2.4 + (j % 3) * 0.29,
      droop = 1.2 + j * 0.262;
    const point = (s: number, w = 0) => [
      s * l * Math.cos(a) + w * Math.sin(a),
      s * arch * 1.65 - s * s * droop - 0.52 * Math.abs(w),
      s * l * Math.sin(a) - w * Math.cos(a),
    ];
    for (let n = 0; n < 16; n++) {
      const s = n / 16,
        width = 0.58 * Math.sin(pi * (s + 0.03)) ** 0.55;
      for (const side of [-1, 1]) {
        v.push(
          ...point(s),
          ...point(s + 0.074),
          ...point(s + 0.18, width * side),
        );
        const tint = new T.Color(
          ["#648237", "#73933d", "#96a84b", "#507333", "#839b41"][
            (j + (n % 3)) % 5
          ],
        );
        colors.push(
          ...tint.toArray(),
          ...tint.toArray(),
          ...tint.multiplyScalar(1.22).toArray(),
        );
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
type Switches = { door: boolean };
function house(
  switches: Switches,
  b: Tools,
  root: T.Group,
  night: boolean,
  region: number,
  period: number,
) {
  const { put, box, rod, ball, line, target, shadow } = b;
  let seed = 29;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mud = fabric(512, (c) => {
    c.fillStyle = ["#e9af70", "#efdfbc", "#d8c68c", "#ad8366", "#be8058"][
      region
    ];
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 15500; i++) {
      c.fillStyle = i % 2 ? "#fff3c530" : "#85441b20";
      c.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 2);
    }
    if (region === 3)
      for (let row = 0; row < 15; row++)
        for (let col = 0; col < 10; col++) {
          c.fillStyle = ["#34293158", "#eee5c637", "#39262627"][
            (row * 7 + col) % 3
          ];
          c.fillRect(col * 64 - (row % 2) * 32, row * 36, 62, 34);
        }
    for (let j = 0; j < 9; j++) {
      c.fillStyle = "#b06c2912";
      c.fillRect(0, j * 64, 512, 2);
      c.fillStyle = "#ffecc61c";
      c.fillRect(0, j * 64 + 2, 512, 2);
    }
  });
  const leaf = palmFronds(),
    leafMaterial = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
  const trees: T.Group[] = [];
  const crownPosition = new T.Vector3();
  function palm(parent: T.Object3D, x: number, z: number, h: number) {
    const o = group(parent);
    o.userData.crown = new T.Vector3(x, h, z);
    trees.push(o);
    for (let i = 0; i < 13; i++) {
      const y = ((i + 0.5) * h) / 13;
      put(
        o,
        "pot",
        i % 2 ? "#98633a" : "#8a542d",
        x + y * y * 0.006,
        y,
        z,
        0.605 - i * 0.016,
        h / 12,
        0.6 - i * 0.016,
        pi,
      );
      put(
        o,
        "rod",
        "#ba8550",
        x + y * y * 0.006,
        y + 0.022 * h,
        z,
        0.55 - i * 0.014,
        0.08,
        0.55 - i * 0.014,
      );
    }
    const crown = x + h * h * 0.006;
    put(o, leaf, leafMaterial, crown, h, z, 1.13, 1, 1.13, 0, x);
    for (let i = 0; i < 5; i++) {
      const a = 2.4 * i;
      ball(
        o,
        i % 2 ? "#b55a1e" : "#ee9a2a",
        crown + 0.64 * Math.sin(a),
        h - 0.67,
        z + 0.64 * Math.cos(a),
        0.23,
        0.59,
        0.235,
      );
    }
    shadow(o, x, z, 3.7, 3.7);
  }
  function jar(o: T.Object3D, x: number, z: number, s: number) {
    const c = "#b95d37";
    ball(o, c, x, 0.75 * s, z, s * 0.62, s * 0.79, s * 0.62);
    put(o, "rod", c, x, s * 1.34, z, s * 0.33, s * 0.61, s * 0.33);
    put(
      o,
      "ring",
      "#94421f",
      x,
      s * 1.625,
      z,
      s * 0.367,
      s * 0.367,
      0.6 * s,
      pi / 2,
    );
    put(o, "rod", "#5b321e", x, 1.634 * s, z, s * 0.31, 0.015, s * 0.31);
    for (const k of [0.81, 0.95])
      put(o, "rod", ivory, x, s * k, z, s * 0.625, 0.041 * s, s * 0.625);
    shadow(o, x, z, 2 * s, 2 * s);
  }
  const goldLamp = new T.MeshBasicMaterial({
    color: night ? "#fffad9" : "#ffda8a",
  });
  const walls: T.Group[] = [];
  const gate: T.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const o = group(root);
    o.rotation.y = (i * pi) / 2;
    walls.push(o);
    const front = i === 0,
      back = i === 2;
    const z = -13,
      H = front ? 8.75 : back ? 1.2 : 6.22;
    function wall(x: number, w: number, h: number, y = 0) {
      box(o, mud, x, y + h / 2, z, w, h, 1.1);
      box(o, "#cb8044", x, y + h - 0.51, z + 0.54, w, 0.19, 0.2);
      box(o, ivory, x, y + h, z, w + 0.012, 0.24, 1.28);
      if (region !== 0) {
        parapet(o, b, region, x, w, y + h, h);
        return;
      }
      const steps = Math.max(2, Math.floor(w / 2.2));
      for (let j = 0; j < steps; j++) {
        const px = x + ((j + 0.5) / steps - 0.5) * w;
        for (let k = 0; k < 3; k++)
          box(
            o,
            ivory,
            px,
            y + h + 0.23 + 0.239 * k,
            z,
            1.16 - k * 0.29,
            0.255,
            0.8,
          );
        for (const s of [-1, 1])
          put(
            o,
            "flag",
            "#6c381e",
            px + s * 0.37,
            y + h - 1.12,
            z + 0.566,
            0.303,
            0.045,
            0.303,
            -pi / 2,
            pi,
          );
        rod(
          o,
          wood,
          [px, y + h - 1.91, z + 0.46],
          [px, y + h - 1.91, z + 1.04],
          0.106,
        );
      }
    }
    if (front) {
      if (region === 4)
        for (let j = -12; j <= 12; j++)
          box(
            o,
            j % 2 ? wood : ivory,
            j,
            8.33,
            z + 0.72,
            0.7,
            0.62,
            0.14,
            0,
            pi / 4,
          );
      for (const s of [-1, 1]) {
        wall(s * 8.15, 11.7, H);
        box(o, ivory, 2.49 * s, 3.43, z + 0.674, 0.44, 6.86, 0.34);
        box(o, "#843a1e", 2.29 * s, 3.3, z + 0.746, 0.218, 6.6, 0.35);
        const hinge = group(o, 2.23 * s, 0, z + 0.77);
        gate.push(hinge);
        for (let j = 0; j < 7; j++)
          box(
            hinge,
            ["#146861", "#35608c", "#387055", "#913242", "#673126"][region],
            -s * (0.16 + j * 0.316),
            3.26,
            0,
            0.316,
            6.52,
            0.21,
          );
        for (let j = 0; j <= 5; j++) {
          const y = 0.23 + j * 1.209;
          box(hinge, "#073f3c", -s * 1.115, y, 0.146, 2.19, 0.196, 0.142);
          for (let k = 0; k < 6; k++)
            ball(hinge, honey, -s * (0.21 + k * 0.35), y, 0.225, 0.05);
          if (j === 5) break;
          for (let k = 0; k < 2; k++) {
            const x = -s * (0.54 + k * 1.09);
            for (const a of [0, pi / 4])
              box(
                hinge,
                palettes[region][k],
                x,
                y + 0.61,
                0.122,
                0.594,
                0.594,
                0.052,
                0,
                a,
              );
            for (let t = 0; t < 8; t += region === 0 ? 1 : 2)
              box(
                hinge,
                t % 2 ? honey : ivory,
                x + 0.233 * Math.sin((t * pi) / 4),
                y + 0.61 + 0.233 * Math.cos((t * pi) / 4),
                0.174,
                0.086,
                0.296,
                0.04,
                0,
                (-t * pi) / 4,
              );
            ball(hinge, honey, x, y + 0.61, 0.217, 0.109);
          }
        }
        put(hinge, "ring", honey, -s * 1.84, 2.87, 0.262, 0.215, 0.264, 0.34);
        ball(hinge, honey, -s * 1.84, 3.132, 0.254, 0.109);
        target(hinge, "door", -s * 1.1, 3.25, 0, 2.2, 6.5, 0.38);
        jar(o, 3.64 * s, -10.97, 1.52);
        jar(o, 4.86 * s, -10.65, 1.04);
      }
      target(o, "door", 0, 3.28, -12.14, 4.66, 6.55, 0.41);
      wall(0, 4.6, 3.86, 6.59);
      box(o, wood, 0, 6.59, z + 0.699, 5.13, 0.28, 0.85);
      box(o, ivory, 0, 6.96, z + 0.704, 5.7, 0.36, 0.82);
      for (let t = -3; t <= 3; t++)
        box(
          o,
          t % 2 ? teal : red,
          t * 0.645,
          7.62,
          z + 0.58,
          0.415,
          0.415,
          0.12,
          0,
          pi / 4,
        );
      box(o, "#df9956", 0, 0.06, -12.42, 5.18, 0.15, 2.4);
    } else wall(0, 27, H);
    for (const s of [-1, 1]) {
      if (!back) {
        const x = s * 6.41,
          y = front ? 4.415 : 2.7;
        windowFrame(o, b, region, x, y);
        box(o, ivory, x, y, z + 0.64, 3.05, 3.45, 0.28);
        box(o, wood, x, y, z + 0.837, 2.76, 3.14, 0.23);
        box(o, "#4e291e", x, y, z + 0.963, 2.45, 2.81, 0.09);
        if (front && s < 0) {
          target(o, "window", x, y, -11.31, 2.8, 2.9, 0.25);
        } else {
          for (let k = -3; k <= 3; k++)
            box(
              o,
              region === 1 ? "#185761" : "#b36738",
              x + k * 0.357,
              y,
              z + 1.067,
              0.1,
              2.82,
              0.14,
            );
          for (let k = -1; k <= 1; k++)
            box(o, "#8e4827", x, y + k * 0.79, z + 1.16, 2.75, 0.16, 0.16);
        }
        box(o, wood, x, y - 1.712, z + 1.04, 3.32, 0.24, 0.96);
        if (region !== 1 && region !== 2)
          for (const d of [-1, 1]) {
            box(
              o,
              "#995533",
              x + d * 1.991,
              y,
              z + 0.985,
              1.03,
              3.03,
              0.19,
              -d * 0.31,
            );
            for (const m of [-1, 1])
              box(
                o,
                wood,
                x + d * 1.991,
                y + 0.91 * m,
                z + 1.081,
                1.07,
                0.18,
                0.13,
                -d * 0.31,
              );
          }
      }
      if ((front || back) && region !== 4)
        palm(o, (front ? 8.85 : 9.54) * s, -9, front ? 10.77 + 1.09 * s : 8.41);
      if (i === 1 || back) {
        // Beside the sofas, not inside them.
        if (back) {
          jar(o, s * 7.2, -10, 1.3);
          jar(o, s * 8.35, -10.25, 0.83);
        } else if (s > 0) {
          jar(o, 3.4, -10, 1.47);
          jar(o, 4.65, -10.25, 0.83);
        }
      }
    }
    if (!back) {
      const height = front ? 9.27 : 6.86;
      function pt(t: number): Point {
        return [t * 10.4, height - 2.39 + 2.39 * t * t, -8.85];
      }
      for (let j = 0; j < 24; j++) {
        const t = j / 12 - 1,
          [x, y, z1] = pt(t + 0.0416);
        rod(o, wood, pt(t), pt(t + 1 / 12), 0.037);
        put(
          o,
          "flag",
          palettes[region][j % 5],
          x,
          y - 0.355,
          z1,
          0.563,
          0.065,
          0.66,
          pi / 2,
          0,
          -t * 0.45,
        );
        if (j % 2 === 0)
          ball(o, goldLamp, x + 0.416, y - 0.1, z1 + 0.11, 0.093);
      }
    }
  }
  const outside = village(
    root,
    b,
    region,
    period,
    leaf,
    leafMaterial,
    walls[0],
  );
  palm(root, 3, -23, 10.9);
  palm(root, -3.1, -19.4, 8.52);
  // A shaded lane, seen through the hinged doors and from the high camera.
  for (const s of [-1, 1]) {
    box(root, mud, s * 6, 2.2, -19, 4.8, 4.4, 10.2);
    box(root, ivory, s * 6, 4.44, -19, 4.89, 0.22, 10.38);
    for (let j = 0; j < 4; j++) {
      box(root, wood, 3.58 * s, 2.6, -15.65 - j * 2.08, 0.25, 1.5, 1.15);
      box(root, teal, 3.43 * s, 2.6, -15.65 - j * 2.08, 0.05, 1.31, 0.99);
    }
  }
  box(root, mud, 0, 3.22, -25.68, 11.6, 6.44, 0.96);
  box(root, ivory, 0, 6.48, -25.68, 11.68, 0.22, 1.18);
  box(root, ivory, 0, 1.98, -25.1, 3.41, 4.18, 0.23);
  box(root, teal, 0, 1.9, -24.94, 2.95, 3.8, 0.16);
  for (let j = -2; j < 3; j++)
    box(root, wood, 0, 2 + j * 0.675, -24.81, 2.9, 0.09, 0.078);
  jar(root, -1.8, -17, 1.3);
  jar(root, 1.6, -20, 0.85);
  for (let j = -3; j <= 3; j++)
    put(
      root,
      "flag",
      "#67351e",
      j,
      5.41,
      -25.18,
      0.32,
      0.058,
      0.32,
      -pi / 2,
      pi,
    );

  landscape(root, b, region, period);
  let angle = switches.door ? 1.48 : 0;
  return {
    outside,
    life: life(root, walls[0], b, region, night),
    sign: marquee(walls[0], b, region),
    toggle() {
      switches.door = !switches.door;
    },
    update(camera: T.Camera, dt: number, reduced: boolean, visiting: boolean) {
      for (let i = 0; i < walls.length; i++) {
        const a = (i * pi) / 2;
        walls[i].visible =
          camera.position.z * Math.cos(a) + camera.position.x * Math.sin(a) >
            -7.58 || camera.position.y > 16.5;
      }
      // Cut away foreground palms when the orbit passes under their leaves.
      for (const tree of trees) {
        tree.updateWorldMatrix(true, false);
        crownPosition.copy(tree.userData.crown).applyMatrix4(tree.matrixWorld);
        tree.visible = crownPosition.distanceToSquared(camera.position) > 105;
      }
      angle +=
        ((switches.door || visiting ? 1.48 : 0) - angle) *
        (reduced ? 1 : 1 - Math.exp(-dt * 5));
      gate.forEach((g, i) => (g.rotation.y = i ? angle : -angle));
    },
  };
}

export function courtyard(
  scene: T.Scene,
  period: number,
  look: Look,
  count: number,
  hit: T.Mesh[],
  host: boolean,
  entrance: boolean,
  switches: Switches,
) {
  const night = period === 3,
    region = look.region ?? 0;
  const b = workshop(hit),
    root = group(scene, 0, -1.89, 0);
  const { box, ball, rod, put, line, shadow, target } = b;
  const sky = new T.Mesh(
    new T.SphereGeometry(76, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        high: {
          value: new T.Color(
            ["#60b8de", "#479ee5", "#ad5985", "#101839"][period],
          ),
        },
        low: {
          value: new T.Color(
            ["#fff6ce", "#d8efff", "#ffb452", "#514570"][period],
          ),
        },
      },
      vertexShader: `varying float height;void main(){height=position.y/76.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float height;uniform vec3 high,low;void main(){gl_FragColor=vec4(mix(low,high,smoothstep(-.05,.46,height)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  const ground = new T.Mesh(
    new T.PlaneGeometry(110, 110),
    new T.MeshLambertMaterial({
      color: ["#f1c991", "#efddc5", "#e3d6ad", "#a69381", "#d79e69"][region],
    }),
  );
  ground.rotation.x = -pi / 2;
  ground.receiveShadow = true;
  root.add(ground);
  for (let i = -6; i <= 6; i++) {
    const line = region === 4 ? "#bd8054" : "#927351";
    box(root, line, i * 2, 0.003, 0, 0.018, 0.005, 26);
    box(root, line, 0, 0.003, i * 2, 26, 0.005, 0.018);
  }
  const home = house(switches, b, root, night, region, period);
  const rug = textile(region);
  rug.color.set([0xffffff, 0x8fcaff, 0x86ffc4, 0xffadff, 0xedbc83][region]);
  if (count >= 3) {
    // It ends behind the fire and the cat.
    box(root, rug, 0, 0.036, -0.65, 14.5, 0.048, 10.5);
    for (let j = -46; j <= 46; j++)
      box(
        root,
        j % 2 ? ivory : "#d68f4d",
        j * 0.153,
        0.047,
        4.75,
        0.055,
        0.045,
        0.37,
      );
  }
  const woven = fabric(256, (c) => {
    c.fillStyle = ["#ab231e", "#205473", "#266d56", "#612656", "#733128"][
      region
    ];
    c.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 2; j++) {
      const y = 64 + 128 * j;
      for (const s of [-1, 1]) {
        c.fillStyle = "#361b20";
        c.fillRect(0, y + 41 * s - 10, 256, 20);
        c.fillStyle = "#f6d49c";
        c.fillRect(0, y + 41 * s - 3, 256, 6);
        c.fillRect(0, y + 55 * s - 1, 256, 3);
      }
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(i * 64, y);
        c.rotate(region === 1 ? 0 : pi / 4);
        for (const [idx, r] of [22, 16, 12, 6].entries()) {
          c.fillStyle = ["#351522", "#ffe2a2", palettes[region][2], "#fff4bf"][
            idx
          ];
          c.fillRect(-r, -r, 2 * r, 2 * r);
        }
        c.restore();
      }
    }
  });
  function sofa(x: number, z: number, a: number, n: number) {
    const o = group(root, x, 0, z);
    o.rotation.y = a;
    const backrest = group(o);
    for (let j = 0; j < n; j++) {
      const dx = (j - (n - 1) * 0.5) * 2.87;
      put(o, "soft", palettes[region][0], dx, 0.37, 0, 2.91, 0.6, 2.76);
      put(backrest, "soft", woven, dx, 1.287, -1.15, 2.84, 1.931, 0.573, -0.14);
      box(o, woven, dx, 0.323, 1.38, 2.868, 0.41, 0.047);
      for (const y of [0.161, 0.542])
        box(o, honey, dx, y, 1.418, 2.86, 0.026, 0.033);
      if (!j || j === n - 1) {
        const gen = j === 0 ? -1 : 1;
        put(o, "soft", woven, dx + gen * 0.94, 1.01, 0.15, 0.86, 0.86, 2.39);
        put(
          o,
          "soft",
          teal,
          dx + gen * 0.44,
          1.39,
          -0.338,
          1.153,
          1.2,
          0.476,
          -0.13,
          0.2 * gen,
          0.26 * gen,
        );
        box(
          o,
          honey,
          dx + gen * 0.44,
          1.39,
          -0.02,
          0.41,
          0.41,
          0.036,
          0.2 * gen,
          0.785,
        );
      }
    }
    shadow(o, 0, 0.22, n * 3.9, 5.4, 0.077);
    return backrest;
  }
  const familyBack = sofa(0, -4.74, 0, 5);
  for (const s of [-1, 1]) sofa(8.5 * s, 3, (-pi / 2) * s, 2);
  sofa(0, 10.7, pi, 4);
  shadow(root, 0, 1.1, 11.7, 8.86, 0.086);

  function buildFamily(current: Look, greet: boolean) {
    const parent = group(root),
      targets: T.Mesh[] = [],
      tools = workshop(targets);
    const family = relatives(
      parent,
      tools,
      host,
      greet,
      count >= platinumAt,
      current,
    );
    tools.finish();
    hit.push(...targets);
    return {
      ...family,
      remove() {
        for (const target of targets) {
          const i = hit.indexOf(target);
          if (i >= 0) hit.splice(i, 1);
        }
        parent.removeFromParent();
        const mats = new Set<T.MeshLambertMaterial>(),
          geos = new Set<T.BufferGeometry>();
        parent.traverse((o) => {
          if (o instanceof T.InstancedMesh) o.dispose();
          if (o instanceof T.Mesh || o instanceof T.Sprite) {
            mats.add(o.material);
            geos.add(o.geometry);
          }
        });
        mats.forEach((m) => {
          m.map?.dispose();
          m.dispose();
        });
        geos.forEach((g) => g.dispose());
      },
    };
  }
  const wardrobe = (list: Look["family"]) =>
    JSON.stringify(list, (key, value) => (key === "name" ? undefined : value));
  let family = buildFamily(look, entrance),
    previous = look.family,
    signature = wardrobe(previous);

  // A wooden CRT on a low cabinet, turned to the guests. Keep the speaker and tuning controls on
  // the case, so they still read from the side when circling the family.
  const consoleTable = group(root, -6, 0.06, -1.3);
  consoleTable.rotation.y = 0.55;
  shadow(consoleTable, 0, 0, 3.85, 2.65);
  const tv = group(consoleTable, 0, 0.62, 0);
  put(consoleTable, "soft", wood, 0, 0.5, 0, 2.7, 0.78, 1.5);
  put(consoleTable, "soft", "#7f4425", 0, 0.9, 0, 2.94, 0.13, 1.68);
  for (const s of [-1, 1]) {
    put(consoleTable, "soft", "#8a4b29", 0.64 * s, 0.5, 0.745, 1.18, 0.6, 0.06);
    box(consoleTable, honey, 0.64 * s, 0.5, 0.78, 0.3, 0.3, 0.02, 0, pi / 4);
    box(consoleTable, wood, 0.64 * s, 0.5, 0.787, 0.17, 0.17, 0.02, 0, pi / 4);
    ball(consoleTable, honey, 0.12 * s, 0.5, 0.81, 0.045);
    for (const z of [-0.5, 0.5])
      put(consoleTable, "pot", wood, 1.12 * s, 0.06, z, 0.1, 0.14, 0.1, pi);
  }
  for (const s of [-1, 1])
    for (const z of [-1, 1])
      rod(
        tv,
        wood,
        [s * 1.02, 0.34, z * 0.5],
        [s * 0.84, 0.65, z * 0.43],
        0.085,
      );
  put(tv, "soft", "#733d23", 0, 1.48, 0, 2.56, 1.96, 1.42);
  put(tv, "soft", "#cb8140", 0, 1.48, 0.157, 2.59, 1.91, 1.16);
  put(tv, "soft", "#33221c", 0, 1.48, 0.707, 2.41, 1.75, 0.18);
  put(tv, "soft", honey, -0.24, 1.49, 0.783, 1.868, 1.54, 0.12);
  put(tv, "soft", "#161e1f", -0.24, 1.49, 0.815, 1.8, 1.475, 0.16);
  const screen = texture(192, 144, (c) => {
    const colors = [
      "#fff5cc",
      "#f6c453",
      "#4dc8bf",
      "#6eae74",
      "#c96a97",
      "#d55337",
      "#506998",
    ];
    for (let i = 0; i < 7; i++) {
      c.fillStyle = colors[i];
      c.fillRect(i * 28, 0, 28, 115);
    }
    c.fillStyle = "#232029";
    c.fillRect(0, 115, 192, 29);
    c.fillStyle = "#f6ecd6";
    c.fillRect(32, 115, 35, 29);
    for (let i = 0; i < 144; i += 4) {
      c.fillStyle = "#120b2430";
      c.fillRect(0, i, 192, 1);
    }
    const v = c.createRadialGradient(57, 15, 0, 96, 75, 120);
    v.addColorStop(0, "#ffffff66");
    v.addColorStop(0.55, "#ffffff00");
    v.addColorStop(1, "#11072299");
    c.fillStyle = v;
    c.fillRect(0, 0, 192, 144);
  });
  const tvMap = new T.CanvasTexture(screen);
  tvMap.colorSpace = T.SRGBColorSpace;
  const crt = new T.Mesh(
    new RoundedBoxGeometry(1.65, 1.32, 0.16, 3, 0.08),
    new T.MeshBasicMaterial({ map: tvMap }),
  );
  crt.position.set(-0.24, 1.49, 0.891);
  tv.add(crt);
  const controller = receiver(tv, screen, tvMap);
  const dialTV = group(tv, 0.94, 2.01, 0.851);
  const lowerDial = group(tv, 0.94, 1.55, 0.851);
  const keys = [
    target(tv, "tvWatch", -0.24, 1.49, 0.995, 1.74, 1.43, 0.08),
    target(tv, "tvNext", 0.945, 2.04, 1.01, 0.48, 0.46, 0.08),
    target(tv, "tvPrev", 0.945, 1.53, 1.01, 0.48, 0.49, 0.08),
  ];
  for (const [y, s] of [
    [2.01, 1],
    [1.55, -1],
  ]) {
    line(
      tv,
      ivory,
      [
        [0.88, y - 0.023 * s, 0.984],
        [0.94, y + 0.034 * s, 0.984],
        [1, y - 0.023 * s, 0.984],
      ],
      0.014,
    );
  }
  for (const y of [1.55, 2.01]) {
    put(tv, "metal", "#d6ab6c", 0.94, y, 0.854, 0.186, 0.118, 0.186, pi / 2);
    put(tv, "metal", "#483226", 0.94, y, 0.92, 0.132, 0.058, 0.132, pi / 2);
  }
  for (const dial of [dialTV, lowerDial])
    box(dial, ivory, 0, 0.156, 0.085, 0.021, 0.049, 0.024);
  for (let i = 0; i < 6; i++)
    box(tv, "#c4945e", 0.94, 0.787 + i * 0.085, 0.832, 0.355, 0.032, 0.046);
  for (const s of [-1, 1]) {
    const tip: Point = [s * 0.77, 3.54 - 0.13 * s, -0.23];
    rod(tv, "#46362f", [0, 2.51, -0.22], tip, 0.027);
    ball(tv, wood, ...tip, 0.054);
  }
  ball(tv, "#462e1b", 0, 2.45, -0.22, 0.28, 0.156, 0.19);
  const tvBox = target(tv, "tv", 0, 1.58, 0.05, 2.72, 2.86, 1.74);
  // The radio has its own round stool, within reach of the side sofa.
  const stool = group(root, 5.45, 0.06, 2.95);
  stool.rotation.y = -0.42;
  put(stool, "metal", "#7f4425", 0, 0.6, 0, 1.08, 0.13, 0.86);
  put(stool, "metal", honey, 0, 0.6, 0, 1.095, 0.03, 0.875);
  for (const s of [-1, 1])
    for (const z of [-1, 1])
      rod(
        stool,
        wood,
        [s * 0.78, 0, z * 0.52],
        [s * 0.62, 0.56, z * 0.42],
        0.075,
      );
  rod(stool, wood, [-0.7, 0.3, 0], [0.7, 0.3, 0], 0.045);
  shadow(stool, 0, 0, 3.1, 2.4);
  const radio = group(stool, 0, 0.67, 0);
  radio.scale.setScalar(0.76);
  put(radio, "soft", wood, 0, 0.969, 0, 2.17, 1.54, 1.03);
  for (const s of [-1, 1])
    box(radio, wood, 0.72 * s, 0.156, 0, 0.27, 0.32, 0.47);
  box(radio, "#271a19", 0, 1, 0.523, 1.932, 1.244, 0.071);
  box(radio, "#f3ca88", 0, 1.405, 0.579, 1.768, 0.243, 0.055);
  for (let i = -14; i < 15; i++)
    box(
      radio,
      wood,
      i * 0.059,
      1.445,
      0.613,
      0.019,
      i % 3 ? 0.067 : 0.137,
      0.026,
    );
  for (let j = 0; j < 9; j++)
    box(
      radio,
      "#cd8241",
      -0.294,
      0.485 + j * 0.086,
      0.579,
      1.205,
      0.046,
      0.055,
    );
  for (let j = 0; j < 2; j++)
    put(
      radio,
      "metal",
      honey,
      0.618,
      0.62 + j * 0.424,
      0.598,
      0.165,
      0.166,
      0.165,
      pi / 2,
    );
  rod(radio, "#574238", [0.56, 1.708, 0], [-0.24, 2.8, 0], 0.029);
  ball(radio, honey, -0.24, 2.8, 0, 0.058);
  const dial = group(radio, 0, 1.391, 0.629);
  box(dial, red, 0, 0, 0, 0.056, 0.235, 0.023);
  const light = new T.MeshBasicMaterial({ color: "#5d2617" });
  ball(radio, light, 0.865, 1.41, 0.617, 0.065);
  target(radio, "radio", 0, 1, 0, 2.36, 2.11, 1.32);
  // Brass coffee service and tray of dates in front of the family.
  const service = group(root, 5.75, 0.06, -1.6);
  service.rotation.y = -0.3;
  put(service, "metal", "#7f4425", 0, 0.5, 0, 1.95, 0.14, 1.16);
  put(service, "metal", honey, 0, 0.5, 0, 1.965, 0.034, 1.175);
  put(service, "metal", wood, 0, 0.36, 0, 1.75, 0.16, 1.0);
  for (const s of [-1, 1])
    for (const z of [-1, 1])
      put(service, "pot", wood, s * 1.25, 0.16, z * 0.55, 0.13, 0.34, 0.13);
  shadow(service, 0, 0, 5.1, 3.5);
  const tray = group(service, 0.68, 0.57, 0);
  tray.scale.setScalar(0.78);
  tray.rotation.y = 0.2;
  const brass = new T.MeshPhongMaterial({
    color: "#dc9036",
    specular: "#ffde98",
    shininess: 30,
  });
  put(tray, "metal", brass, 0, 0.071, 0, 1.33, 0.14, 1.22);
  put(tray, "metal", wood, 0, 0.145, 0, 1.246, 0.029, 1.14);
  const pour = group(tray);
  ball(pour, brass, -0.37, 0.74, -0.17, 0.511, 0.7, 0.52);
  put(pour, "pot", brass, -0.37, 1.21, -0.17, 0.342, 0.74, 0.336);
  put(pour, "cone", honey, -0.37, 1.793, -0.17, 0.43, 0.526, 0.43);
  ball(pour, brass, -0.37, 2.102, -0.17, 0.111);
  line(
    pour,
    brass,
    [
      [-0.72, 0.574, 0],
      [-1.08, 0.781, 0],
      [-1.236, 1.296, 0],
      [-1.102, 1.545, 0],
      [-0.61, 1.38, 0],
    ],
    0.069,
  );
  rod(pour, brass, [0, 0.79, 0], [0.48, 1.602, 0], 0.157, "pot");
  rod(pour, brass, [0.46, 1.56, 0], [0.973, 1.66, 0], 0.123, "cone");
  for (let j = 0; j < 3; j++) {
    const x = 0.125 + j * 0.385,
      z = 0.728 - 0.306 * j;
    put(tray, "pot", ivory, x, 0.347, z, 0.203, 0.361, 0.203, pi);
    put(tray, "rod", wood, x, 0.53, z, 0.156, 0.015, 0.156);
    put(tray, "rod", honey, x, 0.458, z, 0.187, 0.042, 0.187);
  }
  target(tray, "coffee", 0, 1, 0, 2.3, 2.29, 1.953);
  const stream = group(tray, 0.895, 0.53, 0.116);
  put(stream, "rod", "#b26518", 0, 0.5, 0, 0.033, 1, 0.033);
  stream.visible = false;
  const dates = group(service, -1.12, 0.57, 0.06);
  dates.scale.setScalar(0.68);
  put(dates, "pot", honey, 0, 0.22, 0, 1.05, 0.46, 1.05, pi);
  for (let j = 0; j < 31; j++) {
    const r = Math.sqrt(j / 31) * 0.88;
    ball(
      dates,
      j % 2 ? "#6c2c13" : "#9d4c1d",
      Math.sin(j * 2.4) * r,
      0.776 - 0.34 * r,
      Math.cos(j * 2.4) * r,
      0.164,
      0.14,
      0.216,
      j,
    );
  }
  if (count >= 8) {
    const lamp = group(root, -4.4, 7.36, -4.87);
    rod(lamp, wood, [0, 0, 0], [0, 5, 0], 0.032);
    put(lamp, "ring", honey, 0, 0, 0, 0.961, 0.961, 0.449, pi / 2);
    const flame = new T.MeshBasicMaterial({ color: "#fff5a7" });
    for (let i = 0; i < 7; i++) {
      const x = Math.sin((i * pi * 2) / 7),
        z = Math.cos((i * pi * 2) / 7);
      rod(lamp, honey, [0, 1.32, 0], [x, 0, z], 0.04);
      put(lamp, "pot", honey, x, -0.196, z, 0.163, 0.381, 0.163);
      ball(lamp, flame, x, -0.435, z, 0.122, 0.23, 0.122);
    }
  }
  // Little birds circle above the roofs. Each wing rotates around its own shoulder.
  const flock = group(root);
  const wings: T.Group[] = [];
  for (let j = 0; j < 3; j++) {
    const bird = group(flock, j * 1.64, j === 1 ? 0.63 : 0, j * 0.69);
    ball(bird, "#613f33", 0, 0, 0, 0.245, 0.09, 0.129);
    for (const side of [-1, 1]) {
      const wing = group(bird);
      put(
        wing,
        "cone",
        "#714933",
        side * 0.38,
        0.07,
        0,
        0.123,
        0.81,
        0.141,
        0.19,
        0,
        -side * 1.71,
      );
      wings.push(wing);
    }
  }
  b.finish();
  let prev = 0,
    lastPour = -4;
  return {
    dispose: controller.dispose,
    sign: home.sign,
    people: family.people,
    updateFamily(current: Look) {
      if (previous !== current.family) {
        previous = current.family;
        const next = wardrobe(previous);
        if (next !== signature) {
          family.remove();
          family = buildFamily(current, false);
          signature = next;
        } else family.names(previous);
      }
      return family.people;
    },
    activate(id: string, time: number) {
      family.touch(id, time);
      home.life.touch(id, time);
      if (id === "door") home.toggle();
      else if (id === "coffee") lastPour = time;
      else {
        home.outside.touch(id, time);
      }
    },
    frame(
      t: number,
      camera: T.Camera,
      reduced: boolean,
      station: number | null,
      channel: number,
      clip: number,
      watching: boolean,
      progress: number,
      display: HTMLDivElement | null,
      width: number,
      height: number,
      portrait = false,
      editing = false,
    ) {
      // Close-ups of the family have the seats to themselves.
      familyBack.visible = !portrait || camera.position.z > -5.55;
      service.visible = stool.visible = !portrait;
      consoleTable.visible = !portrait;
      tvBox.visible = !watching;
      for (const key of keys) key.visible = watching;
      controller.broadcast(channel, clip, watching && !display);
      controller.focus(camera, progress, !!display);
      if (display) controller.project(camera, display, width, height);
      const angle = -channel * ((2 * pi) / config.television.length);
      dialTV.rotation.z += (angle - dialTV.rotation.z) * (reduced ? 1 : 0.35);
      lowerDial.rotation.z = -dialTV.rotation.z;
      const event = home.life.frame(t, reduced || editing || watching, camera);
      home.update(camera, Math.min(0.15, t - prev), reduced, event.door);
      prev = t;
      home.outside.frame(t, reduced);
      family.animate(t, reduced, editing);
      const v = reduced ? 0 : t;
      flock.position.set(
        25 * Math.sin(v * 0.19 - 0.4),
        14.36 + Math.sin(v * 0.47),
        -27 * Math.cos(v * 0.19 - 0.4),
      );
      wings.forEach(
        (wing, i) =>
          (wing.rotation.z =
            (i % 2 ? 1 : -1) * 0.56 * Math.sin(v * 7 + Math.floor(i / 2))),
      );
      const elapsed = t - lastPour < 2.4 ? t - lastPour : event.pour;
      const k = reduced
        ? 0
        : T.MathUtils.smoothstep(elapsed, 0, 0.61) *
          (1 - T.MathUtils.smoothstep(elapsed, 1.68, 2.32));
      pour.rotation.z = -0.62 * k;
      pour.position.set(-0.855 * k, 0.79 * k, 0.116 * k);
      stream.visible = k > 0.97;
      stream.scale.y = 0.963;

      const position =
        station === null
          ? -0.76
          : T.MathUtils.lerp(
              -0.6,
              0.67,
              station / Math.max(1, config.radio.chapters.length - 1),
            );
      dial.position.x += (position - dial.position.x) * (reduced ? 1 : 0.32);
      light.color.set(station === null ? "#5d2617" : "#ffed81");
    },
  };
}
