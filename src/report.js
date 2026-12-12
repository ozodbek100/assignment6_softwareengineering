import { formatAge } from "./format.js";
import { hoursSince } from "./time.js";
import {
  DEFAULT_STATUS_LABEL,
  HIGH_PRIORITY_AGE_HOURS,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITY_RANK,
  STATUS_LABEL,
  STATUS_RANK,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(st) {
  return Object.hasOwn(STATUS_LABEL, st) ? STATUS_LABEL[st] : DEFAULT_STATUS_LABEL;
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const d = [];
  let n = 0;
  let open = 0;
  let inProgress = 0;
  let blocked = 0;
  let review = 0;
  let done = 0;
  let overdue = 0;

  for (const item of requests) {
    const age = hoursSince(item.createdAt, nowText);
    if (Number.isNaN(age)) {
      throw new Error(`Invalid date in request ${item.id}`);
    }

    n += 1;
    if (item.status === "open") {
      open += 1;
    } else if (item.status === "in-progress") {
      inProgress += 1;
    } else if (item.status === "blocked") {
      blocked += 1;
    } else if (item.status === "review") {
      review += 1;
    } else if (item.status === "done") {
      done += 1;
    }

    if (isOverdueFor(item.createdAt, nowText, item.status)) {
      overdue += 1;
    }

    let x;
    if (item.impact === "high") {
      x = "HIGH";
    } else if (age >= HIGH_PRIORITY_AGE_HOURS) {
      x = "HIGH";
    } else if (item.impact === "medium" || age >= MEDIUM_PRIORITY_AGE_HOURS) {
      x = "MEDIUM";
    } else {
      x = "LOW";
    }

    d.push({
      id: item.id,
      priority: x,
      priorityRank: PRIORITY_RANK[x],
      age,
      status: item.status,
      title: item.title,
    });
  }

  d.sort((left, right) => {
    if (left.priorityRank !== right.priorityRank) {
      return right.priorityRank - left.priorityRank;
    }
    if (left.age !== right.age) {
      return right.age - left.age;
    }
    return STATUS_RANK[left.status] - STATUS_RANK[right.status];
  });

  let reportText = "MAINTENANCE REPORT\n";
  reportText += `Total: ${n}\n`;
  reportText += `Open: ${open}\n`;
  reportText += `In progress: ${inProgress}\n`;
  reportText += `Blocked: ${blocked}\n`;
  reportText += `Review: ${review}\n`;
  reportText += `Done: ${done}\n`;
  reportText += `Overdue: ${overdue}\n`;
  reportText += "--\n";

  for (const item of d) {
    reportText += [
      item.id,
      item.priority,
      statusLabel(item.status),
      formatAge(item.age),
      item.title,
    ].join(" | ");
    reportText += "\n";
  }

  return reportText.trimEnd();
}
