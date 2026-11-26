# Progress Studio & BOQ Studio integration

Status: REVIEW — engineering proposal; not accepted architecture or implementation authority.
Date: 2026-11-25. Task: OKD Studio Integration Investigation.
Authority: the Product Owner's investigation assignment. Existing OKD R1–R4 contracts remain effective.
Evidence and pinned revisions: [evidence register](STUDIO_INTEGRATION_EVIDENCE.md).

## 1. Accepted product direction

Delivery order is PS-1 Create Progress Workbook (P6/MSP XML → XLSX), PS-2 Rebuild Progress (edited XLSX → rebuilt XLSX), then BS-1 selected BOQ Studio capabilities. The complete desktop application is not being migrated. BS-1 detail is unresolved. This assignment authorizes investigation, proposals and documentation only. Engineer performs no Git/GitHub writes or deployment; Coordinator remains Git Operator after PO acceptance and explicit authorization.

## 2. Findings and recommendation

All three directions are technically plausible. Existing Python services offer substantial reuse, but a production web lifecycle has not been demonstrated by this investigation.

Recommend retaining OKD as the browser application and introducing a narrowly scoped Python conversion service using a pinned Progress Studio engine for both Create and Rebuild. Reuse Bluebird's HTTP/file-handling experience selectively; do not adopt its workbook engine as an interchangeable substitute. Start with an explicitly bounded synchronous request lifecycle. Prove performance, payload and cleanup constraints before selecting the hosting topology. A separate Python service is a runtime boundary, not a requirement for a new repository, queue or database.

Prefer a versioned dependency or reproducibly built engine artifact from Progress Studio over a loose copy of modules. The existing package is not yet verified as a headless deployment package: first prove its import closure, assets, dependency footprint and configuration. If packaging changes are needed in Progress Studio, obtain scoped authorization for those changes. A temporary vendored subset is an alternative only with provenance, source SHA, local adaptations and parity tests recorded. Never install from floating main in production.

### Alternatives evaluated

| Alternative | Benefit | Cost / limitation | Recommendation |
| --- | --- | --- | --- |
| Reuse current PS Python engine behind OKD | Common Create/Rebuild semantics; existing renderers and tests | Headless orchestration, packaging, service security and runtime proof required | Preferred, subject to proof |
| Adopt Bluebird converter | Existing XML HTTP boundary and browser Create experience | Independent workbook layout/identity and older PS reference; refresh not delivered by inspected API | Reuse patterns, not wholesale engine |
| Rewrite in TypeScript / SheetJS | One language and possible client processing | Reimplements Excel rendering, formulas, charts and rebuild preservation; highest parity burden | Reject for first delivery |
| Python in browser/WASM | Could avoid server upload | Dependency/browser-memory and workbook fidelity proof absent | Defer |
| External persistent jobs | Can support larger/longer jobs | Retention, ownership, recovery, queue and operating cost complexity | Only if bounded synchronous proof fails |

## 3. Repository relationships and concrete seams

**OKD** owns navigation, presentation, access modes, Viewer/Query and Report parsing. Current BOQ/Report processing is browser-local; adding server conversion changes the data-handling promise for the new workspace. Keep existing workspaces client-side and update documentation/UI to identify which operation uploads files.

**Progress Studio** is the preferred behavioral reference. `app/bootstrap.py` composes Import, Schedule, Timescale, Amount, Progress, Distribution, OKD and Monthly steps. `pipeline/import_step.py` writes under Desktop, and the application/CLI can prompt. These entrypoints must not be launched as the web API. Compose the reusable services with request-scoped paths and explicit options instead. `WorkbookGenerationService` accepts a ScheduleSource and explicit output, but its mapping-oriented amounts path is not proven equivalent to XML Create with weighting/provenance; it is a candidate, not a drop-in solution. Preserve ImportService's validated weighting contract.

`WorkbookRebuildEngine.rebuild_progress` and `rebuild_live_progress` are distinct operations. Snapshot reads a second `data_only` workbook for cached values. Rebuild preserves edited `main`, Payment inputs/output and unknown sheets at the service contract level, and replaces only its generated views. That is not proof that every opaque OOXML object survives openpyxl serialization. Test preservation with the supported workbook corpus before promising compatibility.

**Bluebird** is an independent web product, not the backend of OKD. Its engine reference explicitly pins PS `89a6b80...`, adapts rendering to Bluebird layout and has no runtime PS dependency. Its accepted product record is F2; F3 refresh remains excluded. Its current source includes a structure/readability correction whose documented Excel/PO acceptance is pending. Do not promote its HEAD or historical proofs into current OKD acceptance. Amount/identity semantics differ; notably Bluebird separates milestone money and immutable internal identity. Those policies are not automatically OKD requirements.

**BOQ Studio authoritative implementation identified:** `Suzanoo/boq-studio`. Its README identifies the product and OKD export; `src/boq_studio/core` implements extraction, classification, tree editing, WBS and export. `Suzanoo/BOQ` also exists, but no evidence examined makes it authoritative for this desktop product. BOQ Studio README is labelled MS-1.5 while code/tests include later tree workflows; use current implementation plus applicable milestone records when specifying BS-1, not that README alone.

## 4. Proposed user and service contract

Proposed route `/progress-studio` with Create and Rebuild actions, under existing workspace access policy; exact navigation wording awaits design acceptance. No landing-page redesign. `/report` remains the existing viewer.

Create: choose XML, inspect validation/settings, select weighting and any explicit Amount field, generate, download. Recommended defaults follow PS: Equal, Friday cutoff, auto distribution; expose validated Duration and Amount including Enter in Excel later only after parity proof. These option choices are recommendations, not newly accepted product requirements. Reject unsupported XML and ambiguous/multiple-project inputs unless an explicit supported selection workflow is approved. Native `.mpp` is excluded.

Rebuild: choose supported XLSX, assess compatibility, choose approved Progress mode, generate a new download. Recommend Snapshot first to match the explicit upload/rebuild lifecycle; offer Live only if PO wants both and its acceptance is funded. Do not silently convert workbook modes. Recommend initially supporting PS-1 outputs from the approved engine version. Desktop PS versions can be admitted by a tested compatibility matrix; arbitrary XLSX and Bluebird files must not be inferred compatible.

Proposed API semantics: validated operation/settings + uploaded bytes → new XLSX, or structured error with operation ID and safe corrective message. No arbitrary client paths, server paths or user-selected sheet deletion lists. Request-scoped temp directories, isolated output names, cleanup on success/error, no-store responses and no workbook contents in logs. Return a completed artifact only; failure must not return partial output. Preserve the source file. Schema/version compatibility should be explicit; a filename or sheet name alone is insufficient.

## 5. Runtime, privacy and compatibility gates

- Current public OKD access does not automatically authorize an anonymously callable expensive converter. Decide authenticated-only vs rate-limited public access separately. Enforce policy at the API; page guards alone are insufficient.
- Specify raw upload, expanded XLSX size, row/column/period, output-size, execution-time and concurrency bounds from measurements. XLSX ZIP/XML parsing needs hostile-input controls, not extension checks alone. Reject encrypted, macro-enabled and unsupported external-link workbooks initially unless preservation/security scope is explicitly added. Explain rejections before processing; do not silently strip content.
- Bluebird has a 4,000,000-byte application cap and 60-second target. Its local lock is per process, not a fleet-wide quota. Its timeout is checked after computation, not hard cancellation. These are reference implementation facts, not suitable production guarantees or current Vercel plan limits.
- Compare same-project Vercel Python service with separately hosted Python container/service. Keep OKD on its existing host unless proof establishes a reason to change. Verify current provider capabilities, account plan, routing, request/response limits, cold start, memory and cost during runtime proof. No numeric provider limit is asserted here.
- Do not add persistent cloud projects, Supabase tables, object storage or a queue by default. Ephemeral processing still sends project data to a server: document retention and crash cleanup. Persistent jobs require a separate PO decision.
- Dependencies include openpyxl and PS rendering assets; repository requirements also include matplotlib, Pillow and python-docx. Determine the actual conversion import closure before trimming or carrying all desktop dependencies. Verify redistribution rights and dependency licenses before packaging.
- Formula recalculation is a material boundary. OKD Report reads `progress` and `progress_table` and rejects missing formula results; it does not calculate Excel. PS Snapshot rebuild uses cached inputs. Excel calculate/save/reopen may be required. Do not claim direct Create → Report compatibility until tested.
- BOQ Studio's Project sheet contains formulas linking normalized sheets. Immediate browser loading may lack caches. Recommend an explicit normalized-data handoff for later BS-1, or a tested values-only export option; either changes the boundary and needs review. Otherwise retain calculate/save-in-Excel instructions. Never combine Project and all constituent sheets into one total.

## 6. BS-1 scope choices for PO review

| Candidate | Existing reusable owner | Proposed first-scope treatment |
| --- | --- | --- |
| XLSX selection, sheet selection, header/column mapping and detection | models, detection, extraction | Include |
| Classification review, warnings and source-sheet/source-row provenance | core.classification/review | Include; detection is a suggestion |
| WBS draft and correction | core.tree, tree_edit, wbs | Include bounded review/correction; exact commands require specification |
| Normalized XLSX and consolidated Project export | core.exporter | Include after totals/cache checks |
| Load reviewed result into Viewer/Query | OKD BoqSessionProvider boundary | Optional explicit action; no silent replacement |
| Mapping templates / portable draft save | templates, session | Decide; desktop absolute-path session identity cannot be copied unchanged |
| Full native menu/clipboard/shortcuts, desktop autosave | desktop app and OS adapters | Exclude |
| AI classification, PDF/DWG import, BOQ-to-Activity Mapping | No inspected BS-1 contract | Exclude |

Recommendation: a guided Normalize & Review workspace, not merely an automatic converter and not a full desktop clone. Tree state should use stable node/source identities, not editable descriptions or WBS paths. Reuse classification and export arithmetic server-side; implement web interactions separately. No silent classification of uncertain rows. Existing positive-Amount filtering, WBS depth and total-row behavior must be reviewed explicitly before promising arbitrary BOQ coverage.

## 7. Proposed milestone plan

These are proposals only; no implementation starts under this document.

| ID | Scope and dependencies | Expected areas | Tests / acceptance | Deferred |
| --- | --- | --- | --- | --- |
| INT-0 — engine/runtime proof | Pin common PS Create/Rebuild engine, define output schema; benchmark P6/MSP and edited workbook; compare hosting options | Isolated proof adapter and evidence; any upstream packaging change separately scoped | Semantic comparison with desktop reference, representative size envelope, headless import, artifact integrity, deployment experiment only after authorization | Production routes and BS UI |
| PS-1 — Create | After INT-0 and PO settings/access decisions; upload/validate/create/download | New workspace UI, API/service adapter, navigation, dependency packaging and data-handling docs | Both XML dialects; Equal/Duration/approved Amount; WBS/milestones/dates/blank-zero/provenance; malformed/oversize/concurrent failure; native Excel and deployed browser download | Rebuild, Mapping, Payment, EV |
| PS-2 — Rebuild | After accepted PS-1; compatibility/mode decision; assess edited XLSX and regenerate Progress only | Same UI/service boundary; reader validation and preservation fixtures | Actual edits, cached-formula errors, repeated rebuild, user/Payment sheets, charts/drawings, input hash unchanged; Excel F9/save/reopen; OKD Report integration | Arbitrary structural edits, schedule re-import, Payment/EV rebuild |
| BS-0 — scope/specification gate | After PS-2 by requested sequence; review representative raw BOQs and approved candidate scope | Focused BS specification and input/output matrix | PO accepts supported layouts, review controls, templates/draft and direct Viewer handoff policy | Production BS implementation |
| BS-1 — Normalize & Review | After BS-0 acceptance and explicit authorization | New web workspace, BOQ core adapter, reviewed state and export | Mapping/detection/UNKNOWN cases, tree corrections, source provenance, zero/negative/total filtering, Project sum consistency, duplicate avoidance, cache lifecycle and Viewer/Query totals | Full desktop migration and cloud collaboration |

INT-0 must exercise Rebuild feasibility early without delivering PS-2 early. This prevents selecting a Create-only workbook dialect that later blocks PS-2. If runtime proof fails, return to architecture review before introducing asynchronous jobs.

Acceptance layers remain separate: automated semantic/regression checks; XLSX structure/OOXML checks; native Excel lifecycle; deployed browser/runtime; PO acceptance. Compare cell semantics, identities and generated-series formulas, not ZIP byte equality. Use small synthetic fixtures plus PO-approved representative P6/MSP and BOQ files; do not commit private project data. Existing tests are reusable evidence seeds, not proof of the new service.

## 8. Decisions requested

1. Accept the preferred direction: OKD UI + pinned PS Python engine for Create/Rebuild, Bluebird as reference, subject to INT-0 proof?
2. Approve INT-0 as the next separately authorized engineering task, with deployment testing requiring its own explicit authorization?
3. For PS-1, retain PS weighting/settings including Amount/Enter in Excel later, or deliberately narrow the first UI? Recommendation: retain semantics; reduce UI only by explicit scope choice.
4. For PS-2, accept Snapshot first and a versioned supported-workbook matrix? Decide whether desktop files and Live mode are launch requirements.
5. Choose converter access and server-processing consent: authenticated-only or controlled public; agree processing/retention policy before release.
6. For BS-1, accept Normalize & Review as the direction, with exact commands/templates/drafts/direct Viewer handoff finalized in BS-0?

Approval of findings is not Git, deployment or implementation authorization. Stop for PO review.
