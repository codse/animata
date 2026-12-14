/** Dates as the account pages show them. */

export const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })
    : "";

export function relative(iso: string | null, now = new Date()): string {
  if (!iso) return "Never";
  const minutes = Math.round((now.getTime() - Date.parse(iso)) / 60_000);
  if (minutes < 2) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  return formatDate(iso);
}
