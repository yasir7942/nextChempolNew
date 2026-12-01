// "March 5, 2024": same text as moment(value).format("MMMM D, YYYY"), without shipping moment.js
// (about 60 KB) to the browser. Empty for a missing or invalid date.
export function formatLongDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
