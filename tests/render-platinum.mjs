import { build } from "esbuild";
import { chromium } from "playwright";
import fs from "node:fs";
const code = await build({
  stdin: {
    contents: `
import {mount} from "./src/scene";
import * as T from "three";
import {view} from "./src/orbit";
import {defaults,platinumAt} from "./config";
const renderer=new T.WebGLRenderer({canvas:document.querySelector("canvas"),preserveDrawingBuffer:true,antialias:true,alpha:true});
const draw=renderer.render.bind(renderer);
renderer.render=(scene,camera)=>{
  // Render the 30-gift scene with an empty tabletop. The 2D viewer adds each real parcel separately.
  for (const o of scene.children) if(o.isGroup && o.children.some(child=>child.userData.id?.startsWith('gift'))) {
    for (const part of o.children) if(part.isInstancedMesh) part.visible=false;
  }
  draw(scene,camera);
  if(window.want) {
    window.output=renderer.domElement.toDataURL("image/webp",0.91);window.want=false;
  }
};
const data={gifts:Array.from({length:platinumAt},(_,i)=>({...defaults,id:"gift"+i,city:0,extra:0,ribbon:0,card:0})),channel:0,clip:0,watching:false,station:null,look:{avatar:4},open:false};
mount(renderer.domElement,data,()=>{throw new Error("no GL")},view(),{current:null},{current:renderer},{current:false},{current:data},{current:null});
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "iife",
});
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.on("pageerror", (e) => console.log(e.message));
  await p.route("**/gold-render", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: "<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>",
    }),
  );
  await p.goto("http://localhost:8000/gold-render");
  await p.addScriptTag({ content: code.outputFiles[0].text });
  for (const [name, width, height] of [
    ["flat-platinum", 780, 1070],
    ["wide-platinum", 1340, 800],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(800);
    await p.evaluate(() => {
      window.want = true;
      window.output = null;
    });
    await p.waitForFunction(() => window.output);
    const encoded = await p.evaluate(() => window.output.split(",")[1]);
    fs.writeFileSync(
      "public/" + name + ".webp",
      Buffer.from(encoded, "base64"),
    );
  }
} finally {
  await browser.close();
}
