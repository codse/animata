import type { MoveId } from "./presets";
import { closing, springValues, springWave, type Timing, toCss } from "./timing";

export type FormatId = "prompt" | "css" | "tailwind" | "motion" | "gsap";

export const FORMATS: { id: FormatId; name: string; paste: string }[] = [
  {
    id: "prompt",
    name: "AI prompt",
    paste: "Paste it into your AI coding tool.",
  },
  { id: "css", name: "CSS", paste: "Paste it into your stylesheet." },
  { id: "tailwind", name: "Tailwind", paste: "Paste it into your className." },
  { id: "motion", name: "Motion", paste: "Paste it into your component." },
  { id: "gsap", name: "GSAP", paste: "Paste it into your script." },
];

interface Recipe {
  how: string;
  css: { closed: string; open: string; properties: string[] };
  tailwind: { closed: string; open: string; transition: string };
  motion: { closed: string; open: string; style?: string };
  gsap: { closed: string; open: string; origin?: string };
}

const RECIPES: Record<MoveId, Recipe> = {
  sheet: {
    how: "slides up from the bottom edge",
    css: { closed: "translate: 0 100%;", open: "translate: 0 0;", properties: ["translate"] },
    tailwind: {
      closed: "translate-y-full",
      open: "data-open:translate-y-0",
      transition: "transition-transform",
    },
    motion: { closed: 'y: "100%"', open: "y: 0" },
    gsap: { closed: "yPercent: 100", open: "yPercent: 0" },
  },
  toast: {
    how: "slides up from below the screen",
    css: { closed: "translate: 0 280%;", open: "translate: 0 0;", properties: ["translate"] },
    tailwind: {
      closed: "translate-y-[280%]",
      open: "data-open:translate-y-0",
      transition: "transition-transform",
    },
    motion: { closed: 'y: "280%"', open: "y: 0" },
    gsap: { closed: "yPercent: 280", open: "yPercent: 0" },
  },
  menu: {
    how: "grows from half size out of the button that opened it, while fading in",
    css: {
      closed: "transform-origin: bottom right; scale: 0.5; opacity: 0; pointer-events: none;",
      open: "scale: 1; opacity: 1; pointer-events: auto;",
      properties: ["scale", "opacity"],
    },
    tailwind: {
      closed: "origin-bottom-right scale-50 opacity-0 pointer-events-none",
      open: "data-open:scale-100 data-open:opacity-100 data-open:pointer-events-auto",
      transition: "transition",
    },
    motion: {
      closed: "scale: 0.5, opacity: 0",
      open: "scale: 1, opacity: 1",
      style: "style={{ originX: 1, originY: 1 }}",
    },
    gsap: {
      closed: "scale: 0.5, autoAlpha: 0",
      open: "scale: 1, autoAlpha: 1",
      origin: 'transformOrigin: "100% 100%"',
    },
  },
  dialog: {
    how: "rises 120px while fading in",
    css: {
      closed: "translate: 0 120px; opacity: 0; pointer-events: none;",
      open: "translate: 0 0; opacity: 1; pointer-events: auto;",
      properties: ["translate", "opacity"],
    },
    tailwind: {
      closed: "translate-y-[120px] opacity-0 pointer-events-none",
      open: "data-open:translate-y-0 data-open:opacity-100 data-open:pointer-events-auto",
      transition: "transition",
    },
    motion: { closed: "y: 120, opacity: 0", open: "y: 0, opacity: 1" },
    gsap: { closed: "y: 120, autoAlpha: 0", open: "y: 0, autoAlpha: 1" },
  },
};

const tailwindEase = (easing: string) =>
  easing === "linear" ? "ease-linear" : `ease-[${easing.replaceAll(", ", ",")}]`;

function motionTransition(timing: Timing) {
  if (timing.type === "spring") {
    const { stiffness, damping } = springValues(timing);
    return `{ type: "spring", stiffness: ${stiffness}, damping: ${damping}, mass: 1 }`;
  }
  const ease = toCss(timing) === "linear" ? '"linear"' : `[${timing.bezier.join(", ")}]`;
  return `{ duration: ${timing.ms / 1000}, ease: ${ease} }`;
}

/** GSAP takes a curve through its CustomEase plugin, and a spring as a function of progress. */
function gsapEase(name: string, timing: Timing) {
  if (timing.type === "curve")
    return toCss(timing) === "linear"
      ? '"none"'
      : `CustomEase.create("${name}", "${timing.bezier.join(", ")}")`;
  const { decay, swing, bounces } = springWave(timing.bounce);
  const [cos, sin] = bounces ? ["cos", "sin"] : ["cosh", "sinh"];
  const wave = `Math.${cos}(${swing} * p) + ${round(decay / swing)} * Math.${sin}(${swing} * p)`;
  return `(p) => (p === 1 ? 1 : 1 - Math.exp(-${decay} * p) * (${wave}))`;
}
const round = (value: number) => Math.round(value * 1000) / 1000;

/** The whole effect, opening and closing, ready to paste. */
export function snippet(format: FormatId, move: MoveId, open: Timing) {
  const close = closing(open);
  const recipe = RECIPES[move];

  if (format === "css") {
    const transition = (timing: Timing) =>
      recipe.css.properties
        .map((property) => `${property} ${timing.ms}ms ${toCss(timing)}`)
        .join(", ");
    return [
      `.${move} { ${recipe.css.closed} transition: ${transition(close)}; }`,
      `.${move}[data-open] { ${recipe.css.open} transition: ${transition(open)}; }`,
      `@media (prefers-reduced-motion: reduce) { .${move} { transition: none !important; } }`,
    ].join("\n");
  }

  if (format === "tailwind") {
    const { closed, open: opened, transition } = recipe.tailwind;
    return [
      `${closed} ${transition} duration-${close.ms} ${tailwindEase(toCss(close))}`,
      `${opened} data-open:duration-${open.ms} data-open:${tailwindEase(toCss(open))}`,
      "motion-reduce:transition-none",
    ].join(" ");
  }

  if (format === "motion") {
    const { closed, open: opened, style } = recipe.motion;
    return [
      '<MotionConfig reducedMotion="user">',
      "  <AnimatePresence>",
      "    {open && (",
      "      <motion.div",
      `        key="${move}"`,
      ...(style ? [`        ${style}`] : []),
      `        initial={{ ${closed} }}`,
      `        animate={{ ${opened}, transition: ${motionTransition(open)} }}`,
      `        exit={{ ${closed}, transition: ${motionTransition(close)} }}`,
      "      />",
      "    )}",
      "  </AnimatePresence>",
      "</MotionConfig>",
    ].join("\n");
  }

  if (format === "gsap") {
    const { closed, open: opened, origin } = recipe.gsap;
    const eases = [gsapEase(`${move}-open`, open), gsapEase(`${move}-close`, close)];
    const start = origin ? `${closed}, ${origin}` : closed;
    return [
      'import gsap from "gsap";',
      ...(eases.some((ease) => ease.startsWith("CustomEase"))
        ? ['import { CustomEase } from "gsap/CustomEase";', "", "gsap.registerPlugin(CustomEase);"]
        : []),
      "",
      `const openEase = ${eases[0]};`,
      `const closeEase = ${eases[1]};`,
      'const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;',
      "",
      `gsap.set(".${move}", { ${start} });`,
      `const open = () => gsap.to(".${move}", { ${opened}, duration: still ? 0 : ${open.ms / 1000}, ease: openEase, overwrite: true });`,
      `const close = () => gsap.to(".${move}", { ${closed}, duration: still ? 0 : ${close.ms / 1000}, ease: closeEase, overwrite: true });`,
    ].join("\n");
  }

  const spring = open.type === "spring" ? springValues(open) : undefined;
  const note = spring
    ? ` (a spring with stiffness ${spring.stiffness}, damping ${spring.damping}, mass 1)`
    : "";
  return [
    `Animate my ${move}. It ${recipe.how}.`,
    `Opening: ${open.ms}ms, ${toCss(open)}${note}`,
    `Closing: ${close.ms}ms, ${toCss(close)}, back the way it came.`,
    "Let it be interrupted halfway, and skip the movement when the person prefers reduced motion.",
  ].join("\n");
}
