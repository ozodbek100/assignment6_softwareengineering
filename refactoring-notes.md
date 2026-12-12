# Refactoring notes – CS360 Assignment 6

Project: maintenance-request report (`npm start`).
Branch: `refactor/code-improvement` (one structural change per commit; `npm test` run after each).
Line numbers below refer to the **starter** code (commit `04bfd83`).

## 1. Baseline (before any change)

| Check | Result | File |
|---|---|---|
| `npm run lint` | 9 warnings, 0 errors | `evidence/before/lint.txt` |
| `npm test` | 4/4 starter tests pass (14/14 after adding characterization tests) | `evidence/before/test.txt` |
| `npm start` | sample report | `evidence/before/cli-output.txt` |

ESLint warnings used as the first evidence:

| Location | Rule | Message |
|---|---|---|
| `src/report.js` 28:8 | `max-lines-per-function` | `buildMaintenanceReport` has 81 lines (max 40) |
| `src/report.js` 28:8 | `max-statements` | 44 statements (max 18) |
| `src/report.js` 28:8 | `complexity` | complexity 17 (max 6) |
| `src/report.js` 68:23 | `no-magic-numbers` | `72` |
| `src/report.js` 70:51 | `no-magic-numbers` | `24` |
| `src/report.js` 79:36 | `no-magic-numbers` | `3` |
| `src/format.js` 9:68 | `no-magic-numbers` | `3600000` |
| `src/week.js` 13:40 | `no-magic-numbers` | `3600000` |
| `src/week.js` 13:51 | `no-magic-numbers` | `24` |

Before refactoring I also added `test/characterization.test.js` (10 tests). They pin behavior the
starter tests do not cover (exactly-24h and exactly-72h boundaries, future dates clamped to 0h,
unknown status, inherited property names such as `constructor`, tie-break ordering, empty input,
non-array input). They **pass on the original code**, so they prove behavior is preserved rather
than just matching a hand-written expectation.

## 2. Diagnosis: the four required smells

| # | Smell | Exact starter lines | Evidence |
|---|---|---|---|
| S1 | **Duplicated logic** – date parsing, `NaN` validation and ms→hours conversion written twice | `src/format.js` 2–3, 5–7, 9 and `src/week.js` 6–7, 9–11, 13 | Same `new Date(...)` ×2, same `Number.isNaN(...getTime())` guard, same `/ 3600000`; ESLint flags the magic number in both files |
| S2 | **Long function** doing four jobs (validation + counting, priority, sorting, formatting) | `src/report.js` 28–118 | ESLint: 81 lines, 44 statements, complexity 17 |
| S3 | **Hard-coded policy values** – thresholds, ranks, labels scattered through logic | `report.js` 4–10 (status ranks), 12–26 (labels), 68 (`72`), 70 (`24`), 79 (priority ranks `3/2/1`); `week.js` 13 (`24`); `format.js` 9 (`3600000`) | ESLint `no-magic-numbers` ×6; the "24 h" rule appears in two unrelated places and could drift apart |
| S4 | **Unclear names / tangled branching** | `report.js` 12 (`st`), 33 (`d`), 34 (`n`), 65 (`x`); `week.js` 6–7 (`a`, `b`); priority `if/else if` chain 65–74 where the first two branches both return `"HIGH"`; nested ternary on 79 | Reader must infer meaning from usage; duplicated `"HIGH"` branch hides a single rule ("high impact **or** old") |

## 3. Refactors, benefits and commits

| ID | Refactor | Benefit | Commit |
|---|---|---|---|
| RF-01 | New `src/time.js` with one `hoursSince()` (parse → validate → floor/clamp). `week.js` now calls it; `format.js` keeps only `formatAge`. | Date handling lives in one place; the `3600000` constant is named (`MS_PER_HOUR`); overdue check is a one-liner. `isOverdueFor` stays equivalent: `floor(x) >= 24 ⇔ x >= 24`, and `NaN >= 24` is `false`, same as the old early return. | `bc7295f` |
| RF-03 | New `src/policy.js`: `HOURS_UNTIL_OVERDUE`, `HIGH_PRIORITY_AGE_HOURS`, `MEDIUM_PRIORITY_AGE_HOURS`, `PRIORITY_RANK`, `STATUS_RANK`, `STATUS_LABEL`, `DEFAULT_STATUS_LABEL`. The 5-branch `statusLabel` if-chain became a lookup. | Business rules can be changed in one file without touching logic; 6 of the 9 ESLint warnings disappear. `Object.hasOwn` keeps the old fallback to `"Open"` for unknown statuses (and for names like `constructor`). | `ab13140` |
| RF-04 | `d`→`assessedRequests`, `n`→`total`, `x`→`priority`, `st`→`status`, `a/b`→`created/now`. Priority chain replaced by `isHighPriority`, `isMediumPriority` and `priorityFor` in `policy.js`. | Names say what things are; the duplicated `"HIGH"` branch is merged into one rule; the nested ternary is replaced by a rank lookup. | `a6f1d63` |
| RF-02a | `assessRequest()` – validates the date and computes age, priority, rank and overdue flag for one request. | Error handling (`Invalid date in request <id>`) is isolated and still fires on the first bad request. | `77c301f` |
| RF-02b | `summarize()` – counts total, per-status and overdue. | Replaces 5 hand-maintained counters and an if/else-if chain with one table-driven loop; adding a status now needs only a policy entry. | `9e42d17` |
| RF-02c | `compareByUrgency()` + `sortByUrgency()` – same comparator, but sorts a copy. | Sorting rule is named and testable; no in-place mutation of the working list. | `ff7e43c` |
| RF-02d | `formatReport()`, `formatSummaryLines()`, `formatRequestLine()` – build lines and `join("\n")` instead of repeated `+=`. | Output layout is separated from computation; summary lines now derive from `STATUS_LABEL` so label and count can't drift. | `9af827a` |
| – | Rename `age` → `ageHours` on the assessment record; add after-evidence. | Unit is part of the name. | `bdb28c0` |

`buildMaintenanceReport` is now 7 lines: validate input → `assessRequest` each → `summarize` → `sortByUrgency` → `formatReport`.

## 4. Verification (after)

| Check | Result | File |
|---|---|---|
| `npm run lint` | **0 warnings**, 0 errors (was 9) | `evidence/after/lint.txt` |
| `npm test` | 14/14 pass (4 original starter tests also pass unmodified) | `evidence/after/test.txt` |
| `npm start` | byte-identical to baseline (`diff` empty) | `evidence/after/cli-output.txt`, `evidence/after/cli-diff.txt` |
| History | one structural change per commit | `evidence/after/git-log.txt` |

## 5. Behavior-preservation notes

Places where a careless refactor would have changed behavior, and how each was kept the same:

* **Unknown status** – still counted in `Total`, not in any status line, labelled `Open` in the row.
* **Sort ties / unknown status** – comparator body unchanged, still uses `STATUS_RANK[...]`.
* **Invalid date** – still throws `Invalid date in request <id>`; the check runs before any other work for that request.
* **Future date** – still clamped to `0h`.
* **Trailing whitespace** – output still passes through `trimEnd()`.
* One slip while renaming (`n += 1;` also matched inside `open += 1;`) was caught immediately by the tests before it was committed.
