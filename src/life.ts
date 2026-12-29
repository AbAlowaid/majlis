import * as T from "three";
import { familyDefaults } from "../config";
import {
  group,
  honey,
  wood,
  ivory,
  red,
  teal,
  pi,
  type Tools,
  type Point,
} from "./craft";
import { figure, tailor, floor, type Figure } from "./people";
import { outfit } from "./wardrobe";
import { texture } from "./art";

const ease = T.MathUtils.smoothstep;
function wave(p: Figure, strength: number, t: number) {
  p.arm.rotation.z = p.side * strength * (1.88 + 0.3 * Math.sin(t * 10));
  p.arm.rotation.x = -0.54 * strength;
  p.head.rotation.z = -p.side * strength * 0.13;
}
function greeting(parent: T.Group, text: string) {
  const map = new T.CanvasTexture(
    texture(384, 132, (c) => {
      c.fillStyle = "#fff4dc";
      c.beginPath();
      c.roundRect(4, 4, 376, 103, 42);
      c.fill();
      c.beginPath();
      c.moveTo(165, 98);
      c.lineTo(202, 129);
      c.lineTo(218, 98);
      c.fill();
      c.fillStyle = "#66341c";
      c.font = "bold 49px Noto, sans-serif";
      c.textAlign = "center";
      c.direction = "rtl";
      c.fillText(text, 192, 72, 330);
    }),
  );
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }));
  parent.add(sprite);
  sprite.position.y = 4.66;
  return sprite;
}

// Follow the aisle behind the family and turn at the end of the sofa.
const route = new T.CatmullRomCurve3(
  [
    [0, 0, -16],
    [0, 0, -10],
    [0.7, 0, -8.1],
    [6.9, 0, -7.8],
    [8.45, 0, -6.3],
    [7.08, 0, -3.04],
    [8.55, 0, 1.46],
  ].map(([x, y, z]) => new T.Vector3(x, y, z)),
);
export function life(
  root: T.Group,
  facade: T.Group,
  b: Tools,
  r: number,
  night: boolean,
) {
  const { ball, put, box, rod, shadow } = b,
    kit = tailor();
  function actor(parent: T.Group, index: number, scale: number, hold = 1) {
    const p = figure(
      parent,
      b,
      outfit({ ...familyDefaults[index], hold, extra: 0 }, r),
      kit,
      { stands: true },
    );
    p.stand(true);
    p.root.scale.setScalar(scale);
    return p;
  }
  const regular = actor(root, 0, 0.91, 0);
  const perfumeGuest = figure(
    root,
    b,
    {
      ...outfit({ ...familyDefaults[0], head: 1, wear: 1, hold: 2 }, 0),
      skin: "#cb845e",
      hair: "#1f181a",
      dress: "#171721",
      trim: "#413940",
      second: "#24232d",
    },
    kit,
    { stands: true, perfumeGuest: true },
  );
  perfumeGuest.root.scale.setScalar(0.94);
  const welcome = greeting(regular.root, "يا هلا والله"),
    intro = greeting(perfumeGuest.root, "السلام عليكم"),
    scent = greeting(perfumeGuest.root, "عساكم بخير؟");
  const glint = new T.MeshBasicMaterial({ color: "#ffdc76" });
  const mist = Array.from({ length: 12 }, (_, j) => {
    const star = group(perfumeGuest.bottle!);
    box(star, glint, 0, 0, 0, 0.07, 0.34, 0.07);
    box(star, glint, 0, 0, 0, 0.34, 0.07, 0.07);
    star.rotation.z = j;
    return star;
  });
  // A pair of butterflies visits the window and loops over the cushions.
  const butterflies = [teal, honey].map((color, i) => {
    const body = group(root);
    ball(body, wood, 0, 0, 0, 0.037, 0.044, 0.16);
    const wings = [-1, 1].map((s) => {
      const wing = group(body);
      ball(wing, color, s * 0.143, 0, 0.06, 0.154, 0.029, 0.13);
      ball(wing, color, s * 0.102, 0, -0.094, 0.104, 0.027, 0.091);
      ball(wing, ivory, s * 0.196, 0.017, 0.065, 0.047, 0.022, 0.054);
      return wing;
    });
    return { body, wings, delay: 1.1 * i };
  });
  let guest = perfumeGuest,
    hello = intro,
    visits = 0;
  const shade = group(root);
  shadow(shade, 0, 0, 2.6, 1.7, 0.08);
  const neighbour = actor(facade, 3, 0.68);
  neighbour.root.position.set(-6.41, 3.05, -11.8);
  const shutters = [-1, 1].map((s) => {
    const hinge = group(facade, -6.41 + 1.39 * s, 4.415, -11.62);
    for (let i = 0; i < 6; i++)
      box(hinge, "#98512c", -s * (i + 0.5) * 0.23, 0, 0, 0.216, 2.84, 0.14);
    for (const d of [-1, 1]) {
      box(hinge, wood, -s * 0.68, d * 0.85, 0.08, 1.37, 0.17, 0.1);
      ball(hinge, honey, -s * 1.16, d * 0.85, 0.16, 0.064);
    }
    return hinge;
  });
  const yard = group(root);
  const child = actor(yard, 1, 0.65);
  const lamb = group(yard);
  for (let j = 0; j < 8; j++)
    ball(
      lamb,
      ivory,
      0.34 * Math.cos(j * 2.4),
      0.78 + 0.16 * Math.sin(j * 4),
      0.19 * Math.sin(j * 2.4),
      0.43,
      0.4,
      0.31,
    );
  ball(lamb, "#573a30", 0.68, 1.04, 0, 0.32, 0.36, 0.29);
  for (const s of [-1, 1]) {
    ball(lamb, wood, 0.52, 1.22, 0.34 * s, 0.12, 0.1, 0.19);
    ball(lamb, "#191923", 0.87, 1.09, s * 0.22, 0.05);
    for (const d of [-1, 1])
      rod(
        lamb,
        wood,
        [d * 0.39, 0.62, s * 0.19],
        [d * 0.43, 0.03, s * 0.19],
        0.078,
      );
  }
  shadow(lamb, 0, 0, 1.9, 1.14);
  const well = group(yard, -9, 0, 15);
  put(well, "pot", "#ac7955", 0, 0.63, 0, 0.97, 1.26, 0.97);
  put(well, "metal", ivory, 0, 1.28, 0, 0.85, 0.13, 0.85);
  put(well, "metal", "#4aa9bb", 0, 1.36, 0, 0.7, 0.04, 0.7);
  const cup = group(child.elbow, child.side * 0.41, 0.25, 0.59);
  put(cup, "pot", ivory, 0, 0, 0, 0.23, 0.38, 0.23, pi);
  put(cup, "metal", teal, 0, 0.19, 0, 0.195, 0.025, 0.195);
  const kite = group(yard, 3, 10, 18);
  box(kite, red, 0, 0, 0, 1.22, 1.22, 0.075, 0, pi / 4);
  box(kite, honey, 0, 0, -0.05, 0.68, 0.68, 0.05, 0, pi / 4);
  for (let j = 0; j < 6; j++)
    box(
      kite,
      j % 2 ? teal : honey,
      0.18 * Math.sin(j),
      -1 - j * 0.25,
      0,
      0.28,
      0.12,
      0.05,
    );
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineBasicMaterial({ color: wood }),
  );
  line.frustumCulled = false;
  yard.add(line);
  const drummer = night ? actor(yard, 0, 0.79) : undefined;
  if (drummer) {
    const drum = group(drummer.root, 0, 0.91, 1.12);
    put(drum, "rod", red, 0, 0, 0, 0.67, 0.86, 0.67);
    for (const s of [-1, 1])
      put(drum, "rod", ivory, 0, s * 0.42, 0, 0.69, 0.07, 0.69);
    rod(
      drummer.arm,
      wood,
      [drummer.side * 0.2, -0.77, 0.87],
      [-drummer.side * 0.44, -0.24, 1.08],
      0.053,
    );
  }
  const sparks = Array.from({ length: 3 }, (_, j) => {
    const burst = group(facade, (j - 1) * 6.4, 12 + (j % 2), -16);
    const glow = new T.MeshBasicMaterial({
      color: ["#ffda67", "#ff966b", "#a9fff2"][j],
    });
    for (let i = 0; i < 24; i++) {
      const a = (i * pi) / 12;
      const p = (v: number): Point => [
        v * Math.sin(a),
        v * Math.cos(a),
        0.32 * Math.sin(i * 4),
      ];
      rod(burst, glow, p(0.76), p(1), 0.016);
      ball(burst, glow, ...p(1), 0.026);
    }
    return burst;
  });
  let play = -20,
    shot = -20,
    started = -100,
    knock = -100,
    windowAt = -100;
  const location = new T.Vector3(),
    direction = new T.Vector3();
  return {
    touch(id: string, t: number) {
      if (id === "camel") play = t;
      if (id === "cannon") shot = t;
      if (id === "door" && t - started > 26) knock = t;
      if (id === "window") windowAt = t;
    },
    frame(t: number, quiet: boolean, camera: T.Camera) {
      const idle = (t + 52) % 60;
      if (quiet) {
        started = -100;
        knock = -100;
        windowAt = -100;
        shot = -20;
      } else if (t - started > 26 && (t - knock < 0.6 || idle < 0.5)) {
        guest = t - knock < 0.6 || visits % 2 === 0 ? perfumeGuest : regular;
        visits++;
        hello = guest === perfumeGuest ? intro : welcome;
        started = t;
      }
      for (const { body, wings, delay } of butterflies) {
        const age = (t + 12 - delay) % 29;
        body.visible = !quiet && age < 12;
        if (!body.visible) continue;
        const phase = age * 1.37 + delay;
        body.position.set(
          -6.4 + age * 1.09 + 1.28 * Math.sin(phase),
          4.4 - 1.8 * Math.sin((pi * age) / 12) + 0.48 * Math.sin(phase * 1.7),
          -11 + 9.8 * Math.sin((pi * age) / 12),
        );
        body.rotation.y = phase * 0.6;
        body.scale.setScalar(ease(age, 0, 1) - ease(age, 11, 12));
        wings[0].rotation.z = -(wings[1].rotation.z =
          0.27 + 0.93 * Math.sin(22 * age));
      }
      const age = t - started,
        here = age < 26;
      regular.root.visible = here && guest === regular;
      perfumeGuest.root.visible = here && guest === perfumeGuest;
      shade.visible = here;
      const sit = ease(age, 13.8, 14.5) - ease(age, 15.9, 16.7);
      if (here) {
        const travel =
          ease(age, 0.4, 4.1) * 0.32 +
          ease(age, 6.4, 9.9) * 0.47 +
          ease(age, 12.3, 14) * 0.21 -
          ease(age, 16.5, 25.6);
        route.getPointAt(travel, location);
        route.getTangentAt(travel, direction);
        const walking =
          1 -
          (ease(age, 3.6, 4.1) - ease(age, 6.4, 7)) -
          ease(age, 9.6, 10) +
          ease(age, 12.3, 12.6) -
          ease(age, 13.6, 14) +
          ease(age, 16.5, 17.2);
        const step = Math.sin(age * 8) * walking;
        guest.stand(sit < 0.5);
        guest.root.position.copy(location);
        shade.position.copy(location);
        guest.root.position.y =
          -floor * guest.root.scale.x * (1 - sit) +
          0.64 * sit +
          0.076 * Math.abs(step);
        guest.root.rotation.y =
          Math.atan2(direction.x, direction.z) -
          (pi / 2) * (ease(age, 13, 14) + ease(age, 16, 17.1));
        const serve = ease(age, 9.68, 10.48) - ease(age, 11.82, 12.42);
        guest.root.rotation.y = T.MathUtils.lerp(
          guest.root.rotation.y,
          -0.78,
          serve,
        );
        guest.root.rotation.x = 0.28 * serve;
        guest.root.rotation.z = step * 0.042;

        const strength = ease(age, 3.6, 4.3) - ease(age, 5.8, 6.5);
        wave(guest, strength, t);
        guest.root.rotation.y *= 1 - strength;
        guest.head.rotation.x = 0.11 * strength * Math.sin(age * 6);
        guest.eyes.scale.y =
          1 - 0.94 * Math.pow(Math.max(0, Math.cos(age * 1.64)), 300);
        guest.arm.rotation.x -= 0.55 * serve;
        if (guest === perfumeGuest) {
          scent.visible = serve > 0.03;
          scent.scale.set(4.6 * serve, 1.56 * serve, 1);
          guest.elbow.rotation.x = -serve * (0.35 + 0.1 * Math.sin(12 * age));
          mist.forEach((star, j) => {
            const u =
              (age - 10.06 - (j % 6) * 0.128 - Math.floor(j / 6) * 0.64) / 1.04;
            star.visible = u > 0 && u < 1;
            if (!star.visible) return;
            star.scale.setScalar(Math.sin(u * pi));
            star.position.set(
              Math.sin(2.4 * j) * u * 2.3,
              1.68 + u * (1.6 + Math.cos(j)),
              u * 3.6,
            );
            star.rotation.z = age * 3 + j;
          });
        }
        hello.visible = strength > 0.02;
        hello.scale.set(3.9 * strength, 1.34 * strength, 1);
        guest.shoulder.rotation.x =
          -0.76 * (ease(age, 14.5, 15) - ease(age, 15.4, 16));
      }
      const w = Math.min(t - windowAt, (t + 21) % 33);
      const open = quiet ? 0 : ease(w, 0, 1) - ease(w, 5, 6);
      shutters.forEach((s, i) => (s.rotation.y = (i ? 1 : -1) * 1.82 * open));
      neighbour.root.visible = open > 0.55;
      neighbour.root.position.z = -12.5 + 1.33 * open;
      wave(neighbour, ease(w, 1, 2) - ease(w, 4, 5), t);
      sparks.forEach((burst, j) => {
        const u = (t - shot - 0.24 - j * 0.22) / 1.27;
        burst.visible = !quiet && u > 0 && u < 1;
        if (burst.visible) {
          burst.scale.setScalar(2.7 * Math.sqrt(u));
          burst.position.y = 10.55 + (j % 2) + 1.25 * Math.sin(pi * u);
          burst.scale.z = 1;
        }
      });
      yard.visible =
        !quiet && (camera.position.z < 10 || camera.position.y > 9);
      if (yard.visible) {
        const cycle = t % 30,
          run = Math.sin(t * 0.45),
          fetch = ease(cycle, 10, 15) - ease(cycle, 18, 23);
        const drink = ease(cycle, 15, 16) - ease(cycle, 17, 18);
        child.root.position.set(
          (5 * run - 1) * (1 - fetch) - 7.74 * fetch,
          0.73 + 0.12 * Math.abs(Math.sin(t * 9)) * (1 - fetch),
          14.75,
        );
        child.root.rotation.y = Math.atan2(
          Math.cos(t * 0.45) * (1 - fetch) - fetch,
          0.55 * (1 - fetch),
        );
        child.shoulder.rotation.x = -drink * 0.97;
        child.root.rotation.x = -0.12 * drink;
        cup.visible = cycle > 14.9 && cycle < 20;
        wave(
          child,
          (0.47 + 0.53 * Math.max(0, 1 - (t - play) / 3)) * (1 - fetch),
          t,
        );
        lamb.position.set(
          5 * Math.sin(t * 0.45 + 0.57),
          0.22 * Math.abs(Math.sin(t * 7)),
          15.19,
        );
        lamb.rotation.y = pi * ease(-Math.cos(t * 0.45 + 0.57), -0.28, 0.28);
        kite.visible = line.visible = fetch < 0.1;
        kite.position.x = child.root.position.x + 3 + Math.sin(t);
        kite.rotation.z = 0.24 * Math.sin(t * 1.5);
        const points = line.geometry.attributes.position;
        points.setXYZ(0, child.root.position.x, 1.74, 14.9);
        points.setXYZ(1, ...kite.position.toArray());
        points.needsUpdate = true;
        if (drummer) {
          drummer.root.position.set(
            8 * Math.sin(t * 0.24),
            0.9 + 0.05 * Math.sin(8 * t),
            19.68,
          );
          drummer.root.rotation.y = Math.PI - 0.8 * Math.cos(t * 0.24);
          drummer.arm.rotation.x = -0.25 + 0.32 * Math.sin(t * 8);
        }
      }
      return {
        door: here && (age < 5 || age > 21),
        pour: here && guest === regular ? age - 10 : -4,
      };
    },
  };
}
