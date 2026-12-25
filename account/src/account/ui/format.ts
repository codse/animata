/** Dates as the account pages show them. */

export const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })
    : "";

export function lastUsed(iso: string | null, now = new Date()): string {
  if (!iso) return "Never used";
  const minutes = Math.round((now.getTime() - Date.parse(iso)) / 60_000);
  const hours = Math.round(minutes / 60);
  if (minutes < 2) return "Used just now";
  if (minutes < 60) return `Last used ${minutes} minutes ago`;
  if (minutes < 60 * 24) return `Last used ${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  return `Last used ${formatDate(iso)}`;
}
