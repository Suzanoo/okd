# INT-0 Engine & Runtime Proof

Status: ENGINEERING REVIEW — local technical proof complete; release/deployment acceptance not established.
Date: 2026-11-25. Product decisions: [accepted decisions](INT0_ACCEPTED_DECISIONS.md).

## Baseline and scope

Observed main revisions remain unchanged from the accepted investigation:
- OKD: 911647dc629b1ae659f5c4d1b5bec63f7ce3be4b
- Progress Studio: 7325fedf3706c5f32e4a8280badaf3118c21e494
- Bluebird: 5a76571980518acb4b104cdf581bb2fea8c0885f
- BOQ Studio: 0d8f08070b0029c9f7276b3b818ef3ce335c0513

The accepted proposal ZIP was recovered and matched the previous delivery SHA-256 9cd2dcea0bcc2a8d3f8c9b4a42b578c11c06f18a9ca099e3285beece6311691b. No repeated broad investigation was needed. Read-only source archives were used; no Git operations or remote writes occurred. Experimental code is isolated under spikes/int0; existing routes and public access remain untouched.

## Readiness conclusion

Recommend PS-1 engineering authorization after PO accepts this proof, with a bounded Closed Beta and release gates below. The PS engine works headlessly; a TypeScript rewrite, independent workbook engine, persistent project database and queue are not justified by these results. This is readiness to implement, not permission to launch.

Preserve the complete existing Create option model. Compose the existing services with request-scoped paths, as demonstrated in engine_probe.py. Do not call the desktop CLI or change global Desktop path configuration in a shared server process. Desktop path mocking occurs only in the reference comparison tests.

Both Progress Rebuild modes execute. Compatible desktop workbook support is plausible, but tested compatibility is narrow: the pinned repository's synthetic desktop grammar and golden workbook, not every historical release or customer-edited file. Payment/EV target migration is not implied; clarify the broader wording of the latest decision before PS-2 specification.

## Verified experiments

1. Twelve Create parity cases passed against DesktopRunner: P6/MSP × Equal, Duration, XML Amount and Enter in Excel later; four additional distribution/cutoff combinations. Compared sheet names, cell values/formulas, numeric formats, protection, merged ranges, freeze panes, calculation settings and serialized chart XML. Info comparison covers weighting/Amount provenance, not timestamps/absolute paths. This is semantic/package parity, not byte-identical ZIP or native Excel acceptance.
2. Headless workers report tkinter_loaded=false for all six completed benchmark operations. An existing PS wheel built successfully with its JSON rules/themes and PNG assets; installed into a clean venv and completed Create without a PS source checkout on PYTHONPATH. Wheel size 546,602 bytes, SHA-256 50e1a1196f9828295d30353004a4cabba9930a7341cff088931289342ba97250. Clean dependency environment occupied approximately 198 MiB; this is not a provider deployment-bundle measurement. Clean-run Create: 4.90 s / 61.09 MiB peak RSS.
3. Ten local runtime tests passed: actual HTTP Create/Snapshot/Live download, unauthorized rejection, no-store responses, empty/oversize/malformed/DTD/XML and invalid ZIP rejection, expanded-package bound, busy admission, forced worker timeout, engine failure, output cap, macro/external-link rejection and actionable activity-limit rejection. Request directories were empty after completed success/failure/timeout checks. Test bearer token is synthetic and loopback-only, not production authentication.
4. Upstream focused suite: initial 245 passed plus 6 subtests; seven failures were relative-file lookup errors from running outside repo root. Rerunning those seven from the correct root passed. Combined result: all 252 selected tests passed, 6 subtests. No upstream code fix was required. Selection covered XML, Create, Rebuild, MSP regression and chart integrity; not the entire product regression suite.
5. Strict Rebuild preservation assertions initially failed in four cases because the existing renderer adds the Cutoff Date footer to old/minimal main sheets. The inspected differences were B13/C13 for the small fixture and B520/C520 for golden. This is existing cutoff migration, not silent alteration of original inputs. Corrected checks preserve all original values/formulas/formats and permit only these explicitly observed additions. Final corrected run: 4 passed in 111.02 seconds (rebuild-final.txt). Tests also inspect repeated rebuild, zero/Actual values, Payment and unknown-sheet content, and an unknown-sheet chart. Arbitrary OOXML preservation remains unproven.
6. Real OKD Report parser rejected all three freshly generated small workbooks: Create at progress!A2, Snapshot at progress!E2, Live at progress!B2, due to missing saved formula results. Preserve the Excel calculate/save/reopen workflow; do not advertise immediate web Report consumption. No invented formula caches or spreadsheet recalculation engine was added.

## Measured local envelope

Each fixture contains N ordinary activities plus one milestone; long schedules share one WBS. Times are single fresh-process observations, not p95 or cloud SLAs. Some runs overlapped other local checks/installations; do not treat these as isolated capacity measurements.

| Ordinary activities / weeks | Create seconds / peak MiB | Snapshot seconds / peak MiB | Live seconds / peak MiB |
| --- | --- | --- | --- |
| 10 / 52 | 3.06 / 50.26 | 2.52 / 55.62 | 2.02 / 54.34 |
| 100 / 104 | 35.01 / 88.71 | 28.30 / 149.87 | 23.72 / 107.77 |

Outputs for 100/104: Create 495,842 bytes, Snapshot 416,561, Live 452,831. XML was only 66,918 bytes: byte size alone is a poor workload predictor. The planned 250/156 experiment did not leave a completed result before session interruption; it is NOT a timeout, failure or successful-capacity measurement. Do not derive a supported upper limit from it.

Experimental conservative admission policy: 4,000,000 upload bytes; 64 MiB expanded XLSX / 2,000 ZIP parts; Create ≤100 activities including milestones, ≤200 WBS rows and ≤730-day span; Rebuild main ≤600 rows ×200 columns; 120-second worker wall timeout; 1,536 MiB worker virtual-address limit; one admitted conversion per process. These are testable engineering guardrails, not a proven guarantee that every input inside them completes. More complex WBS, shapes, formulas or malformed packages can still fail. Existing failure responses are safe but generic; production error classification should distinguish resource exhaustion from invalid input.

The local proof permits 20 MiB output. For an ordinary Vercel non-streaming response, recommend a lower 4,000,000-byte application cap unless a separately verified transport is approved. Do not copy the local output cap into production unchanged. Failed/oversize output must never be published as a successful download.

## Architecture and hosting recommendation

Use the pinned PS wheel and assets, a thin Python application adapter, and a disposable worker per admitted conversion. Parent enforces wall timeout and cleanup; unlike Bluebird's post-computation timing check, the proof terminates the child. Avoid process-global openpyxl temporary-file cleanup races. No data persistence/queue is required for this bounded workflow.

Evaluate a Python service alongside OKD on Vercel first, keeping an isolated Python container/service as fallback if build/runtime constraints fail. This is a recommendation, not a selected or deployed topology. Keep a private server-side Studio boundary and separately authorize each beta user; existing OKD public mode must not bypass it. Prefer existing identity infrastructure with an explicit beta allowlist; never put service credentials in browser code. Loopback token tests do not prove account isolation, CSRF, TLS, distributed quotas or fleet-wide rate limits.

Official Vercel documentation checked 2026-11-25 reports Python's standard uncompressed bundle limit of 500 MB; default request limit 4.5 MB; optional 20 MiB inbound beta; non-streaming response limit 4.5 MB. Fluid durations vary by plan. Services can combine Next.js and Python, but availability/configuration and the actual account were not verified. No deployment was authorized or performed.

Sources: https://vercel.com/docs/functions/limitations and https://vercel.com/docs/services . Verify against the chosen project's plan/settings at deployment. A larger inbound limit does not increase ordinary response limits.

## Privacy and remaining release gates

Proof request data is transient and cleaned in normal and caught failure paths. Parent/server crash, machine loss, provider logs/backups, abrupt cancellation and platform filesystem lifecycle were not tested. Production must use bounded temporary retention, a cleanup strategy for abnormal termination, no payload logging, no persistent input/output bucket by default, and no permanent project-file retention. Synthetic acceptance artifacts deliberately retained with this handoff are test evidence, not customer project retention.

Before beta release: deployed packaging and subprocess behavior; actual memory/time/payload bounds; account-level Closed Beta auth; public route regression; meaningful oversize/error UI; concurrent admission across instances; crash/disconnect cleanup; representative PO P6/MSP files and complex desktop workbook corpus; native Excel first-open/F9/save/reopen; explicit compatibility matrix. Dependency/redistribution review remains necessary. Preserve source SHA and wheel digest because package version 2.3.0 alone does not identify the pinned engine.

No product implementation, PS-2 implementation, BS work, Git write or deployment is included. STOP for PO review. Proposed next action is a scoped PS-1 brief retaining all Create options and carrying these release gates.
