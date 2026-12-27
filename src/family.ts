import * as T from "three";
import { config, familyDefaults, type Look } from "../config";
import { perfumeModel } from "./bottle";
import {
  fabric,
  group,
  pi,
  red,
  wood,
  honey,
  ivory,
  teal,
  type Tools,
  type Paint,
} from "./craft";

export function relatives(
  root: T.Group,
  b: Tools,
  host: boolean,
  entrance: boolean,
  platinum: boolean,
  look: Look,
) {
  const { put, ball, rod, line, shadow, target } = b;
  const charcoal = "#292538",
    hair = "#402120",
    white = "#fff9e8";
  const check = fabric(256, (c) => {
    c.fillStyle = "#fff6dc";
    c.fillRect(0, 0, 256, 256);
    for (let i = -256; i <= 512; i += 16) {
      c.strokeStyle = "#bd1e25";
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 256, 256);
      c.moveTo(i, 0);
      c.lineTo(i - 256, 256);
      c.stroke();
    }
    c.fillStyle = "#b62b2c";
    for (const x of [5, 12, 239, 246]) c.fillRect(x, 0, 4, 256);
  });
  // Share one set of geometry, label and reflection textures among the four hands.
  const members = look.family ?? familyDefaults,
    region = look.region ?? 0;
  const gold =
    platinum || members.some((m) => m.extra === 2)
      ? perfumeModel(
          {
            ...config.perfumes[0],
            shape: "round",
            label: "#eba022",
            ink: "#44220d",
          },
          0,
          true,
        )
      : null;
  const people = members.map((m, i) => {
    const grandpa = m.kind === 0,
      grandma = m.kind === 1,
      girl = m.kind === 3,
      boy = m.kind === 2,
      kid = girl || boy;
    const x =
      members.length === 4
        ? (host ? [-4.88, -2.16, 2.16, 4.88] : [-4.37, -1.62, 1.52, 4.32])[i]
        : (i - (members.length - 1) / 2) *
            Math.min(2.7, 9.7 / Math.max(1, members.length - 1)) +
          (host ? (i < members.length / 2 ? -1 : 1) : 0);
    const skin = config.skins[m.skin],
      hair = ["#402120", "#864826", "#231919"][m.hair];
    const accent = ["#b12f27", "#117a83", "#36775c", "#ad2343", "#795032"][
      region
    ];
    const dress = m.dress
      ? config.fabrics[m.dress]
      : grandma
        ? ["#292538", "#243b50", "#213e39", "#32233f", "#522734"][region]
        : girl
          ? ["#f6a322", "#20989c", "#4a9481", "#842b55", "#9b4734"][region]
          : region === 4
            ? "#93634b"
            : white;
    const seated = group(root, x, 0.62, kid ? -4.3 : -4.95);
    seated.rotation.y = -x * 0.081;
    seated.scale.setScalar(
      (kid ? 0.81 : 1.12) * Math.min(1, 4.3 / members.length),
    );
    const ink = "#321a1a";
    shadow(seated, 0, 0.3, 3.1, 2.65);
    // Folded knees, tunic, embroidered placket and cuffs.
    for (const s of [-1, 1]) {
      ball(seated, dress, 0.54 * s, 0.36, 0.43, 0.77, 0.4, 0.65, s * 0.08);
      ball(seated, dress, 0.29 * s, 0.29, 0.88, 0.64, 0.285, 0.43);
    }
    put(seated, "pot", dress, 0, 1, 0, 0.93, 1.38, 0.73);
    ball(seated, dress, 0, 1.6, 0, 0.74, 0.29, 0.57);
    const trim = girl ? "#ac2921" : grandma ? honey : "#e8cb92";
    for (const s of [-1, 1]) {
      rod(
        seated,
        trim,
        [0, 1.21, 0.69],
        [0.39 * s, 1.78, 0.41],
        kid || grandma ? 0.046 : 0.028,
      );
      if (grandma || girl)
        for (let j = 0; j < 5; j++)
          put(
            seated,
            "block",
            j % 2 ? teal : honey,
            s * (0.25 + 0.103 * j),
            0.55,
            0.98 - j * 0.003,
            0.12,
            0.12,
            0.08,
            0,
            0,
            pi / 4,
          );
    }
    for (let j = 0; j < 3; j++)
      ball(seated, honey, 0, 1.15 - j * 0.15, 0.683 + j * 0.014, 0.049);
    const head = group(seated, 0, 2.65, 0.075);
    const scarf: Paint = grandma
      ? [dress, "#cfab87", "#8a3042"][m.hair]
      : grandpa
        ? m.hair === 1
          ? white
          : m.hair === 2
            ? "#8a4931"
            : region === 1 || region === 2
              ? white
              : check
        : hair;
    if (m.extra === 3 || (region === 3 && m.extra === 0))
      for (let k = -4; k <= 4; k++)
        ball(
          head,
          [ivory, honey, red, teal][(k + 4) & 3],
          k * 0.193,
          0.61 - 0.022 * k * k,
          0.84 - 0.018 * k * k,
          0.12,
        );
    if (boy && m.hair === 2) ball(head, ivory, 0, 0.81, 0, 0.94, 0.38, 0.85);
    if (girl && m.hair === 2)
      for (const s of [-1, 1])
        ball(head, accent, s * 0.68, 0.7, 0.48, 0.32, 0.25, 0.17);
    if (!kid || girl)
      for (const side of [-1, 1])
        for (let j = 0; j < 6; j++)
          put(
            seated,
            "block",
            j % 2 ? honey : accent,
            side * (0.19 + 0.05 * j),
            1.4 - 0.125 * j,
            0.689,
            0.112,
            0.105,
            0.056,
            0,
            0,
            pi / 4,
          );
    if (grandpa)
      for (const s of [-1, 1])
        ball(
          head,
          hair,
          0.13 * s,
          -0.278,
          0.925,
          0.175,
          0.048,
          0.047,
          s * 0.24,
        );
    if (!boy) {
      ball(head, scarf, 0, 0.07, -0.22, 1.04, 1.09, 0.94);
      for (const s of [-1, 1]) {
        if (girl) {
          for (let j = 0; j < 5; j++)
            ball(
              head,
              hair,
              s * (0.83 + 0.03 * Math.sin(j * 3)),
              -0.31 - 0.19 * j,
              0.17,
              0.2,
              0.22,
              0.215,
            );
          ball(head, red, s * 0.84, -1.13, 0.17, 0.21, 0.09, 0.22);
        } else {
          ball(head, scarf, s * 0.856, -0.49, -0.1, 0.27, 0.97, 0.6, s * 0.135);
          ball(
            head,
            scarf,
            s * 0.697,
            -0.83,
            0.061,
            0.31,
            0.64,
            0.48,
            s * 0.17,
          );
        }
      }
    }
    ball(head, skin, 0, 0, 0.08, 0.932, 0.93, 0.868);
    if (kid)
      for (const s of [-1, 1])
        ball(head, skin, 0.9 * s, -0.02, 0.08, 0.16, 0.225, 0.14);
    if (boy || girl) {
      ball(head, hair, 0, 0.5, -0.024, 0.97, 0.627, 0.91);
      for (const s of [-1, 1])
        ball(head, hair, 0.826 * s, 0.28, 0.196, 0.157, 0.45, 0.23);
      for (let j = -2; j <= 2; j++)
        ball(
          head,
          hair,
          j * 0.298,
          0.579 - 0.045 * Math.abs(j),
          0.625 - 0.037 * j * j,
          0.366,
          0.219,
          0.229,
          j * 0.27 + 0.21,
        );
      if (girl) {
        for (let j = -4; j <= 4; j++)
          ball(
            head,
            honey,
            j * 0.182,
            0.664,
            0.86 - 0.084 * j * j * 0.36,
            0.077,
          );
        ball(head, honey, 0, 0.502, 0.863, 0.137, 0.156, 0.047);
      }
    }
    if (grandpa) {
      ball(head, scarf, 0, 0.69, -0.04, 1.036, 0.5, 0.986);
      for (const y of [0.855, 0.969])
        put(head, "ring", "#211a20", 0, y, -0.035, 0.961, 0.908, 0.81, pi / 2);
      for (const s of [-1, 1]) {
        ball(
          head,
          white,
          0.59 * s,
          -0.532,
          0.482,
          0.222,
          0.438,
          0.19,
          -s * 0.64,
        );
        ball(head, white, 0.33 * s, -0.769, 0.51, 0.36, 0.355, 0.245);
      }
      ball(head, white, 0, -0.898, 0.547, 0.474, 0.304, 0.27);
    }
    if (grandma) {
      ball(head, scarf, 0, -0.959, 0.141, 0.842, 0.28, 0.64);
      for (const s of [-1, 1]) {
        ball(head, scarf, 0.41 * s, 0.75, 0.36, 0.654, 0.269, 0.41, -s * 0.33);
        put(head, "ring", honey, s * 0.875, -0.38, 0.48, 0.097, 0.146, 0.1);
      }
    }
    // Friendly eyes, highlights, cheek tint and curved smile.
    for (const s of [-1, 1]) {
      ball(
        head,
        ink,
        0.339 * s,
        0.007,
        0.887,
        0.089,
        kid ? 0.144 : 0.116,
        0.064,
      );
      ball(head, white, 0.339 * s - 0.025, 0.05, 0.945, 0.027);
      ball(
        head,
        grandpa ? ivory : hair,
        0.362 * s,
        0.267,
        0.85,
        0.162,
        0.052,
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
      if (m.extra === 1)
        put(
          head,
          "ring",
          "#995933",
          s * 0.357,
          0.002,
          0.94,
          0.246,
          0.207,
          0.193,
        );
      if (grandpa)
        ball(
          head,
          white,
          0.136 * s,
          -0.291,
          0.925,
          0.195,
          0.091,
          0.076,
          -s * 0.24,
        );
    }
    if (m.extra === 1)
      rod(head, "#995933", [-0.14, 0, 0.939], [0.14, 0, 0.939], 0.024);
    ball(head, skin, 0, -0.144, 0.941, 0.106, 0.093, 0.088);
    const y = grandpa ? -0.446 : -0.36;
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
    const side = grandpa || girl ? -1 : 1;
    const arm = group(seated, 0.671 * side, 1.56, 0.085);
    rod(arm, dress, [0, 0, 0], [side * 0.294, -0.594, 0.248], 0.247, "pot");
    ball(arm, dress, 0, 0, 0, 0.25);
    ball(arm, dress, side * 0.29, -0.57, 0.25, 0.207);
    rod(
      arm,
      dress,
      [side * 0.29, -0.57, 0.25],
      [side * 0.22, -0.75, 0.739],
      0.217,
    );
    ball(arm, trim, side * 0.22, -0.74, 0.727, 0.224, 0.211, 0.072, 0, 0.24);
    ball(arm, skin, side * 0.2, -0.77, 0.875, 0.177, 0.155, 0.196);
    ball(arm, skin, side * 0.063, -0.723, 0.878, 0.086, 0.087, 0.144);
    rod(
      seated,
      dress,
      [-side * 0.616, 1.585, 0.02],
      [-side * 0.837, 0.884, 0.371],
      0.259,
    );
    ball(seated, dress, -side * 0.82, 0.889, 0.371, 0.26);
    rod(
      seated,
      dress,
      [-side * 0.82, 0.889, 0.371],
      [-side * 0.425, 0.904, 0.807],
      0.223,
    );
    const bottle = platinum || m.extra === 2 ? gold?.clone() : undefined;
    ball(seated, skin, -side * 0.398, 0.916, 0.882, 0.19);
    if (bottle) {
      const hand = group(seated, -side * 0.49, 0.91, 1.06);
      hand.rotation.y = x * 0.047;
      bottle.scale.setScalar(kid ? 0.61 : 0.57);
      hand.add(bottle);
      // Cup the base with the palm and curl the fingers around the lower glass.
      ball(hand, skin, 0, -0.016, -0.014, 0.219, 0.093, 0.204);
      ball(hand, skin, -side * 0.18, 0.115, 0.08, 0.118, 0.144, 0.143);
      ball(hand, skin, side * 0.154, 0.085, 0.117, 0.104, 0.113, 0.134);
      for (let finger = 0; finger < 2; finger++)
        ball(
          hand,
          skin,
          -side * (0.144 + finger * 0.01),
          0.085 + finger * 0.091,
          0.19,
          0.104,
          0.054,
          0.066,
        );
    } else if (!kid) {
      put(
        seated,
        "pot",
        ivory,
        -side * 0.408,
        1.098,
        0.963,
        0.154,
        0.266,
        0.154,
        pi,
      );
      put(
        seated,
        "rod",
        honey,
        -side * 0.408,
        1.191,
        0.963,
        0.156,
        0.032,
        0.156,
      );
      put(
        seated,
        "rod",
        wood,
        -side * 0.408,
        1.232,
        0.963,
        0.133,
        0.012,
        0.133,
      );
    }
    target(seated, "family" + i, 0, 1.89, 0.12, 2.38, 3.84, 1.91);
    return { head, arm, side, bottle, seated, kid };
  });
  const cat = group(root, -4.48, 0.12, 2.33);
  cat.rotation.y = 0.44;
  const fur = "#de7627",
    cream = "#ffefc9",
    stripe = "#a94419";
  shadow(root, -4.48, 2.33, 2.8, 2.22, 0.1);
  ball(cat, fur, 0, 0.6, 0, 0.56, 0.69, 0.474);
  ball(cat, cream, 0, 0.563, 0.238, 0.416, 0.548, 0.291);
  const face = group(cat, 0, 1.39, 0.12);
  ball(face, fur, 0, 0, 0, 0.69, 0.615, 0.57);
  for (const s of [-1, 1]) {
    ball(cat, cream, 0.251 * s, 0.142, 0.378, 0.195, 0.142, 0.231);
    put(
      face,
      "cone",
      fur,
      0.443 * s,
      0.478,
      0,
      0.308,
      0.706,
      0.26,
      0,
      0,
      -s * 0.358,
    );
    put(
      face,
      "cone",
      "#ffae8b",
      0.461 * s,
      0.532,
      0.121,
      0.178,
      0.428,
      0.19,
      0,
      0,
      -s * 0.358,
    );
    ball(face, cream, 0.136 * s, -0.191, 0.468, 0.202, 0.155, 0.118);
    ball(face, hair, 0.285 * s, 0.022, 0.52, 0.068, 0.101, 0.052);
    ball(face, ivory, 0.285 * s - 0.015, 0.065, 0.563, 0.024);
    for (let j = 0; j < 2; j++)
      rod(
        face,
        cream,
        [0.212 * s, -0.193, 0.551],
        [0.659 * s, -0.104 - 0.152 * j, 0.541],
        0.012,
      );
  }
  for (let j = -1; j <= 1; j++)
    ball(
      face,
      stripe,
      j * 0.16,
      0.44,
      0.358,
      0.046,
      0.161,
      0.062,
      -j * 0.17,
      -0.51,
    );
  ball(face, "#7a3328", 0, -0.113, 0.582, 0.077, 0.051, 0.047);
  const tail = group(cat, -0.34, 0.38, -0.14);
  line(
    tail,
    fur,
    [
      [0, 0, 0],
      [-0.56, -0.149, 0],
      [-0.86, 0.11, 0],
      [-0.914, 0.46, 0],
    ],
    0.104,
  );
  ball(tail, cream, -0.913, 0.461, 0, 0.108, 0.189, 0.105);
  target(cat, "cat", 0, 1, 0, 1.7, 2.14, 1.34);
  const toy = group(root);
  ball(toy, red, 0, 0, 0, 0.23);
  put(toy, "ring", ivory, 0, 0, 0, 0.226, 0.226, 0.22);
  const kids = people.filter((p) => p.kid);
  toy.visible = false;
  let last = entrance ? 0.35 : -10,
    who = 2,
    pet = -10;
  return {
    touch(id: string, t: number) {
      if (id === "cat") pet = t;
      else if (id.startsWith("family")) {
        who = Number(id.slice(-1));
        last = t;
      }
    },
    animate(t: number, reduce: boolean) {
      if (reduce) return;
      const play = (t + 2) % 23,
        pass = kids.length >= 2 && play < 4 && t - last > 2.2;
      toy.visible = pass;
      if (pass) {
        const u = (1 - Math.cos(play * pi)) / 2;
        toy.position.lerpVectors(
          kids[0].seated.position,
          kids[1].seated.position,
          u,
        );
        toy.position.y += 1.45 + 1.55 * Math.abs(Math.sin(play * pi));
        toy.position.z += 1.18;
        toy.rotation.z = t * 5;
      }
      people.forEach(({ head, arm, side, bottle, seated, kid }, i) => {
        const elapsed = t - last;
        const wave =
          who === i && elapsed > 0 && elapsed < 2.12
            ? Math.min(1, elapsed * 3, (2.12 - elapsed) * 3)
            : 0;
        head.rotation.y = 0.159 * Math.sin(t * 0.83 + i * 2.2) * (1 - wave);
        head.rotation.x =
          -0.082 +
          0.046 * Math.sin(t * 1.42 + i) +
          wave * 0.126 * Math.sin(elapsed * 6);
        head.rotation.z = 0.048 * Math.sin(t * 0.89 + i) - side * wave * 0.104;
        arm.rotation.z = side * wave * (1.68 + 0.26 * Math.sin(elapsed * 13));
        arm.rotation.x = -wave * 0.55;
        const chat = (t + (i % 2) * 0.33) % 13,
          chatting = Math.sin(pi * Math.min(1, chat / 4));
        const turn = (i % 2 ? -1 : 1) * chatting;
        const reply = t - last - 0.58;
        const response =
          i !== who && Math.abs(who - i) === 1 && reply > 0 && reply < 2
            ? Math.sin((reply * pi) / 2)
            : 0;
        head.rotation.y += turn * 0.52 + response * Math.sign(who - i) * 0.52;
        head.rotation.x +=
          chatting * 0.12 * Math.sin(chat * 7) +
          response * 0.15 * Math.sin(reply * 9);
        seated.position.y =
          0.62 +
          0.023 * Math.sin(t * 2 + i) +
          0.055 * chatting * Math.abs(Math.sin(chat * 5));
        if (pass && kid) {
          head.rotation.y = (toy.position.x - seated.position.x) * 0.23;
          head.rotation.x = -0.26 * Math.abs(Math.sin(play * pi));
          arm.rotation.z = side * (1.18 + 0.47 * Math.cos(play * pi));
        }
        if (t - pet < 2 && kid) {
          head.rotation.y = -0.58;
          head.rotation.x = 0.3;
        }
        if (bottle) {
          bottle.rotation.y = 0.12 * Math.sin(t * 1.8 + i) + wave * 0.44;
          bottle.rotation.z = side * wave * 0.14;
        }
      });
      const k = Math.min(1, (t - pet) / 1.25);
      const chase = Math.sin(pi * Math.min(1, ((t + 4) % 29) / 6)) ** 2;
      cat.position.x = -4.48 + 2.6 * chase;
      cat.position.z = 2.33 + 2.5 * chase;
      cat.rotation.y = 0.44 + chase;
      cat.position.y = 0.12 + Math.abs(Math.sin(k * 2 * pi)) * (1 - k) * 0.94;
      face.rotation.z = 0.13 * Math.sin(t * 1.6) + 0.42 * Math.sin(k * 2 * pi);
      face.rotation.y = 0.29 * Math.sin(t * 0.84);
      tail.rotation.z = 0.35 * Math.sin(t * 3.16);
    },
  };
}
