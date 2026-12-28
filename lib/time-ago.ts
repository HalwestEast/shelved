const DAY = 24 * 60 * 60 * 1000;
const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "today", "yesterday", "7 days ago", "2 months ago"… */
export function timeAgo(date: string) {
  // Compare midnights, so late last night counts as yesterday.
  const days = Math.round(
    (new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) /
      DAY,
  );
  if (days > -30) return formatter.format(days, "day");
  if (days > -365) return formatter.format(Math.ceil(days / 30), "month");
  return formatter.format(Math.ceil(days / 365), "year");
}
