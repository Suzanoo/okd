# After the Rain — accepted landing experience

**Design:** Concept 02 — After the Rain. **Implementation baseline:** `19e3fddbab41861bd17d36cebaf0a3fbc5d4f678`. **Integrated:** [`36c8b3b85353b39bb569f641b097e83423e4a6c7`](https://github.com/Suzanoo/okd/commit/36c8b3b85353b39bb569f641b097e83423e4a6c7) on `main`, 22 November 2026.

## Accepted presentation

The landing replaces the earlier R4 Home **composition only**. It uses the preserved original `public/images/Couple_sheltering4.png`, the Italian heading **“Quel che sarà, sarà”**, and original three-monkey artwork (mouth, eyes, ears). The footer shows **© 2026 Muxen Train** and a Linktree icon/name linking to <https://linktr.ee/muxentrain>. The former Home BOQ action and lower tool-card sections are removed. Desktop workspace entry points remain in shared navigation; mobile navigation and account conditions remain. The Home uses a cinematic dark presentation independent of workspace theme preferences.

The original image is unchanged. Typography uses Georgia with serif fallbacks; rendering can vary by operating system. The implementation also removed seven superseded image assets and cleaned stale Home configuration references during local integration. These asset removals do not alter the accepted workbook contracts.

## Acceptance and verification ledger

| Check | Recorded outcome |
| --- | --- |
| Delivered ZIP integrity and implementation overlay | PASS, local Coordinator/PO workflow |
| `pnpm test` | PASS — 114 checks across six suites |
| `pnpm lint` | PASS — zero errors, one inherited warning |
| Public production build | PASS on the PO's Mac |
| Local visual review of the After the Rain landing | **PO PASS**, 22 November 2026 |
| Git integration | PASS — commit `36c8b3b` pushed to GitHub `main` |
| Automated browser suite | **Not established as PASS**; Work's Chromium environment failed before final assertions |
| Production deployment and production visual acceptance | **Not established by this record** |

The original Work handoff described an **implementation candidate** because browser automation was blocked. That wording was accurate at handoff but is superseded as an **integration status** by the later PO local acceptance and Git merge. It must not be misread as evidence that the automated browser suite passed or that production was accepted.

## Reproduce checks

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm lint
OKD_ACCESS_MODE=public NEXT_TELEMETRY_DISABLED=1 pnpm build
pnpm exec playwright install chromium
pnpm test:browser
```

The browser suite includes `tests/landing-browser.cjs` for viewport, theme, content, footer, navigation, and focus checks. Run it separately from builds. A successful run must be recorded independently; the original Work handoff could not complete it.

## Preserved contracts

No intentional changes to workbook parsing, BOQ/Query session behavior, Report calculations, authentication guards, dependencies, or deployment configuration. [R4](R4.md) remains the historical authority for Report/Media/Query feedback, but its old Home composition is superseded. [R3](R3.md) and [R3 Visual Closure](R3_VISUAL_CLOSURE.md) remain authoritative for shared navigation and workspace design.
