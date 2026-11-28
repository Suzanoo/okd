> PV-1 candidate supersedes the report/activity/KPI/navigation details below only within [PV-1](PV1.md). Historical verification remains historical.

# OKD architecture — current orientation

This is a navigational overview, not a replacement for the accepted detailed contracts in [R1](R1.md)–[R4](R4.md).

## Application surfaces

- `/` — After the Rain landing; `app/page.tsx`, `app/home.module.css`, and `config/site.config.ts` provide its presentation and background image.
- `/boq` — BOQ Viewer; WBS navigation, charts, and item details.
- `/query` — Query workspace; independently searches the selected sheet, not the current Viewer WBS scope.
- `/report` — Progress Studio workbook report, KPIs, charts, and activity table.
- `/media` — Media experience with external-provider fallback.
- `/login`, `/logout`, `/admin`, `/api/admin/*` — authenticated/private routes; denied in public mode.

## Runtime boundaries

- `app/layout.tsx` wraps routes in the shared Header, ThemeProvider, and BoqSessionProvider.
- `app/(workspace)/layout.tsx` requires an active user in authenticated mode; public mode bypasses that requirement.
- `config/access.config.ts` defines exact access modes and private-path matching; `middleware.ts` enforces public private-route denial and authenticated session handling.
- `app/_components/AppHeader.tsx` resolves server-side access/user state; the client header provides shared navigation and responsive behavior.
- The BOQ session is browser-tab-local, in memory, and shared across Viewer and Query. It is not a database or persistent upload store.
- Report parses its own workbook client-side. Its example workbook is loaded from `/data/example_progress.xlsx` initially; the user can select another local workbook.
- Theme preference may persist in browser storage under `okmd_theme_mode`; this does **not** store project workbook contents.

## Contract ownership

| Concern | Source of truth |
| --- | --- |
| Access modes and security deferrals | [R1](R1.md), `config/access.config.ts`, server guards |
| BOQ columns, row exclusions, amounts | [R1](R1.md), BOQ parser and tests |
| Viewer/Query identity, session, filters, exports | [R2](R2.md), session provider and Query implementation |
| Report sheet schema, formula caches, percentages | [R1](R1.md), Report parser/aggregation and tests |
| Navigation, theme, workspace presentation | [R3](R3.md), [R3 Visual Closure](R3_VISUAL_CLOSURE.md) |
| Report/Media recovery behavior | [R4](R4.md) |
| Current Home presentation | [After the Rain](LANDING_AFTER_THE_RAIN.md) |

## Out of scope for this overview

No claim is made here about live Supabase RLS, deployment health, external media playback, or physical-device compatibility. Consult verification evidence and the deployment guide before making those claims.


PS-1 adds opt-in Closed Beta Progress Studio at `/studio`; `/report` is now Progress Viewer. Viewer uploads remain browser-local; Studio XML is temporarily processed server-side. See [PS-1](PS1.md) for access, runtime configuration, evidence and outstanding release gates.
