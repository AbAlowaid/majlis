import * as T from "three";
import { config as C } from "../config";
import { label, texture } from "./art";

type Item = (typeof C.perfumes)[number];
const logo = new Image();
logo.src = C.logo;
function artwork(item: Item) {
  const round = item.shape === "round",
    seal = item.shape === "medallion";
  const a = texture(512, 800, (c) => {
    if (seal) {
      c.beginPath();
      c.arc(256, 400, 238, 0, Math.PI * 2);
      c.fillStyle = "#180e0a";
      c.fill();
      c.strokeStyle = "#e2a94e";
      c.lineWidth = 28;
      c.stroke();
      c.lineWidth = 5;
      c.setLineDash([6, 7]);
      c.beginPath();
      c.arc(256, 400, 199, 0, Math.PI * 2);
      c.stroke();
    }
    if (round) {
      c.fillStyle = item.label;
      c.fillRect(0, 0, 512, 800);
      c.strokeStyle = "#d4a456";
      c.lineWidth = 14;
      c.strokeRect(7, 7, 498, 786);
      const g = c.createLinearGradient(0, 0, 512, 0);
      for (const [i, color] of [
        "#a76c2f",
        "#e9bc69",
        "#ffe3a0",
        "#bb7d2f",
      ].entries())
        g.addColorStop(i / 3, color);
      c.fillStyle = g;
      c.fillRect(0, 401, 512, 91);
      label(c, item.print, 256, 454, 74, 440, "#23120e");
      label(c, "EXTRAIT DE PARFUM", 256, 715, 32, 396, item.ink);
    } else if (!seal) {
      label(c, item.print, 256, 532, 87, 480, item.ink);
      label(c, "Eau de Parfum", 256, 756, 41, 448, "#161015");
    }
  });
  const map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const stamp = () => {
    const c = a.getContext("2d")!;
    const mark = texture(300, 300, (ctx) => {
      ctx.drawImage(logo, 0, 0, 300, 300);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = item.ink;
      ctx.fillRect(0, 0, 300, 300);
    });
    c.drawImage(
      mark,
      seal ? 126 : 102,
      seal ? 270 : 40,
      seal ? 260 : 308,
      seal ? 260 : 308,
    );
    map.needsUpdate = true;
  };
  if (logo.naturalWidth) stamp();
  else logo.addEventListener("load", stamp, { once: true });
  return new T.MeshBasicMaterial({
    map,
    transparent: !round,
    side: T.FrontSide,
  });
}

function gloss(color: string, glass = false) {
  const map = new T.CanvasTexture(
    texture(512, 128, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 512, 128);
      const g = c.createLinearGradient(0, 0, 512, 0);
      for (const [x, alpha] of [
        [0, 0.05],
        [0.06, 0.32],
        [0.08, 0.06],
        [0.22, 0],
        [0.29, 0.03],
        [0.32, 0.6],
        [0.335, 0.12],
        [0.39, 0],
        [0.42, 0.01],
        [0.433, 0.42],
        [0.44, 0.16],
        [0.49, 0.03],
        [0.55, 0.035],
        [0.575, 0.32],
        [0.617, 0.36],
        [0.62, 0],
        [0.68, 0.12],
        [0.71, 0.5],
        [0.74, 0.02],
        [0.86, 0.05],
        [1, 0.05],
      ])
        g.addColorStop(x, "rgba(255,247,238," + alpha + ")");
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 128);
    }),
  );
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshPhongMaterial({
    map,
    specular: "#817770",
    shininess: 88,
    transparent: glass,
    opacity: glass ? 0.33 : 1,
    depthWrite: !glass,
    side: glass ? T.DoubleSide : T.FrontSide,
  });
}
export function perfumeModel(item: Item, color: number, trophy = false) {
  const body = new T.Group();
  function turn(m: T.Material, profile: number[][], flat = 1) {
    const geom = new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      trophy ? 24 : 80,
    );
    const mesh = new T.Mesh(geom, m);
    mesh.rotation.y = Math.PI;
    mesh.scale.z = flat;
    body.add(mesh);
    return mesh;
  }
  const black = gloss(trophy ? "#c57b11" : "#0b090e");
  const shape = item.shape;
  const bundles: Record<string, number[]> = {
    events: [1, 10, 2],
    musks: [17, 19, 20, 18],
    trio: [3, 4, 5],
    gardenDuo: [4, 3],
    loveDuo: [4, 5],
    four: [3, 4, 6, 5],
  };
  const set = bundles[shape];
  if (set) {
    const k = set.length === 4 ? 0.5 : set.length === 3 ? 0.64 : 0.84;
    set.forEach((idx, j) => {
      const bottle = perfumeModel(C.perfumes[idx], color);
      bottle.scale.setScalar(k);
      bottle.position.set((j - (set.length - 1) / 2) * k * 0.84, 0, 0);
      body.add(bottle);
    });
    return body;
  }
  const tint = (base: string) => (color ? C.bottles[color] : base);
  function tube(
    mat: T.Material,
    y: number,
    h: number,
    r: number,
    top = r,
    edges = 40,
  ) {
    const mesh = new T.Mesh(new T.CylinderGeometry(top, r, h, edges), mat);
    mesh.position.y = y + h / 2;
    body.add(mesh);
    return mesh;
  }
  if (shape.endsWith("Oil")) {
    const metal = gloss(
      (
        {
          blackOil: "#151316",
          copperOil: "#b25c31",
          silverOil: "#aaa7a4",
        } as Record<string, string>
      )[shape] || "#e2a039",
    );
    const liquid = gloss(
      tint(
        shape === "goldOil"
          ? "#ee9c12"
          : shape === "vipOil"
            ? "#f9da94"
            : "#f1dfc7",
      ),
    );
    tube(liquid, 0.09, 1.03, 0.238, 0.238, 12);
    tube(gloss("#f7e3ca", true), 0, 1.16, 0.292, 0.292, 12);
    tube(metal, 1.12, 0.61, 0.265);
    for (const y of [1.13, 1.46, 1.62, 1.71]) tube(metal, y, 0.045, 0.292);
    return body;
  }
  if (shape === "cream") {
    const gold = gloss("#ce8221");
    tube(gloss(tint("#eddabd")), 0.05, 0.62, 0.54, 0.54, 12);
    tube(gloss("#f7e3ca", true), 0, 0.76, 0.595, 0.595, 12);
    tube(gold, 0.73, 0.15, 0.56, 0.38);
    tube(gold, 0.88, 0.48, 0.38);
    for (const y of [0.86, 1.28]) tube(gold, y, 0.08, 0.442);
    turn(gloss("#ffe5b8"), [
      [0, 1.36],
      [0.06, 1.36],
      [0.19, 1.56],
      [0.17, 1.64],
      [0, 1.82],
    ]);
    return body;
  }
  if (shape === "refill") {
    for (const [i, c] of ["#155383", "#e5afb9", "#121216"].entries()) {
      const atom = new T.Group();
      body.add(atom);
      const paint = gloss(tint(c));
      const part = (mat: T.Material, y: number, h: number, r: number) => {
        const t = tube(mat, y, h, r);
        atom.add(t);
        return t;
      };
      part(paint, 0, 1.06, 0.208);
      part(gloss("#c89556"), 1.06, 0.055, 0.202);
      part(
        i ? paint : gloss("#c89556"),
        1.115,
        i ? 0.47 : 0.25,
        i ? 0.208 : 0.15,
      );
      if (!i) part(black, 1.365, 0.12, 0.074);
      const window = part(black, 0.26, 0.57, 0.068);
      window.position.z = 0.155;
      atom.position.x = (i - 1) * 0.54;
      atom.rotation.z = (1 - i) * 0.09;
    }
    return body;
  }
  if (shape === "oud") {
    const brass = gloss(tint("#9a5321"));
    turn(brass, [
      [0, 0],
      [0.45, 0],
      [0.5, 0.06],
      [0.24, 0.28],
      [0.32, 0.38],
      [0.64, 0.57],
      [0.7, 0.87],
      [0.74, 0.91],
      [0.66, 0.93],
      [0.59, 0.74],
      [0, 0.73],
    ]);
    for (let i = 0; i < 13; i++) {
      const chip = tube(
        gloss(["#341f16", "#704323", "#502917"][i % 3]),
        0.71,
        0.34 + (i % 4) * 0.1,
        0.092,
        0.052,
        5,
      );
      chip.position.x = 0.41 * Math.cos(i * 2.4);
      chip.position.z = 0.35 * Math.sin(i * 2.4);
      chip.rotation.z = Math.cos(i) * 0.94;
    }
    return body;
  }
  if (shape === "mist" || shape === "spray") {
    const mist = shape === "mist";
    const coat = gloss(tint(mist ? "#141319" : "#f29831"));
    turn(coat, [
      [0, 0],
      [0.29, 0],
      [0.305, 0.04],
      [0.305, mist ? 0.96 : 1.23],
      [mist ? 0.19 : 0.305, mist ? 1.07 : 1.25],
      [0, mist ? 1.07 : 1.25],
    ]);
    if (!mist) tube(black, 1.25, 0.52, 0.305);
    else {
      tube(black, 1.04, 0.27, 0.17);
      tube(black, 1.31, 0.29, 0.11);
      const nozzle = new T.Mesh(new T.BoxGeometry(0.64, 0.17, 0.22), black);
      nozzle.position.set(0.07, 1.63, 0);
      body.add(nozzle);
      const trigger = tube(black, 1.24, 0.37, 0.047);
      trigger.position.x = 0.245;
      trigger.rotation.z = 0.48;
    }
    const stamp = new T.Mesh(
      new T.CylinderGeometry(0.309, 0.309, 0.58, 32, 1, true, -0.71, 1.42),
      artwork({
        ...item,
        shape: mist ? "medallion" : "slim",
        print: mist ? "" : "دوبامين",
        ink: mist ? "#eabb55" : "#231919",
      }),
    );
    stamp.position.y = mist ? 0.68 : 0.72;
    body.add(stamp);
    return body;
  }
  const art = artwork(item);
  if (item.shape === "round") {
    const coat = gloss(trophy ? "#d38308" : C.bottles[color]);
    turn(coat, [
      [0, 0],
      [0.353, 0],
      [0.381, 0.018],
      [0.393, 0.056],
      [0.393, 1.158],
      [0.389, 1.18],
      [0.37, 1.204],
      [0.239, 1.27],
      [0.21, 1.31],
      [0.21, 1.4],
      [0, 1.4],
    ]);
    turn(black, [
      [0, 1.36],
      [0.235, 1.36],
      [0.239, 1.4],
      [0.24, 1.74],
      [0.225, 1.758],
      [0, 1.76],
    ]);
    turn(trophy ? gloss("#6c340e") : black, [
      [0.21, 1.322],
      [0.22, 1.325],
      [0.22, 1.348],
      [0.21, 1.35],
    ]);
    const labelMesh = new T.Mesh(
      new T.CylinderGeometry(0.396, 0.396, 0.951, 64, 1, true, -0.89, 1.78),
      art,
    );
    labelMesh.position.y = 0.61;
    body.add(labelMesh);
  } else {
    const seal = item.shape === "medallion",
      width = seal ? 0.472 : 0.356;
    const liquid = gloss(color ? C.bottles[color] : item.label);
    turn(
      liquid,
      [
        [0, 0.17],
        [width * 0.49, 0.17],
        [width * 0.65, 0.206],
        [width * 0.7, 0.25],
        [width * 0.88, 1.225],
        [width * 0.8, 1.267],
        [0.102, 1.3],
        [0, 1.305],
      ],
      0.66,
    );
    turn(
      gloss("#ffe9c1", true),
      [
        [0, 0],
        [width * 0.755, 0],
        [width * 0.808, 0.038],
        [width, 1.245],
        [width * 0.986, 1.293],
        [width * 0.65, 1.355],
        [0.15, 1.37],
        [0, 1.38],
      ],
      0.71,
    );
    turn(gloss("#b98439"), [
      [0, 1.31],
      [0.165, 1.31],
      [0.166, 1.39],
      [0, 1.39],
    ]);
    turn(black, [
      [0, 1.38],
      [0.171, 1.38],
      [0.22, 1.797],
      [0.211, 1.821],
      [0, 1.832],
    ]);
    const face = new T.Mesh(
      new T.PlaneGeometry(seal ? 0.39 : 0.415, seal ? 0.61 : 1.13),
      art,
    );
    face.position.set(0, 0.712, width * 0.66);
    face.rotation.x = 0.074;
    body.add(face);
  }
  return body;
}
