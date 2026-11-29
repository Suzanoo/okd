# Development and verification

## Setup

Use the lockfile. Do not update packages simply to silence an upgrade notice.

```bash
pnpm install --frozen-lockfile
OKD_ACCESS_MODE=public pnpm dev
```

The development server normally serves `http://localhost:3000` unless that port is occupied. Public mode does not need Supabase environment variables.

## Local Progress Studio

Use the existing Supabase project and an invited, active account. Local development does not require Vercel or Cloud Run. Keep `.env.local` untracked; preserve existing settings and never copy real credentials into documentation.

One-time setup from the repository root (Python 3.12 required):

```bash
pnpm install --frozen-lockfile
cd services/progress
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cd ../..
```

Configure `.env.local` using these names and placeholders (replace placeholders locally):

```dotenv
OKD_ACCESS_MODE=public
NEXT_PUBLIC_SUPABASE_URL=<existing Supabase URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<existing anon key>
OKD_STUDIO_ENABLED=true
OKD_STUDIO_BETA_USER_IDS=<invited Supabase user UUID>
OKD_ENGINE_URL=http://127.0.0.1:8000
OKD_ENGINE_SECRET=<local random secret of at least 32 characters>
```

Generate a local secret with `openssl rand -hex 32`. Use UUIDs, not email addresses; multiple UUIDs are comma-separated. The account must have an active profile. Do not pull production secrets merely to run locally.

From the root, run `bash dev-local.sh`. The launcher uses the existing virtual environment, reads the local shared secret, checks ports 8000 and 3000, starts Uvicorn on loopback and then Next.js. Open `/studio`; Ctrl+C stops the servers. Stop existing servers first if ports are occupied. Restart after environment changes.

### Local runtime compatibility contract

- `app/api/studio/[operation]/route.ts`: omit Google identity acquisition and its header only for development-mode HTTP loopback (`localhost` or `127.0.0.1`). Supabase, invitation, active profile, same-origin, shared secret and request bounds remain enforced. All other requests retain the existing fail-closed Cloud Run identity path.
- `services/progress/worker.py`: skip the Linux address-space limit (`RLIMIT_AS`) on macOS, where the configured limit raised `ValueError: current limit exceeds maximum limit`. Other resource limits, capacity and timeouts remain unchanged. macOS therefore lacks the worker's 2 GiB address-space cap; use trusted local test inputs. Linux production limits remain unchanged.
- `dev-local.sh`: root-level convenience launcher; no dependency installation or cloud deployment at startup.

Do not regress these local paths when modifying production OIDC or engine transport. Keep production authentication and resource limits intact. These corrections do not alter workbook semantics. Local end-to-end Create/download/Viewer acceptance must be recorded only after it is actually performed.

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
