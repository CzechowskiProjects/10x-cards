/**
 * Utility functions for plans-related operations
 */

/**
 * Formats a date string to a human-readable Polish format.
 *
 * Formats dates as:
 * - "dzisiaj" for today
 * - "wczoraj" for yesterday
 * - "X dni temu" for dates within last week
 * - Full date format for older dates
 *
 * @param dateString - ISO date string from database
 * @returns Formatted date string in Polish
 *
 * @example
 * ```ts
 * formatPlanDate("2026-01-23T10:00:00Z"); // "dzisiaj"
 * formatPlanDate("2026-01-22T10:00:00Z"); // "wczoraj"
 * formatPlanDate("2026-01-15T10:00:00Z"); // "8 dni temu"
 * formatPlanDate("2025-12-01T10:00:00Z"); // "1 grudnia 2025"
 * ```
 */
export function formatPlanDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const planDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffTime = today.getTime() - planDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // Today
  if (diffDays === 0) {
    return "dzisiaj";
  }

  // Yesterday
  if (diffDays === 1) {
    return "wczoraj";
  }

  // Within last week
  if (diffDays > 1 && diffDays <= 7) {
    return `${diffDays} dni temu`;
  }

  // Older dates - format as "DD MMMM YYYY"
  const months = [
    "stycznia",
    "lutego",
    "marca",
    "kwietnia",
    "maja",
    "czerwca",
    "lipca",
    "sierpnia",
    "września",
    "października",
    "listopada",
    "grudnia",
  ];

  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();

  return `${day} ${month} ${year}`;
}
