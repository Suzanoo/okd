# After the Rain — landing implementation candidate

Authorized by PO after the four-concept exploration. Baseline:
`19e3fddbab41861bd17d36cebaf0a3fbc5d4f678`.

This supersedes the R4 Home composition only. The original
`public/images/Couple_sheltering4.png` is unchanged. Home now presents the Italian
heading “Quel che sarà, sarà”, three illustrated monkeys (mouth, eyes, ears),
and a minimal footer: © 2026 Muxen Train and the Linktree icon/name linking to
https://linktr.ee/muxentrain. There is no BOQ entry button or lower tool section.
Existing images remain in the repository, but only the original hero and new
monkey artwork appear on Home. The monkey artwork was generated for this design.

Home uses a fixed cinematic dark presentation regardless of workspace theme.
Workspace theme preference is preserved; its selector remains on workspace
pages and in the Home mobile drawer. Desktop entry points remain in the header.
The existing modal navigation, account conditions and shared session provider
are retained. Header styling is scoped to Home. No parser, calculations,
authorization guards, dependency versions or production settings change.

Typography uses Georgia with Times New Roman/serif fallback; exact glyph shapes
depend on the platform. This is an implementation of the accepted composition,
not pixel identity with the generated concept. Mobile layout stacks the heading
below the image's main subject. That layout still requires successful browser
verification: local Chromium attempts crashed or timed out before assertions.

## Verification

Run `pnpm install --frozen-lockfile --ignore-scripts`, `pnpm test`, `pnpm lint`.
Build public with `OKD_ACCESS_MODE=public NEXT_TELEMETRY_DISABLED=1 pnpm build`.
Then run `pnpm test:browser`. `TEST_CHROMIUM_PATH` may select an installed browser.
The new `tests/landing-browser.cjs` is included in the browser runner and covers
360/390/768/1440 widths, both theme preferences, content, footer, menu focus and
workspace navigation. Existing R4 Home assertions now reflect the approved
removal of tool cards; other regression assertions are retained.

Unit/security/session/theme/Report suites, lint and public/auth builds passed.
Authenticated anonymous HTTP smoke passed. Browser and visual acceptance are
NOT complete; do not treat this candidate as ready for integration or deployment.
See the separate delivery report for counts, commands and environment failures.
Work has performed no Git operations or deployment. Coordinator owns integration.
