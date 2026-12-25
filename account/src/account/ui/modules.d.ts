// Files the Worker bundles as module imports (see `rules` in wrangler.jsonc).
declare module "*.css" {
  const text: string;
  export default text;
}
declare module "*.webp" {
  const data: ArrayBuffer;
  export default data;
}
declare module "*.png" {
  const data: ArrayBuffer;
  export default data;
}
declare module "*.jpg" {
  const data: ArrayBuffer;
  export default data;
}
declare module "*.woff2" {
  const data: ArrayBuffer;
  export default data;
}
