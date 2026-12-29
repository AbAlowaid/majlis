import { Resvg, initWasm } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
import font from "./amiri.ttf";
import latin from "./latin.ttf";
import photo from "./courtyard.jpg";
import logo from "../public/jzl.png";
import { encode } from "jpeg-js";
import { config as C } from "../config";

let init: ReturnType<typeof initWasm> | undefined;
export const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function data(bytes: ArrayBuffer, mime: string) {
  const a = new Uint8Array(bytes);
  let s = "";
  for (let i = 0; i < a.length; i += 8192)
    s += String.fromCharCode(...a.subarray(i, i + 8192));
  return "data:image/" + mime + ";base64," + btoa(s);
}
const scene = data(photo, "jpeg"),
  mark = data(logo, "png");
const options = {
  font: {
    fontBuffers: [new Uint8Array(font), new Uint8Array(latin)],
    loadSystemFonts: false,
    defaultFontFamily: "Amiri",
  },
};
const start =
  '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630">';
function caption(
  text: string,
  y: number,
  maxSize: number,
  width: number,
  fill: string,
  x = 900,
) {
  const el =
    '<text x="0" y="0" font-family="Amiri" font-size="100" font-weight="bold" fill="' +
    fill +
    '">' +
    escape(text) +
    "</text>";
  const measure = new Resvg(start + el + "</svg>", options);
  const box = measure.getBBox();
  const scale = Math.min(maxSize / 100, width / (box?.width || width));
  const cx = (box?.x || 0) + (box?.width || 0) / 2,
    cy = (box?.y || 0) + (box?.height || 0) / 2;
  box?.free();
  measure.free();
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    scale +
    ") translate(" +
    -cx +
    " " +
    -cy +
    ')">' +
    el +
    "</g>"
  );
}
const star = (x: number, y: number, k: number) =>
  '<use xlink:href="#spark" transform="translate(' +
  x +
  " " +
  y +
  ") scale(" +
  k +
  ')"/>';
const edge = "M510 -20 Q685 294 509 650";
function card(name: string) {
  const title = C.ui.room + " " + name;
  const split = title.length > 17 && title.indexOf(" ", 6) > 0;
  const at = title
    .split("")
    .reduce(
      (a, l, i) =>
        l === " " &&
        i > 5 &&
        Math.abs(i - title.length / 2) < Math.abs(a - title.length / 2)
          ? i
          : a,
      0,
    );
  const gold = "#ffcf70",
    cream = "#fff6db";
  return (
    start +
    `<defs>
 <radialGradient id="green" cx=".73" cy=".48" r=".72"><stop stop-color="#10685a"/><stop offset="1" stop-color="#042e30"/></radialGradient>
 <path id="spark" fill="#ffdb8e" d="M0 -17 Q2 -2 14 0 Q2 2 0 17 Q-2 2 -14 0 Q-2 -2 0 -17"/>
 <pattern id="tile" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M32 1L63 32L32 63L1 32Z M10 10H54V54H10Z" fill="none" stroke="#ffe184" stroke-width="1.6"/></pattern>
 <pattern id="weave" width="60" height="28" patternUnits="userSpaceOnUse"><path d="M0 12L15 0L30 12L45 0L60 12L45 24L30 12L15 24Z" fill="#bc5334"/><path d="M5 12L15 4L25 12L15 20Z M35 12L45 4L55 12L45 20Z" fill="#ffce7a"/><path d="M9 12L15 7L21 12L15 17Z M39 12L45 7L51 12L45 17Z" fill="#143935"/></pattern>
 <g id="fanous"><path d="M0 -200V-57M0 51V77" stroke="#efbb58" stroke-width="3"/>
 <path d="M0 -62L-25 -32L-20 31L0 57L20 31L25 -32Z" fill="#eda94b" stroke="#ffdc8f" stroke-width="3"/>
 <path d="M0 -40L-13 -25L-11 23L0 38L11 23L13 -25Z" fill="#fff9ce"/>
 <path d="M-27 -32H27M-23 30H23" stroke="#ffe5a3" stroke-width="6"/><circle cy="77" r="5" fill="#efbb58"/></g>
 </defs>
 <rect width="1200" height="630" fill="url(#green)"/>
 <path d="M0 0H1200V184L995 0M1200 630V421L950 630H0" fill="url(#tile)" opacity=".15"/>
 <clipPath id="arch"><path d="${edge}H-20V-20Z"/></clipPath>
 <image xlink:href="${scene}" x="-37" y="0" width="668" height="634" clip-path="url(#arch)"/>
 <path d="${edge}" fill="none" stroke="#ffda8f" stroke-width="7"/>
 <path d="${edge}" transform="translate(12 0)" fill="none" stroke="#e8af5c" stroke-width="2.5" stroke-dasharray="3 9"/>
 <use xlink:href="#fanous" transform="translate(690 84) scale(.82)"/><use xlink:href="#fanous" transform="translate(1112 95)"/>
 ${star(751, 154, 0.86)}${star(1045, 119, 0.68)}${star(1016, 154, 0.32)}${star(787, 90, 0.36)}${star(665, 499, 1.25)}${star(1130, 463, 0.8)}${star(1095, 519, 0.43)}
 <circle cx="900" cy="111" r="76" fill="none" stroke="#ebbf70" stroke-width="2"/>
 <circle cx="900" cy="111" r="69" fill="${cream}"/>
 <image xlink:href="${mark}" x="843" y="54" width="114" height="114"/>
 ${split ? caption(title.slice(0, at), 245, 66, 492, cream) + caption(title.slice(at + 1), 328, 66, 490, cream) : caption(title, 281, 119, 507, cream)}
 ${caption(C.copy.invite.split(C.ui.questionMark)[0] + C.ui.questionMark, 414, 47, 484, gold)}
 <rect x="737" y="477" width="326" height="82" rx="41" fill="${cream}"/>
 ${caption(C.copy.give, 519, 47, 202, "#0c5147", 864)}
 <g transform="translate(1017 516)" fill="none" stroke="#a44a2a" stroke-width="4" stroke-linejoin="round"><path d="M-19 -3V19H19V-3M-22 -11H22V-2H-22ZM0 -11V18M0 -11Q-8 -29 -14 -21Q-20 -11 0 -11Q8 -29 14 -21Q20 -11 0 -11"/></g>
 <path d="M0 590H1200" stroke="#f7bd69" stroke-width="4"/>
 <rect y="592" width="1200" height="38" fill="#13302b"/><rect y="595" height="31" width="1200" fill="url(#weave)"/>
 </svg>`
  );
}
export async function og(name: string, jpeg = false) {
  await (init ??= initWasm(wasm));
  const r = new Resvg(card(name), options);
  const img = r.render();
  try {
    const bytes = jpeg
      ? encode({ width: img.width, height: img.height, data: img.pixels }, 88)
          .data
      : img.asPng();
    return new Response(bytes as BodyInit, {
      headers: {
        "content-type": jpeg ? "image/jpeg" : "image/png",
        "cache-control": "public,max-age=300,s-maxage=600",
        "x-content-type-options": "nosniff",
      },
    });
  } finally {
    img.free();
    r.free();
  }
}
