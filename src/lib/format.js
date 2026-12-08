import { format } from "date-fns";

export function formatDate(value, pattern = "d MMM yyyy") {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, pattern);
}

export function formatDateTime(value) {
  return formatDate(value, "d MMM yyyy · h:mm a");
}