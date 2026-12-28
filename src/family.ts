import * as T from "three";
import { familyDefaults, type Look } from "../config";
import { group, pi, red, ivory, type Tools } from "./craft";
import { figure, tailor, floor } from "./people";
import { texture } from "./art";
import { outfit } from "./wardrobe";

export function relatives(
  root: T.Group,
  b: Tools,
  host: boolean,
  entrance: boolean,
  platinum: boolean,
  look: Look,
) {
  const { put, ball, rod, line, shadow, target } = b;
  const hair = "#402120";
  const members = look.family ?? familyDefaults,
    kit = tailor();
  const people = members.map((m, i) => {
    const x =
      members.length === 4
        ? (host ? [-4.88, -2.16, 2.16, 4.88] : [-4.37, -1.62, 1.52, 4.32])[i]
        : (i - (members.length - 1) / 2) *
            Math.min(2.7, 9.7 / Math.max(1, members.length - 1)) +
          (host ? (i < members.length / 2 ? -1 : 1) : 0);
    const dress = outfit(m, look.region ?? 0),
      person = figure(root, b, dress, kit, {
        perfume: platinum,
        stands: m.kind > 1 && !platinum && dress.hold === 1,
      }),
      { root: seated, kid } = person;
    seated.position.set(x, 0.62, kid ? -4.3 : -4.95);
    seated.name = "relative" + i;
    seated.rotation.y = -x * 0.081;
    seated.scale.setScalar(
      (kid ? 0.81 : 1.12) * dress.scale * Math.min(1, 4.3 / members.length),
    );
    shadow(seated, 0, 0.3, 3.1, 2.65);
    target(seated, "family" + i, 0, 1.89, 0.12, 2.38, 3.84, 1.91);
    const plaque = texture(320, 84, () => {});
    const map = new T.CanvasTexture(plaque);
    map.colorSpace = T.SRGBColorSpace;
    const tag = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }));
    tag.position.y = 4.48;
    const span = Math.min(
      2.54,
      (members.length > 4 ? 1.81 : 2.44) / seated.scale.x,
    );
    tag.scale.set(span, span * 0.35, 1);
    seated.add(tag);
    let previousName: string | undefined;
    function rename(value = "") {
      if (previousName === value) return;
      previousName = value;
      tag.visible = !!value;
      const c = plaque.getContext("2d")!;
      c.clearRect(0, 0, 320, 84);
      c.fillStyle = "#39231bea";
      c.beginPath();
      c.roundRect(1, 1, 318, 82, 38);
      c.fill();
      c.direction = "rtl";
      c.textAlign = "center";
      c.font = "bold 53px Noto, sans-serif";
      c.fillStyle = "#ffedbb";
      c.fillText(value, 160, 59, 286);
      map.needsUpdate = true;
    }
    rename(m.name);
    return {
      rename,
      ...person,
      seated,
      x,
      free: dress.hold === 1,
      pose: new Float32Array(7),
    };
  });
  // The cat sits in front of the carpet, across from the fire.
  const home = { x: 3.7, z: 5.3 };
  const cat = group(root, home.x, 0.03, home.z),
    under = group(root, home.x, 0, home.z);
  cat.rotation.y = -0.44;
  cat.scale.setScalar(0.84);
  const fur = "#de7627",
    cream = "#ffefc9",
    stripe = "#a94419";
  shadow(under, 0, 0, 2.4, 1.9);
  ball(cat, fur, 0, 0.6, 0, 0.56, 0.69, 0.474);
  ball(cat, cream, 0, 0.563, 0.238, 0.416, 0.548, 0.291);
  const face = group(cat, 0, 1.39, 0.12);
  ball(face, fur, 0, 0, 0, 0.69, 0.615, 0.57);
  const trail = new T.CatmullRomCurve3(
    [
      [home.x, home.z],
      [1.4, 7.2],
      [-2, 7.5],
      [-5.5, 7.4],
      [-6.65, 6],
      [-5.9, 4.86],
      [-5.3, 6.8],
      [-4, 7.6],
      [-2.5, 7.16],
      [1.65, 6.94],
      [5.65, 6],
      [6.45, 4.78],
      [4.36, 4.87],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
  );
  const spot = new T.Vector3(),
    heading = new T.Vector3();
  const paws = [group(cat), group(cat)];
  for (const s of [-1, 1]) {
    ball(
      paws[s < 0 ? 0 : 1],
      cream,
      0.251 * s,
      0.142,
      0.378,
      0.195,
      0.142,
      0.231,
    );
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

  // A free-handed child can step into the aisle without crossing the host.
  const helper = !platinum && kids.find((p) => p.free && p.x < 0 && p.x > -4.6);
  const water = group(root, -3.89, 0.07, -1.43);
  const glass = helper
    ? group(helper.elbow, helper.side * 0.42, 0.19, 0.57)
    : undefined;
  if (glass) {
    put(water, "pot", "#b45b3c", 0, 0.46, 0, 0.36, 0.86, 0.36, pi);
    put(water, "pot", "#bc6241", 0, 1, 0, 0.48, 0.34, 0.48);
    for (const y of [0.75, 0.84, 1.16])
      put(
        water,
        "metal",
        ivory,
        0,
        y,
        0,
        y > 1 ? 0.36 : 0.46,
        0.047,
        y > 1 ? 0.36 : 0.46,
      );
    put(water, "metal", "#5499b0", 0, 1.19, 0, 0.3, 0.024, 0.3);
    shadow(water, 0, 0, 1.22, 1.22);
    put(glass, "pot", ivory, 0, 0, 0, 0.17, 0.28, 0.17, pi);
    put(glass, "metal", "#5499b0", 0, 0.14, 0, 0.165, 0.03, 0.165);
    glass.visible = false;
  }
  toy.visible = false;
  // Each beat has a leader and a partner. Taps interrupt the idle scenes.
  const pulse = (seconds: number, duration: number) =>
    Math.sin(pi * Math.min(1, Math.max(0, seconds / duration))) ** 2;
  const handA = new T.Vector3(),
    handB = new T.Vector3();
  function palm(person: (typeof people)[number], out: T.Vector3) {
    person.arm.updateMatrix();
    person.seated.updateMatrix();
    return out
      .set(person.side * 0.2, -0.72, 1.04)
      .applyMatrix4(person.arm.matrix)
      .applyMatrix4(person.seated.matrix);
  }
  const beats = [
    "story",
    "toast",
    "catch",
    "laugh",
    "whisper",
    "wave",
    "show",
    "cat",
    "echo",
    "greet",
  ] as const;
  let last = entrance ? 0.35 : -10,
    who = Math.min(2, people.length - 1),
    pet = -10,
    prop = "",
    propAt = -10,
    round = 0;
  let previous = 0,
    walk = 0;
  return {
    names(list = familyDefaults) {
      people.forEach((p, i) => p.rename(list[i]?.name));
    },
    people: people.map((p) => p.seated),
    touch(id: string, t: number) {
      if (id.startsWith("family")) {
        who = Number(id.slice(-1));
        last = t;
        round++;
        propAt = -10;
      } else {
        if (id === "cat") pet = t;
        prop = id;
        propAt = t;
        last = -10;
      }
    },
    animate(t: number, reduce: boolean, editing: boolean) {
      if (reduce) return;
      const dt = Math.min(0.08, t - previous),
        blend = 1 - Math.exp(-12 * dt);
      previous = t;
      const age = t - last,
        tapped = age >= 0 && age < 4.5,
        reacting = t - propAt < 3.2;
      const cycle = Math.floor(t / 5.8),
        clock = tapped ? age : t % 5.8;
      const lead = tapped ? who : (cycle + 1) % people.length;
      const neighbor =
        lead === people.length - 1 ? Math.max(0, lead - 1) : lead + 1;
      const scene = tapped
        ? (["wave", "laugh", "story", "echo", "greet"] as const)[round % 5]
        : beats[cycle % beats.length];
      const trip = editing ? -1 : (t % 58) - 36;
      const pass =
        !reacting && scene === "catch" && kids.length >= 2 && clock < 4;
      toy.visible = pass;
      const first =
          kids[Math.floor(cycle / beats.length) % Math.max(1, kids.length)],
        second =
          kids[
            (Math.floor(cycle / beats.length) + 1) % Math.max(1, kids.length)
          ];
      people.forEach((person, i) => {
        const { head, eyes, arm, shoulder, elbow, side, bottle, seated, kid } =
          person;
        const delay = Math.abs(i - lead) * 0.32,
          dir = Math.sign((lead === i ? neighbor : lead) - i);
        const pair = i === lead || i === neighbor;
        const local = clock - delay;
        const listen = pulse(clock, 4.5),
          beat = pulse(local, 3.2);
        const talking = pulse(clock - (i === lead ? 0 : 1.8), 2.3);
        let turn = 0,
          nod = 0,
          tilt = 0,
          lift = 0,
          wave = 0,
          bounce = 0,
          lean = 0;
        if (reacting) {
          const age = t - propAt - i * 0.08,
            reaction = pulse(age, 2.8);
          if (prop === "cannon") {
            bounce = 0.22 * pulse(age, 0.72);
            nod = -0.46 * reaction;
            turn = 0.42 * reaction;
            wave = (kid ? 1 : 0.4) * reaction;
          } else if (prop === "coffee") {
            lift = reaction;
            nod = 0.18 * reaction;
          } else if (prop === "door" || prop === "camel") {
            wave = reaction;
            turn = 0.3 * dir * reaction;
          } else {
            turn =
              (({ tv: -6, fire: -4, cat: 3.7, radio: 5.6 }[prop] ?? 0) -
                seated.position.x) *
              0.095 *
              reaction;
            nod = 0.29 * reaction;
            tilt = side * 0.14 * reaction;
            if (kid && prop === "cat") wave = 0.74 * reaction;
          }
        } else if (pass) {
          const participant = person === first || person === second;
          const u = (1 - Math.cos(clock * pi)) / 2;
          const x =
            first.seated.position.x * (1 - u) + second.seated.position.x * u;
          turn = Math.max(
            -0.58,
            Math.min(0.58, (x - seated.position.x) * 0.19),
          );
          nod = 0.18 - 0.49 * Math.abs(Math.sin(clock * pi));
          if (participant) {
            wave = 0.39 + 0.29 * (person === first ? u : 1 - u);
            bounce = 0.08 * Math.abs(Math.sin(clock * pi));
          }
        } else {
          switch (scene) {
            case "whisper":
              turn = dir * listen * (pair ? 0.68 : 0.22);
              lean = dir * listen * (pair ? 0.095 : 0);
              tilt = -lean;
              nod = 0.15 * talking * Math.sin(clock * 8);
              break;
            case "toast":
            case "show":
              lift = (scene === "show" && bottle ? 1.18 : 0.86) * beat;
              turn = dir * listen * 0.37;
              nod = (kid ? 0.14 : -0.08) * beat;
              if (kid && !bottle) wave = 0.55 * beat;
              break;
            case "laugh":
              bounce = beat * Math.abs(Math.sin(local * 9)) * 0.14;
              nod = beat * (0.15 * Math.sin(local * 9) - 0.17);
              turn = dir * 0.37 * listen;
              tilt = side * 0.12 * beat;
              wave = beat * 0.48;
              break;
            case "wave":
            case "greet":
              wave = pulse(
                clock - (scene === "wave" ? delay : i === lead ? 0 : 1.32),
                2.52,
              );
              nod = 0.15 * wave * Math.sin(local * 7);
              turn = i === lead ? 0 : dir * 0.4 * listen;
              break;
            case "cat":
              turn = (3 - seated.position.x) * 0.096 * listen;
              nod = 0.34 * beat;
              if (kid) wave = beat * 0.55;
              break;
            case "echo":
              nod = 0.27 * Math.sin(local * 6) * beat;
              tilt = 0.22 * Math.cos(local * 4) * beat;
              turn = dir * 0.36 * listen;
              wave = 0.65 * beat;
              break;
            default:
              turn = dir * 0.54 * listen;
              nod = 0.14 * Math.sin(clock * 7) * talking;
              wave = pair ? 0.65 * talking : 0;
              lean = dir * 0.04 * listen;
          }
          if (tapped && i === lead) wave = Math.max(wave, pulse(age, 1.9));
        }
        let rise = 0;
        if (person === helper && glass) {
          const smooth = T.MathUtils.smoothstep,
            step = (a: number, b: number) =>
              smooth(trip, a, b) - smooth(trip, 9 - b, 9 - a);
          const out = step(0.45, 2.21),
            across = step(1.48, 3.68);
          rise = step(0, 0.84);
          person.stand(rise > 0.5);
          seated.position.x = T.MathUtils.lerp(person.x, -3.58, across);
          seated.position.z = -4.3 + 1.89 * out;
          seated.rotation.y =
            -person.x * 0.081 * (1 - rise) -
            0.35 * rise +
            Math.sign(-3.58 - person.x) * 0.83 * (out - across);
          glass.visible = trip > 3.92 && trip < 6.16;
          if (rise) {
            lift = 1.44 * pulse(trip - 4, 1.94);
            wave = 0;
            turn = 0;
            nod = 0.28 * across - lift * 0.16;
            bounce = 0.052 * Math.abs(Math.sin(trip * 9)) * (rise - across);
            lean = 0.031 * Math.sin(trip * 9);
          }
        }
        const pose = person.pose;
        [turn, nod, tilt, lift, wave, bounce, lean].forEach(
          (target, k) => (pose[k] += (target - pose[k]) * blend),
        );
        [turn, nod, tilt, lift, wave, bounce, lean] = pose;
        eyes.scale.y =
          1 - 0.92 * pulse((t + i * 1.97) % (3.2 + i * 0.33), 0.17);
        head.rotation.set(
          -0.08 + 0.046 * Math.sin(t * 1.42 + i) + nod,
          0.11 * Math.sin(t * 0.83 + i * 2.2) + turn,
          0.042 * Math.sin(t * 0.89 + i) + tilt - side * wave * 0.1,
        );
        seated.rotation.z = -lean;
        seated.position.y =
          T.MathUtils.lerp(0.62, -floor * seated.scale.x + 0.06, rise) +
          0.023 * Math.sin(t * 2 + i) +
          bounce;
        arm.rotation.z = side * wave * (1.68 + 0.29 * Math.sin(t * 12 + i));
        arm.rotation.x = -wave * 0.55;
        shoulder.rotation.x = -0.62 * lift;
        elbow.rotation.x = -shoulder.rotation.x;
        elbow.rotation.z = side * 0.18 * lift;
        if (bottle)
          bottle.rotation.y = 0.12 * Math.sin(t * 1.8 + i) + wave * 0.44;
      });
      if (pass) {
        const u = (1 - Math.cos(clock * pi)) / 2;
        toy.position.lerpVectors(palm(first, handA), palm(second, handB), u);
        toy.position.y += 1.68 * Math.abs(Math.sin(clock * pi));
        toy.position.z += 0.5 * Math.abs(Math.sin(clock * pi));
        toy.rotation.z = t * 5;
      }
      const k = Math.min(1, (t - pet) / 1.25);
      // Walk the open strip between the table and the front sofa, clear of the fire.
      if (!editing && k === 1) walk += dt;
      const phase = walk % 40,
        leg = Math.floor(phase / 20),
        local = phase % 20;
      const fraction = T.MathUtils.smoothstep(local, 4, 19),
        stride = Math.sin(pi * fraction);
      const progress = (leg + fraction) * 0.5;
      trail.getPointAt(progress, spot);
      trail.getTangentAt(progress, heading);
      under.position.x = cat.position.x = spot.x;
      under.position.z = cat.position.z = spot.z;
      const facing = Math.atan2(heading.x, heading.z),
        delta = facing - cat.rotation.y;
      cat.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * blend * stride;
      paws.forEach(
        (paw, i) =>
          (paw.position.z = 0.18 * stride * Math.sin(walk * 11 + i * pi)),
      );
      cat.position.y =
        0.03 +
        0.064 * stride * Math.abs(Math.sin(walk * 11)) +
        Math.abs(Math.sin(k * 2 * pi)) * (1 - k) * 0.94;
      face.rotation.z = 0.13 * Math.sin(t * 1.6) + 0.42 * Math.sin(k * 2 * pi);
      face.rotation.y = 0.29 * Math.sin(t * 0.84);
      tail.rotation.z = 0.35 * Math.sin(t * 3.16);
    },
  };
}
