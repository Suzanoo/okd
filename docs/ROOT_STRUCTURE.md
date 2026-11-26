# Root structure and cleanup policy

This document describes the root layout verified against `Suzanoo/okd` at `main` commit `36c8b3b85353b39bb569f641b097e83423e4a6c7`.

## Keep at repository root

| Path | Purpose |
| --- | --- |
| `README.md` | Product overview and entry point |
| `app/` | Next.js routes and UI |
| `config/` | Application configuration |
| `lib/` | Domain and shared code |
| `public/` | Static assets, synthetic example workbooks |
| `types/` | TypeScript definitions |
| `tests/` | Automated tests |
| `docs/` | Current guides, milestone records, and archive |
| `.gitignore` | Git exclusions |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` | Package manager metadata and configuration |
| `middleware.ts`, `next.config.ts` | Next.js runtime/build configuration |
| `eslint.config.mjs`, `postcss.config.mjs`, `tailwind.config.ts`, `tsconfig.json` | Toolchain configuration |

These root files are not clutter to be relocated without verifying the framework and toolchain consumers. `pnpm-workspace.yaml` and `tailwind.config.ts` are retained pending a separate evidence-based usage audit; this documentation-only milestone does not delete them.

## Cleanup performed in DOC-1

- Move `OKD_R1_CLOSURE_MANIFEST.txt` to `docs/archive/OKD_R1_CLOSURE_MANIFEST.txt`, preserving its original bytes and Git history through rename detection.
- Rewrite root README to describe the current product, not a pending engineering candidate.
- Add a documentation index and focused current guides, without duplicating the accepted R1–R4 milestone records.
- Update After the Rain integration status without claiming production or browser-suite acceptance.

## Maintenance rule

Keep transient engineering reports, delivery manifests, screenshots and notes out of root. Put durable current guidance in `docs/`, historical accepted evidence in `docs/archive/` when appropriate, and leave runtime/toolchain configuration in its required location. Do not relocate or delete source files merely to reduce the apparent root item count.

PS-1 adds `services/progress/` for the private Python engine adapter and pinned wheel, plus `spikes/int0/` for preserved historical proof. Neither directory is a public asset directory.
