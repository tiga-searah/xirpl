# Changelog — Web

All notable changes to `@xirpl/web` are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [3.1.0] - 2027-01-01

### Added
- Meta and Open Graph tags across all 32 routes via reusable `Seo.svelte` component and 1200×630 `static/og-image.jpg`.
- Site-wide theme color, `og:site_name`, `og:locale` (`id_ID`), and `twitter:card` defaults in root layout.
- `off` streak state (muted gray flame when today is not checked in yet and streak count > 0) alongside `lit`, `frozen`, and `lost`.
- `BazaarIllustration.svelte` SVG illustration matching the treasury quick-link cards.

### Changed
- Redesigned `/activities` with Kas-style `elevation-2` gradient button cards.
- Updated `TopBarStreakPill`, `JournalCalendarPanel`, `JournalStatsCard`, and `CheckinCard` to reflect the 4-state streak model (checking in today immediately lights the streak back up, even if a freeze was used).

## [3.0.0] - 2026-12-31

### Added
- Rewritten web app on SvelteKit 5 + `@sveltejs/adapter-bun` + Tailwind CSS v4 + `shadcn-svelte` + Eden Treaty (replacing Next.js 16 / React 19).
- Merged legacy `apps/admin` into `apps/web` behind RBAC permission guards (`/settings/permissions`, `/settings/holidays`, treasury/announcement/schedule management).
- Public guest pages (`/`, `/schedules`, `/albums`, `/members`, `/privacy`, `/terms`) with top-bar shell, mobile top sheet, and SSR cookie session check.
- Account settings (`/settings/account`) for username changes, optional password sign-in, Google OAuth linking, and optional Google Classroom connect/disconnect with 404 invite link handling.
- Profile settings (`/settings/profile`) with freeform profile color, avatar, banner, and unlockable frame/banner/title decorations.
- Multi-account switcher with auto-switch on logout and logout confirmation toast.
- Inline auto-expanding extra worship list in habit journals (up to 20 entries).
- Printable habit journal summary (`/journals/habit/summary/print`) replacing server-side PDF exports.
- One-click error reporting (`ErrorReportButton` and `toastError`) wired into error pages and ambiguous upload/save failures.
- Multi-stage Alpine Bun Dockerfile (reads version from `package.json` via Vite `define`).

### Removed
- Removed Next.js 16, React 19, Recharts, `motion`, and standalone `apps/admin` app.
- Removed unused `color` decoration picker/theme experiment.
