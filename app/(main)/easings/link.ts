import {
  activeFeel,
  FEEL_IDS,
  type FeelId,
  findPreset,
  MOVE_IDS,
  MOVES,
  type MoveId,
  type Selection,
} from "./presets";
import {
  type Bezier,
  DAMPING,
  MAX_MS,
  MAX_SPRING,
  MIN_MS,
  STIFFNESS,
  springFrom,
  type Timing,
} from "./timing";

/**
 * What is on screen, kept in the address so a reload or a shared link opens the same thing:
 *   ?component=menu
 *   ?easing=bouncy                a named one
 *   ?easing=0.32,0.72,0,1&ms=500  someone's own curve
 *   ?easing=spring,0.4&ms=650     someone's own spring, by bounce
 *   ?easing=spring,196,16.8       the same, by stiffness and damping
 */
const between = (value: number, min: number, max: number) => value >= min && value <= max;

function parseCustom(value: string, ms: number): Timing | null {
  const spring = value.startsWith("spring,");
  const parts = value.replace("spring,", "").split(",");
  if (parts.some((part) => part.trim() === "")) return null;
  const numbers = parts.map(Number);
  if (!numbers.every(Number.isFinite)) return null;
  if (spring && numbers.length === 2) {
    const [stiffness, damping] = numbers;
    return between(stiffness, STIFFNESS.min, STIFFNESS.max) &&
      between(damping, DAMPING.min, DAMPING.max)
      ? springFrom(stiffness, damping)
      : null;
  }
  if (!between(ms, MIN_MS, MAX_MS)) return null;
  if (spring)
    return numbers.length === 1 && between(numbers[0], 0, MAX_SPRING)
      ? { type: "spring", bounce: numbers[0], ms }
      : null;
  const [x1, y1, x2, y2] = numbers;
  const valid =
    numbers.length === 4 &&
    between(x1, 0, 1) &&
    between(x2, 0, 1) &&
    between(y1, -1, 2) &&
    between(y2, -1, 2);
  return valid ? { type: "curve", bezier: numbers as unknown as Bezier, ms } : null;
}

function formatCustom(timing: Timing) {
  if (timing.type === "curve") return { easing: timing.bezier.join(","), ms: timing.ms };
  if (timing.stiffness && timing.damping)
    return { easing: `spring,${timing.stiffness},${timing.damping}` };
  return { easing: `spring,${Math.round(timing.bounce * 1000) / 1000}`, ms: timing.ms };
}

export function readLink(search: string): Selection | null {
  const params = new URLSearchParams(search);
  const component = params.get("component") as MoveId | null;
  const easing = params.get("easing");
  const move = component && MOVE_IDS.includes(component) ? component : "sheet";
  if (!easing) return component ? { move, choice: { type: "pick" }, custom: null } : null;
  if (FEEL_IDS.includes(easing as FeelId)) {
    const id = easing as FeelId;
    return {
      move,
      choice: id === MOVES[move].pick ? { type: "pick" } : { type: "feel", id },
      custom: null,
    };
  }
  const name = easing.charAt(0).toUpperCase() + easing.slice(1);
  if (findPreset(name)) return { move, choice: { type: "preset", name }, custom: null };
  const custom = parseCustom(easing, Number(params.get("ms")));
  return { move, choice: { type: custom ? "custom" : "pick" }, custom };
}

export function writeLink(url: URL, selection: Selection) {
  const { move, choice, custom } = selection;
  for (const key of ["component", "easing", "ms"]) url.searchParams.delete(key);
  const entries: [string, string][] = [];
  if (move !== "sheet") entries.push(["component", move]);
  if (choice.type === "feel") entries.push(["easing", activeFeel(selection) ?? choice.id]);
  if (choice.type === "preset") entries.push(["easing", choice.name.toLowerCase()]);
  if (choice.type === "custom" && custom) {
    const { easing, ms } = formatCustom(custom);
    entries.push(["easing", easing]);
    if (ms) entries.push(["ms", String(ms)]);
  }
  const rest = url.searchParams.toString();
  // Commas are safe in a query, and the link stays readable with them.
  const own = entries.map(([key, value]) => `${key}=${value}`).join("&");
  url.search = [rest, own].filter(Boolean).join("&");
  return url;
}
