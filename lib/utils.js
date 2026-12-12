import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/** Scores always show one decimal ("7" -> "7.0"); missing scores show "N/A". */
export function formatScore(score) {
  const n = Number(score);
  return score === null || score === undefined || score === '' || !Number.isFinite(n) || n <= 0 ? 'N/A' : n.toFixed(1);
}
