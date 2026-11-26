# Studio integration evidence register

Status: REVIEW; source inspection, not runtime acceptance. Verified main revisions on 2026-11-25, unchanged from the initial investigation reads.

| Repository | Observed main SHA | Role |
| --- | --- | --- |
| Suzanoo/okd | `911647dc629b1ae659f5c4d1b5bec63f7ce3be4b` | Integration target |
| Suzanoo/progress-studio | `7325fedf3706c5f32e4a8280badaf3118c21e494` | Create/Rebuild reference |
| Suzanoo/bluebird | `5a76571980518acb4b104cdf581bb2fea8c0885f` | Web conversion reference |
| Suzanoo/boq-studio | `0d8f08070b0029c9f7276b3b818ef3ce335c0513` | BOQ Studio implementation |

These are observed source baselines, not newly accepted product revisions or deployed SHAs. Bluebird's index separately identifies accepted F2 revision `7ed9eef77a88d23bc13c92fe94d6251551c57d7f` and pending correction acceptance. Preserve that distinction.

## Authority reviewed

OKD README, documentation index, Architecture, Development and R1; Progress Studio documentation index, Engineer Contract, Engineer Workflow, Coordinator Contract and Architecture; Bluebird AGENTS, documentation map, Engineer Contract/Workflow, architecture foundation, file-workbook roadmap and Progress contract. These establish targeted investigation, reuse-first evaluation, separate evidence/PO acceptance and Engineer no-Git boundaries. BOQ Studio has no comparable contract/index in the inspected tree; README and R1 architecture record orient its code. The current PO assignment governs this work.

## Evidence map

Paths below are relative to the repository named in the first column. Use the pinned base links to inspect the exact source; future main can differ.

| Repository / path | Observed evidence | Limit |
| --- | --- | --- |
| OKD `docs/ARCHITECTURE.md`, `docs/R1.md` | Browser-side workbook ownership and access modes | Does not authorize server upload |
| OKD `lib/report/parseReportWorkbook.ts` | Requires progress/progress_table; saved formula results; 20 MiB parser input cap | Browser parser cap is not a service limit |
| OKD `lib/boq/schema.ts` | WBS-1…4, Description, Unit, Qty, Material, Labor, Amount required | Column names alone do not prove full interoperability |
| PS `app/bootstrap.py`, `pipeline/import_step.py`, `app/application.py` | Reusable service composition; Desktop path and interactive application boundary | CLI cannot be exposed directly as web converter |
| PS `infrastructure/schedule_xml/normalized_reader.py` | P6/MSP normalization boundary | Full hostile-input defense not audited |
| PS `services/workbook_generation_service.py` | ScheduleSource → intermediate XLSX stages → finalized Snapshot; explicit paths | Mapping-oriented amount setup needs XML Create parity assessment |
| PS `services/rebuild_service.py` | Snapshot and Live Progress methods; snapshot cached-value input; selective sheet ownership and staged publication | Does not establish arbitrary OOXML preservation |
| PS `requirements.txt` | openpyxl, matplotlib, Pillow, python-docx | Minimal deployment closure not measured |
| PS `tests/integration/create_progress/test_xml_create_progress_integration.py` | Adapter bridge identity/order and reporting-margin assertions | Read, not executed in this task |
| PS `tests/integration/rebuild/test_progress_rebuild_engine.py` | Generated sheets, preserved Actual/Payment/user content and Snapshot assertions | Read, not executed; fixture is not representative user workbook |
| Bluebird `spikes/f0/engine/REFERENCE.md` | PS 89a6b80 lineage, adaptations, separate money/identity, no runtime PS dependency | Not current PS parity |
| Bluebird `spikes/f0/engine/service.py` | normalize → prepare → render; explicit Amount preview | Independent workbook contract |
| Bluebird `spikes/f0/app.py` | Convert and Amount-preview APIs, bounded upload, local admission lock, late timeout check | No Rebuild endpoint in this inspected API; no global admission guarantee |
| Bluebird `vercel.json` | Next.js + FastAPI services and API rewrites | Configuration existence is not deployed acceptance |
| Bluebird `docs/README.md`, `docs/features/progress-contract.md` | F2 accepted state; F3 excluded; separate money/weight and Actual semantics | Bluebird decisions do not govern OKD automatically |
| Bluebird `spikes/f0/evidence/benchmark.json` | Historical F0 synthetic 1000 activities/156 periods: ~11.78 s, ~182.76 MiB RSS | Not rerun; not PS performance or production capacity |
| BOQ Studio `README.md`, `docs/R1_ARCHITECTURE_REFACTOR.md` | Product identity, OKD output and core separation | README milestone title lags tree features |
| BOQ Studio `src/boq_studio/core/exporter.py` | Legacy/tree normalization; positive-item filtering; formula-linked Project; Summary/Log | Recalculation/cache and deep WBS need scoped acceptance |
| BOQ Studio `src/boq_studio/core/tree_edit.py` | Domain tree-edit operations separated from GUI | Web interaction/state integration still required |
| BOQ Studio `src/boq_studio/session.py` | Versioned JSON, workbook hash, absolute path and per-OS persistence | Not a portable browser/session contract |
| BOQ Studio `tests/test_ms5_5_tree_override_export.py` | Tree reorder/delete/export assertions | Read, not executed |

Pinned repository roots:

- [OKD](https://github.com/Suzanoo/okd/tree/911647dc629b1ae659f5c4d1b5bec63f7ce3be4b)
- [Progress Studio](https://github.com/Suzanoo/progress-studio/tree/7325fedf3706c5f32e4a8280badaf3118c21e494)
- [Bluebird](https://github.com/Suzanoo/bluebird/tree/5a76571980518acb4b104cdf581bb2fea8c0885f)
- [BOQ Studio](https://github.com/Suzanoo/boq-studio/tree/0d8f08070b0029c9f7276b3b818ef3ce335c0513)

## Verification performed and not performed

Performed: repository discovery, main SHA verification, targeted documentation/source/test inspection, documentation-package path/content checks and SHA-256 manifest generation. No production source changed. No Git commands or GitHub writes performed.

Not performed: execution of repository tests, generated-workbook comparison, performance benchmarks, dependency packaging, native Excel acceptance, deployed upload/download, account-plan/runtime-limit validation or authenticated security verification. These are future milestone gates, not claimed PASS.

The reference URL https://okd-bkk.vercel.app/ could not be retrieved through the web retrieval tool (internal retrieval error). This is not evidence of a production outage. No live UI or deployed revision claim is made.

No private real-project files were used. Representative P6/MSP/BOQ inputs, supported workbook-version range, hosting account constraints and complete redistribution/license review remain required before implementation/release decisions that depend on them.
