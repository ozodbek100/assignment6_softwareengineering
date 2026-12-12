# PR: refactor/code-improvement → main

## Summary
Behavior-preserving refactor of the maintenance report (RF-01 … RF-04). Lint warnings 9 → 0,
tests 4 → 14 (all passing), CLI output byte-identical.

## Changes
- RF-01: shared `hoursSince()` in `src/time.js`; `week.js` reuses it.
- RF-02: `buildMaintenanceReport` split into `assessRequest`, `summarize`, `sortByUrgency`, `formatReport`.
- RF-03: thresholds, ranks, labels moved to `src/policy.js`.
- RF-04: `d/n/x/st/a/b` renamed; priority branching replaced by `isHighPriority` / `isMediumPriority` / `priorityFor`.
- Added 10 characterization tests that pass on the original code.

## How to verify
```
npm install && npm run lint && npm test && npm start
diff evidence/before/cli-output.txt evidence/after/cli-output.txt   # empty
```

## Evidence
`evidence/before/*`, `evidence/after/*`, and `refactoring-notes.md`.
