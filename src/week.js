import { hoursSince } from "./time.js";

const HOURS_UNTIL_OVERDUE = 24;

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  // NaN (unparseable date) compares false, so invalid dates are never overdue.
  return hoursSince(createdAt, nowText) >= HOURS_UNTIL_OVERDUE;
}
