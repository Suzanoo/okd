# PV-1 final correction — current candidate

This section supersedes conflicting cutoff/Actual, duration-proxy and mobile presentation statements in the earlier candidate below.

Plan uses selected cutoff. KPI Actual is the latest finite recorded cumulative Actual at/before that cutoff, with explicit Actual Data Date. Activity monitoring carries each entity’s last available cumulative Actual and labels its own data date; entities with no observations remain unknown. Historical selections never use future observations. Imported arrays and S-Curve observations remain unchanged (no forward-filled chart points).

The fourth KPI is Schedule Variance (Time), SV(t). Invert the monotone planned cumulative progress curve by piecewise linear interpolation between weekly dates; subtract the Selected Cutoff, measured in calendar days. This applies the Earned Schedule principle to the existing weighted progress basis, not certified monetary EV. Source: https://www.earnedschedule.com/Docs/Lipke-introduction-to-earned-schedule-utd.pdf and https://www.earnedschedule.com/Docs/Earned%20Schedule.pdf .

At least two planned points are required. Missing/nonmonotone/invalid curves and unbracketed achievements yield unavailable; no extrapolation. A known project start before the first period adds the zero origin. Zero achievement uses first zero point; exact intermediate plateaus use the last matching date; full achievement uses first 100% point. These boundary conventions make discrete weekly-data assumptions explicit. Precision is retained internally and displayed as whole days: ceil(abs(value)) with original sign, zero stays zero. This is not critical-path delay or forecast completion delay. Progress variance compares selected Plan to latest known Actual, and SV(t) evaluates performance at the Selected Cutoff using that latest known Actual; Actual Data Date remains visible to identify stale information. This supersedes the earlier Actual-Data-Date assessment decision. Advancing cutoff without new Actual reduces SV(t) by elapsed calendar days.

Activity monitoring adds Needs attention (behind, overdue, not started, legacy incomplete), searchable bounded WBS branch selection and existing expandable hierarchical WBS view. Two Plan/Actual bars appear on desktop. Mobile restores the accepted 496a2ba card structure: one activity container containing separate Plan and Actual cards, progress bars, completed amount/weight, and supporting details. It preserves null rather than the historical zero fallback. Sample download label is Download Example.

Actual evidence: supplied NKC2-R3.1 has numeric Actual through 13 Nov 2026. At 27 Nov it carries 0.789186% from 13 Nov, rather than claiming October is its latest observation. NKC2-R3.11 remains Plan-only.

Browser preview remains unavailable in this environment because its launcher passes unsupported --host to Next. Browser screenshots/physical mobile/native Excel/deployed acceptance are not claimed. See final correction report.

---

## Earlier candidate record (superseded where stated above)

# PV-1 — implementation candidate

Baseline: `0f58ed400b8525a469a14af7b920024d814bc876`. No Git writes or deployment. Coordinator/PO acceptance pending.

## Superseding contract

PV-1 revises R1 only for recognized Main activity ingestion, independent KPI fields and the workspace described here. The `progress` worksheet remains authoritative for project charts/KPIs; `_OKD_Progress` remains the guarded Fresh Create fallback. Dashboard_Data is never authoritative. No new sheet, service or dependency.

Recognized Main has row-4 headers and row-3 W1… periods. The parser validates unique real Activity IDs, adjacent P/A identities, outline parents, metadata, nonnegative weights and 0–1 incremental percentages. Main leaf values are used directly: no metadata join to a stale snapshot, no position/name-only joining. Project values are independently reconciled across the complete timeline at 0.01 pp tolerance. Whole-WBS rollups include each descendant leaf once; zero-weight entities remain visible and zero denominators remain unavailable. Snapshot-only legacy input retains conservative missing-prefix semantics and explicitly unavailable IDs/dates/hierarchy.

Recognized Main Plan blanks contribute zero. Actual bridges only interior gaps within each series' first/last observed numeric period. Missing observations outside that interval remain unavailable, including per-leaf gaps outside that leaf's interval. Explicit zero is observed data. Missing formula caches and Excel errors are rejected for activity ingestion, separately from deliberate cached empty-string results. No formula evaluator. Failed activity validation retains valid project data and shows an actionable warning.

KPI Plan, Actual, variance and duration proxy are independent. Invalid field values retain warnings and do not hide valid unrelated fields. Variance needs both values; proxy additionally requires valid dates. No comparison of different dates.

Default cutoff is latest numeric Actual including zero; otherwise latest numeric Plan on/before today, then earliest valid future Plan. Weekly labels include full year; monthly labels use month/full year. Monthly values remain the last reporting week of that month. Mode changes retain same date where possible, else same month, else previous/first valid period.

Statuses use unrounded values, 0.01 pp tolerance: unavailable Actual → No data; known Actual≈100 → Completed independently of Plan; known incomplete Actual with finish strictly before cutoff → Overdue against planned finish; otherwise missing Plan → No data; legacy Plan≈100 → Plan complete, Actual incomplete; positive Plan with explicit zero Actual → Not started; negative/positive variance beyond tolerance → Behind/Ahead; exact zero/zero with future/equal start → Upcoming, otherwise No planned progress at cutoff; remaining known values → On plan. Finish equal to cutoff is not overdue (end-of-period boundary). These are progress comparisons, not critical-path delay/float assertions.

Activity View pairs Plan/Actual, defaults to ascending numeric variance and places unavailable variance last with identity tie-breaking. Search, status/WBS filter, ID/finish/amount sorting and activity-only filtered/total counts are included. WBS View retains outline order and ancestors, supports collapse, and labels whole-WBS values. Legacy IDs/dates are not fabricated.

Main/Weekly Compact/main_monthly overlays reapply the pinned engine transparency helper immediately before final snapshot save. Dashboard is untouched.

Navigation: Home, BOQ (Viewer/Query), Progress, gated Studio, Theme; Media under More. Home composition/footer, server guards and OIDC transport remain unchanged.

## Verification boundary

See separate engineering report for actual runs. Browser visual/keyboard/mobile acceptance is pending because managed preview passes unsupported --host to Next. Native Excel and deployed acceptance remain pending. Do not claim full acceptance from local unit/build checks.
