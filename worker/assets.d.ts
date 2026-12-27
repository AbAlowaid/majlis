declare module "*.ttf" {
  const font: ArrayBuffer;
  export default font;
}
declare module "*.wasm" {
  const wasm: WebAssembly.Module;
  export default wasm;
}

declare module "*.jpg" {
  const jpg: ArrayBuffer;
  export default jpg;
}
declare module "*.png" {
  const png: ArrayBuffer;
  export default png;
}
