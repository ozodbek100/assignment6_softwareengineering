import { formatAge } from "./format.js";
import {
  DEFAULT_STATUS_LABEL,
  PRIORITY_RANK,
  STATUS_LABEL,
  STATUS_RANK,
  priorityFor,
} from "./policy.js";
import { hoursSince } from "./time.js";
import { isOverdueFor } from "./week.js";

function statusLabel(status) {
  return Object.hasOwn(STATUS_LABEL, status) ? STATUS_LABEL[status] : DEFAULT_STATUS_LABEL;
}

function assessRequest(request, nowText) {
  const ageHours = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }

  const priority = priorityFor(request, ageHours);

  return {
    id: request.id,
    priority,
    priorityRank: PRIORITY_RANK[priority],
    age: ageHours,
    status: request.status,
    title: request.title,
    overdue: isOverdueFor(request.createdAt, nowText, request.status),
  };
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const assessedRequests = requests.map((request) => assessRequest(request, nowText));

  let total = 0;
  let open = 0;
  let inProgress = 0;
  let blocked = 0;
  let review = 0;
  let done = 0;
  let overdue = 0;

  for (const item of assessedRequests) {
    total += 1;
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

    if (item.overdue) {
      overdue += 1;
    }
  }

  assessedRequests.sort((left, right) => {
    if (left.priorityRank !== right.priorityRank) {
      return right.priorityRank - left.priorityRank;
    }
    if (left.age !== right.age) {
      return right.age - left.age;
    }
    return STATUS_RANK[left.status] - STATUS_RANK[right.status];
  });

  let reportText = "MAINTENANCE REPORT\n";
  reportText += `Total: ${total}\n`;
  reportText += `Open: ${open}\n`;
  reportText += `In progress: ${inProgress}\n`;
  reportText += `Blocked: ${blocked}\n`;
  reportText += `Review: ${review}\n`;
  reportText += `Done: ${done}\n`;
  reportText += `Overdue: ${overdue}\n`;
  reportText += "--\n";

  for (const item of assessedRequests) {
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
