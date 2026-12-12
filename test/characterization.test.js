import assert from "node:assert/strict";
import test from "node:test";
import { buildMaintenanceReport } from "../src/report.js";

const now = "2026-11-24T12:00:00Z";

function request(overrides) {
  return {
    id: "MR-900",
    title: "Sample",
    createdAt: now,
    status: "open",
    impact: "low",
    ...overrides,
  };
}

function rows(report) {
  const [, ...lines] = report.split("\n--\n");
  return lines.join("").split("\n");
}

test("a low-impact request becomes MEDIUM and overdue at exactly 24 hours", () => {
  const report = buildMaintenanceReport(
    [request({ createdAt: "2026-11-23T12:00:00Z" })],
    now,
  );
  assert.match(report, /Overdue: 1/);
  assert.match(report, /MR-900 \| MEDIUM \| Open \| 24h/);
});

test("a low-impact request stays LOW and not overdue just under 24 hours", () => {
  const report = buildMaintenanceReport(
    [request({ createdAt: "2026-11-23T12:01:00Z" })],
    now,
  );
  assert.match(report, /Overdue: 0/);
  assert.match(report, /MR-900 \| LOW \| Open \| 23h/);
});

test("a low-impact request becomes HIGH at exactly 72 hours", () => {
  const report = buildMaintenanceReport(
    [request({ createdAt: "2026-11-21T12:00:00Z" })],
    now,
  );
  assert.match(report, /MR-900 \| HIGH \| Open \| 72h/);
});

test("a medium-impact request is MEDIUM even when it is new", () => {
  const report = buildMaintenanceReport([request({ impact: "medium" })], now);
  assert.match(report, /MR-900 \| MEDIUM \| Open \| 0h/);
});

test("a future creation date is clamped to 0 hours", () => {
  const report = buildMaintenanceReport(
    [request({ createdAt: "2026-11-25T12:00:00Z" })],
    now,
  );
  assert.match(report, /MR-900 \| LOW \| Open \| 0h/);
  assert.match(report, /Overdue: 0/);
});

test("an unknown status is totalled, labelled Open, and not counted by status", () => {
  const report = buildMaintenanceReport([request({ status: "weird" })], now);
  assert.match(report, /^Total: 1$/m);
  assert.match(report, /^Open: 0$/m);
  assert.match(report, /MR-900 \| LOW \| Open \| 0h/);
});

test("an inherited property name is not mistaken for a status", () => {
  const report = buildMaintenanceReport(
    [request({ status: "constructor" })],
    now,
  );
  assert.match(report, /^Open: 0$/m);
  assert.match(report, /MR-900 \| LOW \| Open \| 0h/);
});

test("equal priority and age are ordered by status rank", () => {
  const report = buildMaintenanceReport(
    [
      request({ id: "MR-A", status: "done" }),
      request({ id: "MR-B", status: "blocked" }),
      request({ id: "MR-C", status: "open" }),
    ],
    now,
  );
  assert.deepEqual(
    rows(report).map((line) => line.split(" | ")[0]),
    ["MR-C", "MR-B", "MR-A"],
  );
});

test("an empty list produces a header-only report", () => {
  const report = buildMaintenanceReport([], now);
  assert.match(report, /^MAINTENANCE REPORT\nTotal: 0\n/);
  assert.ok(report.endsWith("--"));
});

test("a non-array input is rejected", () => {
  assert.throws(() => buildMaintenanceReport({}, now), TypeError);
});
