// Files the Worker bundles as module imports (see `rules` in wrangler.jsonc).
declare module "*.css" {
  const text: string;
  export default text;
}
declare module "*.woff2" {
  const data: ArrayBuffer;
  export default data;
}
