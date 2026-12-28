import { chromium } from "playwright";
import { build } from "esbuild";
import assert from "node:assert/strict";
const bundle = await build({
  write: false,
  bundle: true,
  stdin: {
    resolveDir: ".",
    contents: `
import * as T from "three";
import {workshop,group} from "./src/craft";
import {relatives} from "./src/family";
import {village} from "./src/Village";
const root=new T.Group(),hit=[],b=workshop(hit);
const family=relatives(root,b,false,false,false,{region:4});
const outside=village(root,b,4,3,new T.BoxGeometry(),new T.MeshLambertMaterial(),group(root));
b.finish();
const animals=id=>hit.filter(m=>m.userData.id===id).map(m=>m.parent);
const [cat]=animals("cat"),camels=animals("camel");
const positions=new Set();
let margin=Infinity;
for(let i=0;i<=1200;i++){
 const t=i/30;
 family.animate(t,false,false);outside.frame(t,false);
 const {x,z}=cat.position;positions.add(Math.round(x));
 for(const [a,c,r] of [[-3.7,5.75,1.5],[-5.7,3.1,1.6],[5.45,2.95,1.55]])margin=Math.min(margin,Math.hypot(x-a,z-c)-r);
 for(const body of camels){
 // Side walls of the two tents start just past x = ±8. Allow for a fully extended neck.
 margin=Math.min(margin,8-Math.abs(body.position.x)-3*body.scale.x);
 }
}
window.results=[positions.size,camels.length,margin];
`,
  },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  const [span, count, margin] = await p.evaluate(() => window.results);
  assert.equal(count, 3);
  assert(span >= 12);
  assert(margin > 0);
  console.log("Cat and camels clear obstacles through full cycles");
} finally {
  await browser.close();
}
