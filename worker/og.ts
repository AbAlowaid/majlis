import { Resvg, initWasm } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
import font from "./amiri.ttf";
import latin from "./latin.ttf";
import { config as C } from "../config";
let init: ReturnType<typeof initWasm> | undefined;
export const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export async function og(name: string) {
  await (init ??= initWasm(wasm));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#fff9e9"/><stop offset=".65" stop-color="#ffe7ba"/><stop offset="1" stop-color="#f3cb93"/></linearGradient><g id="l" fill="none" stroke="${C.colors.teal}" stroke-width="5"><path d="M0 0V154L-46 215V348L0 385L46 348V215L0 154M-46 215H46M-46 348H46M0 385V405"/><path fill="#ffdc96" d="M0 226L24 280 0 337 -24 280Z"/></g></defs><rect width="1200" height="630" fill="url(#sky)"/><rect x="26" y="26" width="1148" height="578" rx="28" fill="none" stroke="#bc683f" stroke-width="3"/><use href="#l" x="132"/><use href="#l" x="1068"/><g fill="${C.colors.ink}" text-anchor="middle" font-family="Amiri" font-weight="bold"><text x="600" y="153" font-size="54">${escape(C.title)}</text><text x="600" y="330" font-size="${Math.min(110, 1370 / (name.length + 6))}">${escape(C.ui.room + " " + name)}</text><text x="600" y="462" font-size="46">${escape(C.copy.invite.split(C.ui.questionMark)[0])}؟</text><text x="600" y="563" font-size="38">${escape(C.brand)}</text></g></svg>`;
  const r = new Resvg(svg, {
    font: {
      fontBuffers: [new Uint8Array(font), new Uint8Array(latin)],
      loadSystemFonts: false,
      defaultFontFamily: "Amiri",
    },
  });
  const img = r.render();
  const bytes = img.asPng();
  img.free();
  r.free();
  return new Response(bytes as BodyInit, {
    headers: {
      "content-type": "image/png",
      "cache-control": "public,max-age=300",
    },
  });
}
