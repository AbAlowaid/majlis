import { config as C, type Wrap } from "../config";

// The same motifs are used by the WebGL materials and the lightweight renderer.
export function motif(i: number) {
  const shapes = [
    "M0 58 30 6 60 58ZM18 49 30 28 42 49Z",
    "M30 60V8M30 25 9 7M30 25 51 7M30 42 9 23M30 42 51 23M30 59 9 40M30 59 51 40",
    "M30 0 39 20 60 30 39 40 30 60 21 40 0 30 21 20ZM10 10H50V50H10Z",
    "M0 60V30Q0 12 30 2Q60 12 60 30V60M10 60V31Q10 20 30 12Q50 20 50 31V60",
    "M0 15 30 0 60 15 30 30ZM0 45 30 30 60 45 30 60ZM30 0V60",
    "M0 54H10V40H20V26H30V12H40V0M20 60V50H30V36H40V22H50V8H60",
    "M0 0 30 30 60 0M0 30 30 60 60 30M0 15 30 45 60 15M0 45 15 60M60 45 45 60",
    "M0 0H60V60H0ZM0 30 30 0 60 30 30 60ZM15 15H45V45H15Z",
  ];
  return shapes[i];
}
export function texture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  draw(a.getContext("2d")!);
  return a;
}
// The catalog has a fixed set of motifs. Reuse their painted surfaces between scenes.
export const mark = new Image();
mark.src = C.logo;
export const logoReady = mark.decode().catch(() => {});
const prints: HTMLCanvasElement[] = [];
const cards: HTMLCanvasElement[] = [];
export function printBox(i: number) {
  return (prints[i] ??= texture(512, 384, (c) => {
    const grad = c.createLinearGradient(0, 0, 512, 360);
    grad.addColorStop(0, C.boxes[i]);
    grad.addColorStop(0.45, C.boxes[i]);
    grad.addColorStop(1, "#220e1c");
    c.fillStyle = grad;
    c.fillRect(0, 0, 512, 384);
    c.lineWidth = 2;
    c.strokeStyle = "#ffcd75";
    c.globalAlpha = 0.32;
    for (let y = 0; y < 384; y += 60)
      for (let x = 0; x < 512; x += 60) {
        c.save();
        c.translate(x, y);
        c.stroke(new Path2D(motif(i)));
        c.restore();
      }
    c.globalAlpha = 1;
    c.lineWidth = 4;
    c.strokeRect(12, 12, 488, 360);
    c.lineWidth = 1;
    c.strokeRect(21, 21, 470, 342);
    for (const x of [16, 496])
      for (const y of [16, 368]) {
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 4);
        c.fillStyle = "#fdd693";
        c.fillRect(-11, -11, 22, 22);
        c.restore();
      }
    c.fillStyle = C.boxes[i];
    c.fillRect(185, 159, 142, 181);
    c.strokeRect(185, 159, 142, 181);
    if (mark.naturalWidth)
      c.drawImage(
        texture(256, 256, (ctx) => {
          ctx.drawImage(mark, 0, 0, 256, 256);
          ctx.globalCompositeOperation = "source-in";
          ctx.fillStyle = "#ffe19c";
          ctx.fillRect(0, 0, 256, 256);
        }),
        182,
        172,
        148,
        148,
      );
  }));
}
export function label(
  c: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  max: number,
  color = "#ffdf9c",
) {
  c.font = "bold " + size + 'px "Amiri",serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(s, x, y, max);
}
export function tag(w: Wrap) {
  return (cards[w.card] ??= texture(280, 150, (c) => {
    c.fillStyle = "#ffe7b8";
    c.fillRect(0, 0, 280, 150);
    c.strokeStyle = "#99542a";
    c.lineWidth = 4;
    c.strokeRect(8, 8, 264, 134);
    label(c, C.cards[w.card], 140, 84, 45, 246, "#70283a");
  }));
}
export function bottleSvg(i: number) {
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 128"><defs><linearGradient id="g"><stop stop-color="#985125"/><stop offset=".3" stop-color="#ffe1a0"/><stop offset=".7" stop-color="#bc792c"/><stop offset="1" stop-color="#ffe2af"/></linearGradient><linearGradient id="b"><stop stop-color="#451628"/><stop offset=".25" stop-color="${C.bottles[i]}"/><stop offset=".38" stop-color="#ffc879"/><stop offset=".48" stop-color="${C.bottles[i]}"/><stop offset="1" stop-color="#331324"/></linearGradient></defs><rect x="34" y="4" width="32" height="24" rx="6" fill="url(#g)"/><rect x="38" y="30" width="24" height="8" fill="url(#g)"/><rect x="12" y="38" width="76" height="82" rx="16" fill="url(#b)" stroke="#fac47e" stroke-width="3"/><path d="M18 108H82" stroke="#fcc993" stroke-width="4"/><rect x="27" y="56" width="46" height="38" fill="#ffda8c"/><text x="50" y="79" font-size="9" text-anchor="middle" fill="#572322">${C.brand.replace(/[<>&]/g, "")}</text></svg>`,
    )
  );
}
/** Gifts laid out on the table. Any older ones are in the gift list. */
export const tableFull = 30;
export function positions(n: number) {
  if (n > 12) {
    // Up to five full rows, filling the table towards the guests.
    const depth = n <= 20 ? 4 : 5,
      s = n <= 20 ? 0.66 : 0.52;
    return Array.from({ length: depth }, (_, row) => {
      const count = Math.floor((n + depth - 1 - row) / depth);
      return Array.from({ length: count }, (_, j) => {
        const side = j - (count - 1) / 2;
        return {
          x: (side + (row % 2 ? 0.12 : -0.12)) * 1.96 * s,
          z: (row - (depth - 1) / 2) * 1.92 * s + 0.3 - Math.abs(side) * 0.05,
          s,
          a: side * -0.07 + (j % 2 ? 0.05 : -0.04),
        };
      });
    }).flat();
  }
  const rows =
    n <= 3
      ? [n]
      : n <= 8
        ? [Math.ceil(n / 2), Math.floor(n / 2)]
        : [Math.ceil(n / 3), Math.ceil((n - 1) / 3), Math.floor(n / 3)];
  const scale = n <= 3 ? 1.19 : n <= 6 ? 1.04 : n <= 8 ? 0.9 : 0.75;
  return rows.flatMap((count, row) =>
    Array.from({ length: count }, (_, j) => {
      const side = j - (count - 1) / 2,
        z = (row - (rows.length - 1) / 2) * 1.69 * scale;
      return {
        x: side * 1.93 * scale,
        z: z - Math.abs(side) * 0.16,
        s: scale * (row === 0 ? 1.02 : 0.98),
        a: side * -0.19 + (j % 2 ? 0.08 : -0.06),
      };
    }),
  );
}
