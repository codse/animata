/**
 * Category index MDX pages redirect to the gallery, so this build never renders their list.
 * The stand-in keeps the full docs content out of the browser bundle.
 */
export function CategoryIndex(_props: { category: string }) {
  return null;
}
