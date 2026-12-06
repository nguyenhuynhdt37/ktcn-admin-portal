# Appearance Studio — 2026-12-07

The holiday tab now provides an illustrated four-theme library, VI/EN preview,
mobile/desktop composition, pause/replay, scheduling and greeting controls. Original
local SVG artwork is included in both applications; no third-party image requests
or uploaded markup are required. The admin preview is an illustration, not an iframe
of the full public website; changes are only persisted by the existing save action.

## Behavior and boundaries
- Keep off/manual/scheduled API values. A scheduled campaign needs at least one real
  ISO calendar date or automatic holiday detection. Dates use Vietnam time.
- Automatic holidays use their own greetings, including after an old campaign ends.
- Public effects honor reduced-motion; animations pause while the tab is hidden.
  Visitors can pause or dismiss; dismissal is scoped to day and campaign content.
- Fireworks load lazily, have no sound, stop after the opening sequence and clean up.
  Failed animation imports do not break the page. Artwork has empty alt text and
  decorative layers do not intercept pointer events.
- Header/Footer palettes support Vietnamese searches without diacritics. Device,
  language and mode radio controls support arrows/Home/End. A bounded hello/ready
  handshake recovers missed startup messages without wildcard origins or changing CSP.
- A blocked preview offers retry and a separate website tab. Cross-origin embedding
  restrictions must be investigated in deployment; do not weaken them to make preview work.
- Update cross-spawn/minimatch; migrate website Zod and resolver to patched compatible
  versions. Preserve the existing UTF-16 layout contract after the migration.

## Verified
- Admin: all 50 Node tests pass; appearance TypeScript check and changed-file ESLint
  pass; production build passes.
- Website: all 71 Node tests pass, including live route/redirect smoke tests against
  local Next.js; TypeScript, changed-file ESLint and production build pass.
- Backend: 453 selected builder/schema/sanitizer tests pass, including HTTP 422 checks
  against the actual settings router without connecting to a database.
- Backend offline security suite: 152 tests pass with --confcutdir=tests/security.
- pnpm audit: zero advisories in both applications after lockfile updates.
- Browser: inspected illustrated studio at desktop and 390px (no horizontal overflow),
  theme selection, English preview and pause; public illustration loads and pause/dismiss
  work. Header and Footer iframe previews connect locally, selecting a block opens the
  inspector, and Footer English at 390px renders successfully. No remote save/publish.

## Existing limitations
Admin full-project TypeScript still reports 79 errors outside the changed appearance
and editor files. The scoped appearance check is clean. Do not treat the Vite build
as a full-project typecheck. Existing production bundle size warnings remain.
Automatic lunar New Year windows are currently listed through 2030; later campaigns
can use explicit dates. No server deployment is included in this change.

## Commands
Admin: `node --experimental-strip-types --test tests/*.test.mjs`,
`pnpm exec tsc -p tests/tsconfig.appearance.json --pretty false`, `pnpm build`, `pnpm audit`.
Website: same Node command, `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm audit`.
Set KTCN_TEST_SITE_ORIGIN and KTCN_TEST_ARTICLE_SLUG to include route smoke tests.
Backend: `.venv/Scripts/python.exe -m pytest tests/unit/test_holiday_schedule.py
 tests/unit/test_chrome_builder.py tests/unit/test_footer_builder.py
 tests/unit/test_html_sanitizer.py tests/test_article_html_schema.py -o addopts='' -q`.
Security: `.venv/Scripts/python.exe -m pytest --confcutdir=tests/security tests/security
 -o addopts='' -q`.

Local review scaffolding and configuration are ignored and are not included in commits.
The existing modification to database/scripts/generate_users_seed.py is unrelated.
