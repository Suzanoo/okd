# OKD documentation index 📚

This index separates **current guidance** from **accepted historical milestone evidence**. Read the current guide for what the application does now; consult the milestone documents for the detailed contracts and original verification boundaries. If a historical Home description conflicts with the accepted After the Rain landing, the newer landing record governs **Home presentation only**.

- [PV-1 final correction candidate](PV1.md) — superseding report semantics and pending acceptance.

- [WC-1 cross-studio workbook boundary](WC1.md) — accepted compatibility direction, input semantics and verification boundaries.

## Current guides

| Document | Use it for |
| --- | --- |
| [Root README](../README.md) | Product overview, workspaces, quick start, and sample data. |
| [Root structure](ROOT_STRUCTURE.md) | Repository-root layout and cleanup policy. |
| [Architecture](ARCHITECTURE.md) | Routes, client-side workbook ownership, access boundaries, and source-of-truth map. |
| [Development](DEVELOPMENT.md) | Local setup, checks, browser testing, and engineering hygiene. |
| [Deployment](DEPLOYMENT.md) | Access modes, environment, deployment checks, and rollback constraints. |
| [After the Rain](LANDING_AFTER_THE_RAIN.md) | Current Home design, acceptance, and known verification limits. |

## Accepted milestones and contracts

| Record | Durable contract |
| --- | --- |
| [R1](R1.md) | Public/authenticated mode; BOQ and Report input validation; deferred security risks. |
| [R2](R2.md) | Independent Viewer and Query, shared in-memory BOQ session, filtering and export behavior. |
| [R3](R3.md) | Shared navigation, accessibility patterns, theme preferences, design tokens. |
| [R3 Visual Closure](R3_VISUAL_CLOSURE.md) | Structured Workspace Option A for Viewer/Query. |
| [R4](R4.md) | Report/Media/Query recovery and feedback; its former Home composition is superseded. |

## Historical artifacts

- [R1 closure manifest](archive/OKD_R1_CLOSURE_MANIFEST.txt) — original delivery inventory, not an instruction to apply files to current `main`.

## Document maintenance rules

1. **Current behavior** belongs in the Root README and focused current guides; **original evidence** stays in milestone records.
2. Keep detailed input semantics in [R1](R1.md) and session semantics in [R2](R2.md), rather than duplicating them.
3. A later acceptance supersedes an earlier document only within its explicitly authorized scope.
4. Never convert local or synthetic test evidence into a claim of production, real-account, native-device, or browser-suite acceptance.
5. Keep secrets, private workbooks, internal screenshots, and ephemeral logs out of the repository.

## Studio integration

- [PS-1 implementation and release gates](PS1.md) — current submission; pending acceptance.
- [Integration proposal](STUDIO_INTEGRATION_PROPOSAL.md) and [evidence](STUDIO_INTEGRATION_EVIDENCE.md).
- [INT-0 decisions](INT0_ACCEPTED_DECISIONS.md) and [findings](INT0_FINDINGS.md) — accepted historical proof.
