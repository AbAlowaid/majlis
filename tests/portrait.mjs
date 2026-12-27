import assert from "node:assert/strict";
import { Group, PerspectiveCamera } from "three";
import { Portrait } from "../src/portrait.ts";

globalThis.matchMedia = () => ({ matches: true });
globalThis.innerHeight = 844;
const canvas = { clientWidth: 390, clientHeight: 844 };
const person = new Group();
new Group().add(person);
person.position.x = 2;
const portrait = new Portrait();
const room = { yaw: 0, pitch: 0, scale: 1 };
let time = 100;
function tick(focus = true, reduced = false) {
  const cam = new PerspectiveCamera(42, 390 / 844);
  cam.position.set(0, 4, 10);
  portrait.frame(
    cam,
    canvas,
    room,
    (time += 20),
    focus,
    focus ? 0 : undefined,
    focus ? person : undefined,
    reduced,
  );
  return cam.position;
}
tick(false);
for (let i = 0; i < 15; i++) tick();
assert.ok(portrait.progress > 0.4 && portrait.progress < 0.5);
for (let i = 0; i < 20; i++) tick();
const front = tick();
assert.equal(front.x, 2);
portrait.view.yaw = Math.PI / 2;
assert.ok(tick().x > 7);
portrait.view.yaw = Math.PI;
assert.ok(tick().z < 0);
portrait.view.yaw = 2 * Math.PI;
assert.ok(tick().distanceTo(front) < 1e-6);
tick(false);
assert.ok(portrait.progress < 1 && portrait.progress > 0.9);
assert.deepEqual(tick(false, true).toArray(), [0, 4, 10]);
assert.ok(tick(true, true).distanceTo(front) < 1e-6);
console.log("Portrait easing, full orbit and reduced motion passed");
