// Small helpers for showing dates nicely.
import { TIME_ZONE } from "./constants";

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-PH", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// "5 minutes ago", "yesterday", "3 days ago"
const UNITS = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function formatRelative(iso, now = Date.now()) {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

// How long something has been waiting: "3 days", "5 hours", "less than an hour".
export function formatAge(iso, now = Date.now()) {
  const hours = Math.floor((now - new Date(iso).getTime()) / (60 * 60 * 1000));
  if (hours < 1) return "less than an hour";
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"}`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-PH", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
