> PV-1 candidate supersedes the report/activity/KPI/navigation details below only within [PV-1](PV1.md). Historical verification remains historical.

# PS-1 — Create Workbook engineering submission

Status: implementation candidate for Coordinator review and Product Owner acceptance. No deployment or Git write performed.

## Accepted authority and baselines

PO accepts INT-0 and authorizes PS-1 only, including necessary Viewer data handling. Baseline OKD main `911647dc629b1ae659f5c4d1b5bec63f7ce3be4b`. Engine pinned to Progress Studio `7325fedf3706c5f32e4a8280badaf3118c21e494`; wheel SHA256 `50e1a1196f9828295d30353004a4cabba9930a7341cff088931289342ba97250`.

The earlier Integration and INT-0 documents are carried forward unchanged as historical evidence. Their authorization restrictions and experimental limits describe their original milestones. This record supersedes them only for the newly authorized PS-1 scope. PS-2 remains future Progress Snapshot / Live Rebuild only; Payment and Earned Value Rebuild excluded. BS-0/BS-1 remain deferred.

## Delivered behavior

`/studio`: XML inspection, configuration, creation and explicit XLSX download. Equal / Duration / Amount; numeric XML field preview and validation; manual Amount placeholders; seven weekly cutoffs; auto/flat/front/back/bell distribution. Defaults Equal, Friday, auto. Milestones retain zero Progress Weight. No Payment generation or rebuild endpoints.

`/report` remains the compatible URL and is labeled Progress Viewer. The uploaded workbook's **progress** sheet supplies graph/KPI data; **progress_table** supplies activity rows. Existing Excel-saved formula caches and legacy validation remain supported.

Fresh Create adds `_OKD_Progress` numeric data using the pinned engine's existing cumulative-series calculation, plus `_OKD_Source` typed source records. This does not fabricate Excel formula caches or remove Desktop formulas. The fallback is used only when progress formula results are missing and all Main and progress_table source records still match. Any source mutation invalidates it. Normal Excel-saved progress values take priority. Blank Actual remains unavailable, not zero. The records are freshness checks, not cryptographic authenticity. Desktop remains required to rebuild edited workbooks; PS-1 does not implement rebuild.

## Architecture and access

Next UI → same-origin authenticated API proxy → private Python service → disposable subprocess with pinned engine. No database, queue, stored job, or object storage added. Python service is separately runnable; hosting is not provisioned. Bluebird remains a reference rather than an imposed architecture.

Studio defaults OFF. Enable with `OKD_STUDIO_ENABLED=true`; configure server-only comma-separated `OKD_STUDIO_BETA_USER_IDS`, `OKD_ENGINE_URL` (HTTPS), and matching `OKD_ENGINE_SECRET` (at least 32 characters). Existing Supabase public URL/anon key are required. Both page and API enforce verified user identity, explicit invitation and active profile. No automatic admin bypass. `/studio-access` supplies the dedicated sign-in path while existing public-mode `/login` restrictions remain. Existing public routes still bypass authentication. Requests require same Origin; engine credential never reaches the browser.

## Capacity recommendation and evidence

Closed Beta candidate bounds: 250 activities including milestones; 250 WBS; 1,096 days; 110,000 estimated Main cells and actual Main cells; XML/output each 4,000,000 bytes. Bounds apply together, not independently. Estimate `(2*(activities+WBS)+30)*(ceil(days/7)+40)`. One active operation per Python process; busy requests return retry guidance. Worker wall limit 270 seconds, 2 GiB virtual address space, 128 MiB per output file; Next proxy 285 seconds and function duration 300 seconds. Complex schedules can fail below dimension limits; no partial workbook is published.

Measured Linux single runs (synthetic P6, one WBS; some tests overlapped, not an isolated SLA):

| Activities incl milestone | Span | Main | Worker seconds | Peak RSS MiB | XLSX bytes |
|---|---|---|---:|---:|---:|
|100|727 days|214 × 133|37.804|120.496|938,964|
|250|1,091 days|514 × 185|227.886|310.703|2,910,849|

500-activity exploratory run has no retained completion; no capacity claim is made for it. Increasing the old INT-0 100-activity limit is supported by these observations, but not every WBS/option combination or real construction file has been benchmarked. Main's former experimental 600×200 rebuild constraint is not a PS-1 product limit.

Vercel official limitations checked 2026-11-25: https://vercel.com/docs/functions/limitations . The implementation uses bounded payloads and a 300-second Next maximum; actual account settings, proxy duration, cold starts and remote service connectivity remain release gates. The Python container is a deployment candidate, not a deployed service or measured cloud guarantee.

## Local compatibility follow-up

The later Cloud Run OIDC integration requires Google identity for non-local requests. The local development correction preserves shared-secret transport for development-only HTTP loopback, without relaxing production authentication. The macOS worker correction skips only `RLIMIT_AS` on Darwin; Linux resource limits remain unchanged. See [Local Progress Studio](DEVELOPMENT.md#local-progress-studio) for current setup, launcher and compatibility boundaries. The original PS-1 evidence below remains historical; this note does not claim new end-to-end acceptance.

## Runtime and privacy operations

From `services/progress`, install `python -m pip install -r requirements.txt` into a Python 3.12 environment. `python -m uvicorn app:app --host 127.0.0.1 --port 8000 --workers 1 --no-access-log`. Local development may use HTTP loopback only; production proxy requires HTTPS. Dockerfile pins the engine wheel digest and Python dependencies through constraints.txt.

For hosting, require a read-only root filesystem, ephemeral /tmp tmpfs (at least 512 MiB), no persistent project mounts, one worker process per replica, at least 3 GiB host/container memory, TLS and private/restricted engine ingress. Do not log request bodies, options, generated workbook bytes or bearer secrets. Configure upstream timeouts above the worker/proxy deadlines. TempDirectory cleanup occurs before successful response and on handled error/timeout. Abrupt process/host termination relies on ephemeral storage teardown; validate this on the chosen host. Browser cancellation can leave processing running until the bounded worker deadline. Download bytes remain in browser memory until replacement/unmount; no localStorage or project persistence.

## Verification and release gates

See package evidence logs for exact executions. Python suite covers both dialects, options, snapshot preservation, invalid XML/DTD/formula-like XML rejection, limits, HTTP auth, busy, timeout, output cap and cleanup. Legacy parser checks cover cached formula results, missing caches, stale tables and blank-vs-zero Actual. PS-1 parser tests exercise fresh output, edited source rejection, preserved formula caches and Excel-saved progress priority. Access tests use isolated authentication dependencies, not real Supabase sessions.

Carry forward INT-0 12 Create parity checks, 10 runtime checks, 4 rebuild evidence checks and 252 focused upstream checks as historical evidence, not freshly rerun claims. Original failed/setup logs remain in the prior package.

Before enabling Beta: Coordinator reviews complete changed files and pinned vendor provenance; verify real Supabase invitation/revocation/inactive-account/RLS behavior; test actual hosting duration, memory, concurrency, payloads, TLS, secrets and termination cleanup; PO checks real P6/MSP files and all required options; open XLSX in native Excel (no repair, options, protection, charts, source values); upload fresh Create directly into Viewer and upload supported Excel-saved historical workbooks; check public pages in the intended environment. No actual cloud deployment, real-account acceptance or native Excel verification is claimed. No PS-2 or BOQ implementation authorized by this submission.

## Reproduction commands

At OKD root with locked Node dependencies installed:

```sh
npm test
node tests/ps1-access.cjs
npx tsc --noEmit
npm run build
npm run lint
python -m pytest tests/ps1 -q
node tests/ps1-snapshot.cjs /absolute/path/to/fresh-created.xlsx
```

Python tests require `pytest` and `httpx` in addition to service requirements. For service install, change into services/progress first because its wheel/constraint paths are relative to that directory. Run the browser harness only in a disposable source copy: `PS1_PYTHON=/absolute/venv/bin/python PS1_XML=/absolute/synthetic.xml TEST_CHROMIUM_PATH=/absolute/chromium node tests/ps1-browser.cjs`. The harness temporarily creates `/ps1-local-test`, mounts the actual client component, and forwards intercepted API requests to the real local Python engine with a synthetic secret. It removes that test route in finally. Do not build/deploy while this harness runs. This is UI/engine evidence, not live Supabase authorization evidence. Existing public browser suites use `npm run test:browser` against a completed production build.

## Final local verification record

19 Python checks passed; existing Node suites: 114 checks passed; PS-1 access/transport checks passed; fresh XLSX parser tests passed at 100 and 250 activities including mutation rejection and Excel-saved progress priority. Local Chromium UI harness passed Create/download/direct Viewer upload and malformed XML recovery, with no reported client errors or mobile/desktop overflow. Clean build and TypeScript passed after clearing generated development-only harness types.

Global lint is not green: the unchanged `app/(protected)/admin/ConfirmDialog.tsx` has an existing set-state-in-effect error. There are also three warnings (existing unused props and two explicit Studio full-page navigation warnings). Historical CommonJS proof scripts are covered by the existing verification-script lint exception. Initial harness selector/setup failures and corrected-run logs are retained, as are exploratory logs. Native Excel, real Supabase and production host acceptance remain outstanding.

All six existing public browser suites also passed; see `evidence/public-browser-clean.log` in the delivery package. The short Studio Beta navigation label was reduced after the run; this copy-only adjustment does not change route/access behavior.
