# Development and verification

## Setup

Use the lockfile. Do not update packages simply to silence an upgrade notice.

```bash
pnpm install --frozen-lockfile
OKD_ACCESS_MODE=public pnpm dev
```

The development server normally serves `http://localhost:3000` unless that port is occupied. Public mode does not need Supabase environment variables.

## Automated checks

```bash
pnpm test
pnpm lint
OKD_ACCESS_MODE=public NEXT_TELEMETRY_DISABLED=1 pnpm build
```

`pnpm test` runs the Node-based suites from `tests/run.cjs`; it is **not** a substitute for browser verification. To run browser suites:

```bash
pnpm exec playwright install chromium
pnpm test:browser
```

The browser suite starts its own test servers. Do not run a production build or another browser suite concurrently against the same `.next` output. A compatible local Chromium can be selected through `TEST_CHROMIUM_PATH` where supported; see [R2](R2.md), [R3](R3.md), and [R4](R4.md) for detailed historical test coverage.

## Authenticated-mode checks

Missing `OKD_ACCESS_MODE` means `authenticated`, **not** public. An authenticated build needs Supabase configuration. The accepted milestone instructions show a synthetic local setup for build/smoke tests; those tests do not verify real accounts or production RLS. Read [R1](R1.md) before enabling authenticated operation.

## Workbook testing

Use the checked-in synthetic BOQ and Progress examples for reproducible tests. Do not commit private customer workbooks or export outputs. BOQ/Query and Report use different client-side workbook ownership and have distinct schema requirements. For saved Excel formula values, follow [R1](R1.md); OKD does not calculate Excel formulas itself.

## Integration and evidence

- Verify the actual branch and baseline before applying a change.
- Record executed checks and their actual results; do not describe unrun browser tests as passing.
- Keep implementation changes and acceptance evidence distinct.
- Follow the repository's existing engineering/PO approval workflow; this document does not grant merge or deployment authorization.


PS-1 adds opt-in Closed Beta Progress Studio at `/studio`; `/report` is now Progress Viewer. Viewer uploads remain browser-local; Studio XML is temporarily processed server-side. See [PS-1](PS1.md) for access, runtime configuration, evidence and outstanding release gates.
