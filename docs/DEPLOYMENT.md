# Deployment, access modes, and rollback

This is a **configuration and verification checklist**, not evidence that a particular Vercel deployment is currently healthy.

## Access mode

| `OKD_ACCESS_MODE` | Behavior |
| --- | --- |
| `public` | Anonymous Home, BOQ Viewer, Query, Progress Viewer, and Media; private login/admin/API routes denied. |
| `authenticated` | Supabase-backed authentication; active-user checks apply to workspaces. |
| missing | Defaults to `authenticated` (legacy-safe default). |
| any other value | Invalid; fails closed. |

Set this as a **server-side** environment variable; do not create a client-side or `NEXT_PUBLIC_` access-mode switch. Public mode requires no Supabase configuration. Authenticated mode needs its existing Supabase settings and additional live account/RLS verification before production use; see [R1](R1.md).

## Build and start

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm lint
OKD_ACCESS_MODE=public NEXT_TELEMETRY_DISABLED=1 pnpm build
OKD_ACCESS_MODE=public pnpm start
```

For hosted deployment, configure the selected access mode in the hosting environment and verify the resulting build. Do not assume a Git push is proof of deployment success.

## Post-deployment acceptance

1. Confirm the deployed revision/commit and the intended access mode.
2. Check anonymous navigation to `/`, `/boq`, `/query`, `/report`, and `/media` in public mode.
3. Confirm private `/admin`, `/login`, `/logout`, and `/api/admin/*` are inaccessible in public mode.
4. Check the After the Rain Home image, typography, responsive layout, and footer link on the deployed URL.
5. Load the synthetic examples and, where authorized, verify a recalculated real Progress Studio workbook in `/report` without exposing project data.
6. Confirm that browser-console/runtime errors and critical download/export paths are acceptable.

## Rollback

A code rollback and an access-mode rollback are different operations. For access-mode rollback, set `OKD_ACCESS_MODE=authenticated`, restore the existing Supabase configuration, rebuild, and verify live authentication and authorization before exposing the service. For a code rollback, use the hosting provider's verified previous deployment or an explicitly approved Git revision; verify its environment compatibility. Do not force-push or change production configuration without authorization.

## Boundaries

Historical local visual acceptance and a GitHub merge are not production acceptance. R1 security deferrals and resource constraints remain applicable; a documentation refresh does not resolve them. Never commit secrets, production tokens, or private workbook data.


PS-1 adds opt-in Closed Beta Progress Studio at `/studio`; `/report` is now Progress Viewer. Viewer uploads remain browser-local; Studio XML is temporarily processed server-side. See [PS-1](PS1.md) for access, runtime configuration, evidence and outstanding release gates.
