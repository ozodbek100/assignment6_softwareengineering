import { HOURS_UNTIL_OVERDUE } from "./policy.js";
import { hoursSince } from "./time.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  // NaN (unparseable date) compares false, so invalid dates are never overdue.
  return hoursSince(createdAt, nowText) >= HOURS_UNTIL_OVERDUE;
}
