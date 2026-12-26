/** How many days the launch price lasts, counting the day checkout opens. */
export const LAUNCH_DAYS = 30;

const DAY = 24 * 60 * 60 * 1000;

const dayName = (day: number) =>
  new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(
    day * DAY,
  );

export type ProLaunch =
  /** Checkout has not opened. */
  | { phase: "soon"; daysLeft: number }
  /** `lastDay` is the last day at the launch price, `nextDay` the first at the regular one. */
  | { phase: "launch"; daysLeft: number; lastDay: string; nextDay: string }
  | { phase: "after"; daysLeft: 0 };

/**
 * Where the launch price stands. `opened` is the day checkout opened as YYYY-MM-DD, or an empty
 * string before that. Days follow the visitor's own calendar. Without `now` (while prerendering,
 * when today is not known) the launch counts as just opened.
 */
export function proLaunch(opened: string, now?: Date): ProLaunch {
  if (!opened) return { phase: "soon", daysLeft: LAUNCH_DAYS };
  const end = Date.parse(`${opened}T00:00:00Z`) / DAY + LAUNCH_DAYS;
  const today = now
    ? Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY
    : end - LAUNCH_DAYS;
  const daysLeft = Math.min(LAUNCH_DAYS, end - today);
  if (daysLeft <= 0) return { phase: "after", daysLeft: 0 };
  return { phase: "launch", daysLeft, lastDay: dayName(end - 1), nextDay: dayName(end) };
}
