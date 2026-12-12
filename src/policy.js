// Single home for the report's business rules: change a threshold, rank or
// label here and nothing else in the codebase needs to know.

export const HOURS_UNTIL_OVERDUE = 24;
export const HIGH_PRIORITY_AGE_HOURS = 72;
export const MEDIUM_PRIORITY_AGE_HOURS = 24;

export const PRIORITY_RANK = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

// Insertion order is the order status totals appear in the report.
export const STATUS_RANK = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

export const STATUS_LABEL = {
  open: "Open",
  "in-progress": "In progress",
  blocked: "Blocked",
  review: "Review",
  done: "Done",
};

export const DEFAULT_STATUS_LABEL = "Open";

export function isHighPriority(request, ageHours) {
  return request.impact === "high" || ageHours >= HIGH_PRIORITY_AGE_HOURS;
}

export function isMediumPriority(request, ageHours) {
  return request.impact === "medium" || ageHours >= MEDIUM_PRIORITY_AGE_HOURS;
}

export function priorityFor(request, ageHours) {
  if (isHighPriority(request, ageHours)) {
    return "HIGH";
  }
  if (isMediumPriority(request, ageHours)) {
    return "MEDIUM";
  }
  return "LOW";
}
