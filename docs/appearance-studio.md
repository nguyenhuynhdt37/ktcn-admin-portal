# Appearance Studio — 2026-12-07

The holiday tab provides a four-theme library, VI/EN preview,
mobile/desktop composition, pause/replay, scheduling and greeting controls. The public
greeting is a single compact scrolling line combining title and message, with themed logo/background
decoration (snowflakes, blossoms or stars). Original
local SVG artwork is included in both applications; no third-party image requests
or uploaded markup are required. The admin preview is an illustration, not an iframe
of the full public website; changes are only persisted by the existing save action.

## Custom logo decorations
In the holiday tab, choose a theme and use **Tải ảnh trang trí** in **Ảnh trang trí góc logo**.
The existing media uploader accepts images up to 10 MB; transparent PNG is recommended.
Each theme retains its own image. Use **Dùng mặc định** to clear the selected theme's
custom image, then **Lưu cấu hình** to apply it. The main school logo is unaffected.
Admin preview updates before save. Public custom ornaments preload before replacing
built-ins, and fall back to built-ins if the image cannot load. Dismissing an effect
removes its custom CSS decoration too.

The optional `special_effect.logo_decorations` map has only `tet`, `noel`,
`teachers_day`, `celebration` keys, with raw media object keys or null values. Backend
and clients reject URLs, controls, traversal and CSS syntax. A full map replaces the
map, `{}` clears all, and omission by an older client preserves stored images.
Settings remain in the existing JSON column; no migration is required.

## Behavior and boundaries
- Keep off/manual/scheduled API values. A scheduled campaign needs at least one real
  ISO calendar date or automatic holiday detection. Dates use Vietnam time.
- Automatic holidays use their own greetings, including after an old campaign ends.
- Public effects honor reduced-motion; animations pause while the tab is hidden.
  Visitors can dismiss effects; dismissal is scoped to day and campaign content. The greeting
  scrolls continuously, pauses on hover/focus, and stays static with reduced motion.
  The public strip has one discreet close button; pause/replay remains in the admin preview.
- Holiday particles are bounded (Noel: 28 subtle / 40 normal; other themes: 14 / 24),
  silent and pointer-transparent. Small screens show at most 18 particles. Noel has
  a local SVG Christmas tree at the upper corner of the emblem, animated lights and more visible snow.
  Logo ornaments are hidden from assistive technology. The greeting combines title and message in one scrolling line; reduced motion
  keeps one static, wrapping copy. Noel uses a tree badge icon.
- Contact blocks in the Header/Footer inspector show current values from the shared
  settings form, including unsaved edits. Available items show their values; blank
  values explain that they will not appear on the website. Address follows preview locale.
- The public Header includes an accessible Admin sign-in link, visible on mobile.
  NEXT_PUBLIC_SITE_URL selects the production CMS only for ktcn.itup.io.vn;
  test/local/unknown origins use the test CMS. It opens a separate tab.
- Header/Footer palettes support Vietnamese searches without diacritics. Device,
  language and mode radio controls support arrows/Home/End. A bounded hello/ready
  handshake recovers missed startup messages without wildcard origins or changing CSP.
- A blocked preview offers retry and a separate website tab. Cross-origin embedding
  restrictions must be investigated in deployment; do not weaken them to make preview work.
- Update cross-spawn/minimatch; migrate website Zod and resolver to patched compatible
  versions. Preserve the existing UTF-16 layout contract after the migration.

## Verified
- Admin: all 52 Node tests pass; appearance TypeScript check and changed-file ESLint
  pass; production build passes.
- Website: all 77 Node tests pass, including live route/redirect smoke tests against
  local Next.js; TypeScript, changed-file ESLint and production build pass.
- Backend: 453 selected builder/schema/sanitizer tests pass, including HTTP 422 checks
  against the actual settings router without connecting to a database.
- Backend offline security suite: 220 tests pass with --confcutdir=tests/security.
- pnpm audit: zero advisories in both applications after lockfile updates.
- Browser: verified compact greeting, logo decoration, snow/blossom particles, marquee hover/focus,
  dismissal cleanup and theme changes. Long greeting text does not cause horizontal
  overflow at 320/768/1024/1440px. Admin contact inspector shows the public phone/email
  values and reordering retains each value. Local test harnesses are excluded.
- Live TEST API: all six faculty accounts and the school collaborator logged in,
  created/edited/read their own articles, published via PUT, unpublished and deleted
  test articles. Cross-scope reads returned 403, sanitizer removed scripts, all seven
  articles were cleaned up (204). Both submitted articles and real private drafts (is_draft true) were tested.
  Foreign reads and writes returned 403. Backend private-draft regressions cover
  access by a different author in the same department as well.
- Claude Code performed an independent read-only review. Findings about temporary
  routes, greeting overflow, accessible logo ornaments and preview parity were addressed.

## Existing limitations
Admin full-project TypeScript still reports 79 errors outside the changed appearance
and editor files. The scoped appearance check is clean. Do not treat the Vite build
as a full-project typecheck. Existing production bundle size warnings remain.
Automatic lunar New Year windows are currently listed through 2030; later campaigns
can use explicit dates. Pushing dev triggers deployment to TEST; main is reserved for production.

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
