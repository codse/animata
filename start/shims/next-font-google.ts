import "./next-font-google.css";

/**
 * next/font/google stand-in. Fonts are self-hosted from @fontsource (next-font-google.css), and
 * each call gives back that file's classes: `className` sets the family, `variable` sets the
 * named CSS variable to it. The site's own variables (--font-urbanist, --font-ibm-plex) are set
 * in start/fonts.css. A font or variable added to a demo needs its class in the CSS file.
 */
type FontOptions = { variable?: string };

const font =
  (family: string, stack: string) =>
  ({ variable }: FontOptions = {}) => {
    const slug = family.toLowerCase().replace(/\s+/g, "-");
    return {
      className: `nf-${slug}`,
      variable: variable ? `nf-${slug}${variable}` : "",
      style: { fontFamily: stack },
    };
  };

export const IBM_Plex_Sans = font("IBM Plex Sans", "'IBM Plex Sans', sans-serif");
export const Urbanist = font("Urbanist", "'Urbanist', sans-serif");
export const Inter = font("Inter", "'Inter Variable', sans-serif");
export const Syne = font("Syne", "'Syne', sans-serif");
export const Space_Grotesk = font("Space Grotesk", "'Space Grotesk Variable', sans-serif");
export const Bricolage_Grotesque = font(
  "Bricolage Grotesque",
  "'Bricolage Grotesque Variable', sans-serif",
);
export const Geist_Mono = font("Geist Mono", "'Geist Mono Variable', monospace");
