# WC-1 — Cross-Studio workbook boundary

Authorized scope: OKD only, based on accepted WC-0 Option A and all four PO decisions. Baseline: `98bb6de80a60d20d2271d1d79e3c0e661fbf959d` (`pv1-progress-viewer-stable`). Implementation awaits Coordinator integration and PO acceptance. Desktop and the pinned engine wheel are unchanged.

## Recognized contracts and authority

| Producer path | `progress` headers | Values | Project dates |
| --- | --- | --- | --- |
| Desktop Create / Progress Snapshot / OKD Create | project_start, project_finish, week_start, plan, actual | 0–100 percentages | Explicit progress metadata |
| Desktop Progress Live (including rebuilt OKD workbooks) | Date, Plan, Actual, each exactly once; no other nonempty headers | 0–1 fractions | Main row-4 headers; one leading Project Summary P/A pair; valid Plan Start / Plan Finish |

Live is normalized in memory into the existing project model. Unit conversion happens exactly once, never from number formatting or guessed magnitude. Headers are case-sensitive; order may vary. Excel 1900/1904 epochs are preserved. Missing, ambiguous or invalid project metadata rejects the upload. Main remains unmodified and passes through existing identity, hierarchy, period, amount and full-timeline reconciliation checks. Invalid activity data is withheld with warnings while usable project history remains available. No legacy table replaces recognized but invalid Main.

The progress sheet owns project history; Main owns editable activity inputs/metadata. Dashboard, Dashboard_Data and _KPI1_ES are not substitute sources. Native Excel calculation/save is required for Rebuild outputs. OKD does not evaluate formulas. A missing/error Plan or Actual cache becomes unavailable with a warning independently of the other field; an unavailable reporting date prevents ingestion. A deliberately cached empty string is missing data, while numeric zero is a valid observation. No repair of source Actual values or chart forward-fill occurs.

The existing guarded _OKD_Progress fallback remains for fresh five-column Create outputs. Live never uses retained _OKD_* sheets, even when they survive Rebuild. Five-column fallback still requires exact source proof; edited Main or missing guarded sheets invalidate it. This deliberately prevents an uncalculated Live output from silently using an old Create curve.

## Numerical semantics

All accepted PV-1 behavior remains: latest known Actual at/before selected cutoff, its Actual Data Date, weighted Main rollups, observed-interval sparse handling, full planned curve inverse/interpolation for Earned Schedule, selected-cutoff SV(t) assessment, outward whole-day presentation only. A zero observation may extend the reporting interval with no physical progress. Blanks cannot be changed into zeros, or vice versa.

Current Live exposes full weekly history. Older or manually altered cutoff-masked sheets are not expanded or reconstructed from Dashboard/hidden data: missing values remain unavailable, warnings/reconciliation apply, and absent curve points cannot support Earned Schedule. Rebuild with the accepted Desktop workflow and calculate/save for full-history interoperability. No producer version is inferred solely from a file name.

## Coverage and acceptance boundary

| Coverage | Automated evidence |
| --- | --- |
| C1 Desktop Create → Viewer | Supplied saved NKC2 original: 65 periods, 282 entities |
| C2 Desktop Snapshot → Viewer | Existing WC-0 output; missing-cache warnings; injected saved Actual results agree with original |
| C3 Desktop Live → Viewer | Supplied saved NKC2 Live: 65 periods, 282 entities; normalized numeric parity |
| C4 OKD Create → Viewer | Existing pinned-engine fixture: 4 periods, 6 entities |
| C5 OKD Create → Desktop Snapshot → Viewer | Existing WC-0 fixture, fresh guard retained; edited source invalidates guard |
| C6 OKD Create → Desktop Live → Viewer | Existing WC-0 fixture, hidden fallback ignored; cache readiness and injected-result parity |

Injected caches are simulation, not Native Excel acceptance. C2/C6 native recalculate/save round-trip acceptance remains required; no new native or browser acceptance is claimed. Supplied originals are immutable. The supplied Live has observations through 27 November, while original has them through 13 November; this input distinction is preserved, not interpreted as a Rebuild defect.

Run `node tests/wc1.cjs` for public synthetic regression. For full retained WC-0 evidence, pass an absolute root containing `evidence/NKC2-R3.1(2).xlsx`, `evidence/NKC2-R3.1_progress_live.xlsx`, and `proofs/{desktop-snapshot,okd-create,okd-snapshot,okd-live}.xlsx`. Private workbooks are not committed or included in the implementation delivery. `node tests/run.cjs` includes the synthetic suite. See the delivery report for actual run outcomes.
