declare module "*.ttf" {
  const font: ArrayBuffer;
  export default font;
}
declare module "*.wasm" {
  const wasm: WebAssembly.Module;
  export default wasm;
}
