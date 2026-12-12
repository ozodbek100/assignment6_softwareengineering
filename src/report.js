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
    ageHours,
    status: request.status,
    title: request.title,
    overdue: isOverdueFor(request.createdAt, nowText, request.status),
  };
}

function summarize(assessedRequests) {
  const statusCounts = Object.fromEntries(Object.keys(STATUS_RANK).map((status) => [status, 0]));
  let overdue = 0;

  for (const item of assessedRequests) {
    if (Object.hasOwn(statusCounts, item.status)) {
      statusCounts[item.status] += 1;
    }
    if (item.overdue) {
      overdue += 1;
    }
  }

  return { total: assessedRequests.length, statusCounts, overdue };
}

function compareByUrgency(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.ageHours !== right.ageHours) {
    return right.ageHours - left.ageHours;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function sortByUrgency(assessedRequests) {
  return [...assessedRequests].sort(compareByUrgency);
}

function formatSummaryLines(summary) {
  const statusLines = Object.entries(summary.statusCounts).map(
    ([status, count]) => `${STATUS_LABEL[status]}: ${count}`,
  );

  return [`Total: ${summary.total}`, ...statusLines, `Overdue: ${summary.overdue}`];
}

function formatRequestLine(item) {
  return [
    item.id,
    item.priority,
    statusLabel(item.status),
    formatAge(item.ageHours),
    item.title,
  ].join(" | ");
}

function formatReport(summary, sortedRequests) {
  return [
    "MAINTENANCE REPORT",
    ...formatSummaryLines(summary),
    "--",
    ...sortedRequests.map(formatRequestLine),
  ]
    .join("\n")
    .trimEnd();
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const assessedRequests = requests.map((request) => assessRequest(request, nowText));
  const summary = summarize(assessedRequests);
  const sortedRequests = sortByUrgency(assessedRequests);

  return formatReport(summary, sortedRequests);
}
