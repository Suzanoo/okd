# OKD 🏗️

**Browser-based construction data workspaces** for exploring bills of quantities (BOQ), querying items, reviewing project progress, and opening media records.

The landing page, **After the Rain**, is a minimal visual introduction. The practical workspaces are available from the shared navigation.

## 🧭 Workspaces

| Workspace | Purpose |
| --- | --- |
| **BOQ Viewer** (`/boq`) | Explore a selected workbook sheet by WBS, with charts, totals, and item details. |
| **Query** (`/query`) | Search, filter, summarize, and export items from the selected BOQ sheet, independently of Viewer navigation. |
| **Progress Viewer** (`/report`) | Review progress KPIs, S-curves, and activity progress from a Progress Studio workbook. |
| **Media** (`/media`) | Open the configured project-media experience, with recovery/fallback messaging. |

### 📂 Sample workbooks

- **BOQ:** [`example_boq.xlsx`](public/boq/example_boq.xlsx) — synthetic example for Viewer and Query.
- **Progress:** [`example_progress.xlsx`](public/data/example_progress.xlsx) — synthetic example for Report.

These are **demonstration data, not real project records**. BOQ and Report workbook data are processed in the browser; they are not uploaded to an OKD application server or persisted between page loads. Viewer and Query share an in-memory BOQ session within the same browser tab; Report has its own source state. Reloading requires selecting the BOQ workbook again. See [R1](docs/R1.md) and [R2](docs/R2.md) for exact workbook and session contracts.

## 🚀 Local development

**Prerequisites:** Node.js and pnpm compatible with the checked-in lockfile. Historical verification used Node 24 and pnpm 11; verify your installed versions rather than upgrading solely because a package-manager notice appears.

```bash
pnpm install --frozen-lockfile
OKD_ACCESS_MODE=public pnpm dev
```

Open `http://localhost:3000`. To verify the current source:

```bash
pnpm test
pnpm lint
OKD_ACCESS_MODE=public NEXT_TELEMETRY_DISABLED=1 pnpm build
```

Browser regression is available through `pnpm test:browser` after installing a compatible Playwright Chromium. Run it separately from builds. See [Development](docs/DEVELOPMENT.md).

### Local Progress Studio

After the one-time Studio setup in [Development](docs/DEVELOPMENT.md#local-progress-studio), start both Next.js and the local Python engine from the repository root:

```bash
bash dev-local.sh
```

Open `http://localhost:3000/studio`. Press Ctrl+C to stop the servers. No Vercel or Cloud Run connection is required for local workbook creation; Supabase authentication remains required.

## 🔐 Access modes

`OKD_ACCESS_MODE=public` enables anonymous Home, BOQ Viewer, Query, Progress Viewer, and Media. It denies private login/admin routes. Missing `OKD_ACCESS_MODE` defaults to **authenticated**; invalid values fail closed. Authenticated mode requires a correctly configured Supabase environment and separate live verification before production use. See [Deployment](docs/DEPLOYMENT.md) and [R1](docs/R1.md).

## 🛠️ Technology

Next.js 16, React 19, TypeScript, Tailwind CSS, SheetJS, Recharts, jsPDF, Zustand, and Supabase (retained for authenticated mode). See [`package.json`](package.json) for actual dependency versions.

## 📚 Documentation

Start with the [Documentation Index](docs/README.md) for current guides, authoritative technical contracts, and accepted historical milestones.

**Status:** The After the Rain landing implementation passed Product Owner local visual acceptance and was integrated into `main` at [`36c8b3b`](https://github.com/Suzanoo/okd/commit/36c8b3b85353b39bb569f641b097e83423e4a6c7). This does **not** by itself establish production deployment or production acceptance. Earlier milestone documents retain their original engineering evidence and historical limitations.


PS-1 adds opt-in Closed Beta Progress Studio at `/studio`; `/report` is now Progress Viewer. Viewer uploads remain browser-local; Studio XML is temporarily processed server-side. See [PS-1](docs/PS1.md) for access, runtime configuration, evidence and outstanding release gates.
