import { bounceFor, curve, type Shape, type Timing } from "./timing";

export type MoveId = "sheet" | "toast" | "menu" | "dialog";
export type FeelId = "soft" | "quick" | "bouncy" | "none";

export interface Move {
  name: string;
  /** The recommended feel, and how long it takes here. */
  pick: FeelId;
  ms: number;
  why: string;
  /** Where the piece's top edge starts and ends, in the 340 by 700 screen. */
  from: number;
  to: number;
}

export const MOVES: Record<MoveId, Move> = {
  sheet: {
    name: "Sheet",
    pick: "soft",
    ms: 500,
    why: "It travels a long way, so it needs time to slow down.",
    from: 700,
    to: 392,
  },
  toast: {
    name: "Toast",
    pick: "soft",
    ms: 400,
    why: "It should catch your eye without startling you.",
    from: 700,
    to: 532,
  },
  menu: {
    name: "Menu",
    pick: "quick",
    ms: 200,
    why: "You asked for it, so it should feel instant.",
    from: 481,
    to: 356,
  },
  dialog: {
    name: "Dialog",
    pick: "quick",
    ms: 260,
    why: "It interrupts you, so it arrives fast and stops gently.",
    from: 356,
    to: 236,
  },
};

export const MOVE_IDS = Object.keys(MOVES) as MoveId[];

export const FEELS: Record<FeelId, { name: string; shape: Shape; why: string }> = {
  soft: {
    name: "Soft",
    shape: curve(0.32, 0.72, 0, 1),
    why: "Feels calm. Good for big things that travel far.",
  },
  quick: {
    name: "Quick",
    shape: curve(0.16, 1, 0.3, 1),
    why: "Feels instant. Good for small things you asked for.",
  },
  bouncy: {
    name: "Bouncy",
    shape: { type: "spring", bounce: 0.4 },
    why: "Feels playful. Good for small, happy moments.",
  },
  none: {
    name: "None",
    shape: curve(0, 0, 1, 1),
    why: "Feels robotic. This is what you get without easing.",
  },
};

export const FEEL_IDS = Object.keys(FEELS) as FeelId[];

export interface Preset {
  name: string;
  /** The name developers know it by. */
  tech: string;
  shape: Shape;
}

const spring = (percent: number): Shape => ({ type: "spring", bounce: bounceFor(percent) });

export const LIBRARY: { name: string; why: string; presets: Preset[] }[] = [
  {
    name: "Lands softly",
    why: "Good for things that appear.",
    presets: [
      { name: "Gentle", tech: "ease-out sine", shape: curve(0.61, 1, 0.88, 1) },
      { name: "Smooth", tech: "ease-out cubic", shape: curve(0.33, 1, 0.68, 1) },
      { name: "Crisp", tech: "ease-out quart", shape: curve(0.25, 1, 0.5, 1) },
      { name: "Sharp", tech: "ease-out quint", shape: curve(0.22, 1, 0.36, 1) },
      { name: "Glide", tech: "ease-out circ", shape: curve(0, 0.55, 0.45, 1) },
    ],
  },
  {
    name: "Bounces",
    why: "Good for small moments you want people to notice.",
    presets: [
      { name: "Settle", tech: "spring, 0%", shape: spring(0) },
      { name: "Nudge", tech: "spring, 3%", shape: spring(3) },
      { name: "Lively", tech: "spring, 6%", shape: spring(6) },
      { name: "Springy", tech: "spring, 14%", shape: spring(14) },
      { name: "Wobbly", tech: "spring, 24%", shape: spring(24) },
      { name: "Overshoot", tech: "ease-out back", shape: curve(0.34, 1.56, 0.64, 1) },
    ],
  },
  {
    name: "Starts and ends slowly",
    why: "Good for things that move from one place to another.",
    presets: [
      { name: "Natural", tech: "standard", shape: curve(0.4, 0, 0.2, 1) },
      { name: "Calm", tech: "ease-in-out sine", shape: curve(0.37, 0, 0.63, 1) },
      { name: "Even", tech: "ease-in-out cubic", shape: curve(0.65, 0, 0.35, 1) },
      { name: "Strong", tech: "ease-in-out quart", shape: curve(0.76, 0, 0.24, 1) },
      { name: "Dramatic", tech: "ease-in-out expo", shape: curve(0.87, 0, 0.13, 1) },
    ],
  },
];

export function findPreset(name: string) {
  for (const group of LIBRARY) {
    const preset = group.presets.find((item) => item.name === name);
    if (preset) return { preset, why: group.why };
  }
}

/** What someone picked. Until then every component follows its own recommendation. */
export type Choice =
  | { type: "pick" }
  | { type: "feel"; id: FeelId }
  | { type: "preset"; name: string }
  | { type: "custom" };

export interface Selection {
  move: MoveId;
  choice: Choice;
  /** The person's own version. It stays with them from one component to the next. */
  custom: Timing | null;
}

/** The feel that is on, when it is one of the four. */
export function activeFeel({ move, choice }: Selection): FeelId | undefined {
  if (choice.type === "pick") return MOVES[move].pick;
  if (choice.type === "feel") return choice.id;
}

export function timingOf(selection: Selection): Timing {
  const { move, choice, custom } = selection;
  if (choice.type === "custom" && custom) return custom;
  const preset = choice.type === "preset" ? findPreset(choice.name)?.preset : undefined;
  const shape = preset?.shape ?? FEELS[activeFeel(selection) ?? MOVES[move].pick].shape;
  // A spring spends its last part settling, so it gets longer to look as fast.
  const stretch = shape.type === "spring" ? 1.3 : 1;
  return { ...shape, ms: Math.round((MOVES[move].ms * stretch) / 10) * 10 };
}

export function reasonFor(selection: Selection) {
  const { move, choice } = selection;
  if (choice.type === "custom") return "Your own version. It stays with you as you switch.";
  if (choice.type === "preset") return findPreset(choice.name)?.why ?? "";
  const feel = activeFeel(selection) ?? MOVES[move].pick;
  return feel === MOVES[move].pick ? `Our pick for a ${move}. ${MOVES[move].why}` : FEELS[feel].why;
}
