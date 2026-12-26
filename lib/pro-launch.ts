/** How many days the launch price lasts, counting the day checkout opens. */
export const LAUNCH_DAYS = 30;

const DAY = 24 * 60 * 60 * 1000;

const dayFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});
const dayName = (day: number) => dayFormat.format(day * DAY);

export type ProLaunch =
  /** Checkout has not opened. */
  | { phase: "soon"; daysLeft: number }
  /** `lastDay` is the last day at the launch price, `nextDay` the first at the regular one. */
  | { phase: "launch"; daysLeft: number; lastDay: string; nextDay: string }
  | { phase: "after"; daysLeft: 0 };

/**
 * The day it is for the launch, counted from 1970. Checkout has one price for everybody, so the day
 * changes at one moment everywhere: 12:00 UTC, when the date before has ended in every time zone.
 * That way nobody loses the launch price on a date the page promised it for.
 */
export const launchToday = (time = Date.now()) => Math.floor((time - DAY / 2) / DAY);

/**
 * Where the launch price stands on `today`, from `launchToday()`. `opened` is the day checkout
 * opened as YYYY-MM-DD, or an empty string before that.
 */
export function proLaunch(opened: string, today: number): ProLaunch {
  if (!opened) return { phase: "soon", daysLeft: LAUNCH_DAYS };
  const end = Date.parse(`${opened}T00:00:00Z`) / DAY + LAUNCH_DAYS;
  const daysLeft = Math.min(LAUNCH_DAYS, end - today);
  if (daysLeft <= 0) return { phase: "after", daysLeft: 0 };
  return { phase: "launch", daysLeft, lastDay: dayName(end - 1), nextDay: dayName(end) };
}
