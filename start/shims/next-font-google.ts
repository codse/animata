/**
 * next/font/google stand-in. Each font gives back an empty class and a family name; the CSS
 * variables the site reads (--font-urbanist, --font-ibm-plex) are set in start/fonts.css.
 */
type FontOptions = { variable?: string };

const font =
  (family: string) =>
  (_options: FontOptions = {}) => ({
    className: "",
    variable: "",
    style: { fontFamily: `'${family}'` },
  });

export const IBM_Plex_Sans = font("IBM Plex Sans");
export const Urbanist = font("Urbanist");
export const Inter = font("Inter");
export const Syne = font("Syne");
export const Space_Grotesk = font("Space Grotesk");
export const Bricolage_Grotesque = font("Bricolage Grotesque");
export const Geist_Mono = font("Geist Mono");
