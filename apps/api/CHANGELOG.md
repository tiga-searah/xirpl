# Changelog — API

All notable changes to `@xirpl/api` are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [3.2.0] - 2027-01-01

### Added
- Added `users.sessions.manage` permission scope (default `admin` only).
- Added admin session management endpoints: `GET /users/:id/sessions`, `DELETE /users/:id/sessions/:sessionId`, and `DELETE /users/:id/sessions`.
- Automatic bottom-up wildcard permission compaction inside `Users.setPermission()` (collapses full subscope and parent scope overrides into `<prefix>.*` and removes overrides matching role defaults).
- Unit tests for `compactPermissionOverrides` (`apps/api/tests/utils/permissions.test.ts`).

### Fixed
- Renamed leftover OpenAPI `Assignments` tag to `Works` with updated description.

## [3.1.0] - 2027-01-01

### Added
- Carry `frozen` streak state into the next day before cutoff when the previous day was settled via freeze without a check-in (`evaluateDailyStreakSettlement`).
- Unit tests covering frozen carryover across midnight and next-day `none` state after a late check-in.

### Changed
- Replaced the database-backed `activities` table with the hardcoded `CLASS_ACTIVITIES` catalog (`apps/api/src/lib/constants.ts`).
- Removed `POST /activities`, `PATCH /activities/:slug/status`, and `activityId` from bazaar order responses.
- Updated `migrate-v2-to-v3.ts` and `docs/specs/database.md` to match the new schema.

### Removed
- Dropped the `activities` table, `activity_status` enum, and `bazaar_orders.activity_id` foreign key (migration `20261231114248_swift_odin`).

## [3.0.0] - 2026-12-31

### Added
- Rebuilt backend on ElysiaJS v2 (`2.0.0-rc`) with Bun `1.5.0`, Drizzle ORM (PostgreSQL) moved from `packages/db` into `apps/api/src/lib/db/`, and Eden Treaty end-to-end typing.
- New modules: `albums`, `announcements`, `events` (bonus multipliers for points + XP), `gamification` (XP logs, achievements, badges, profile decorations, streak freezes, monthly leaderboard archive), `holidays`, `schedules`, `treasury` (kas, matrix, ledger, dues/tunggakan), and `works` (optional role-scoped Google Classroom sync).
- Custom `HttpOnly` cookie auth with multi-account session vault, password/Google OAuth account management, and granular RBAC permissions.
- Notifications via Resend email (dark-mode branded templates, `EMAIL_OVERRIDE_TO` dev guard) and Firebase Cloud Messaging (FCM).
- Native `Bun.cron` scheduler (6 jobs: weekday/weekend check-in reminders, announcement reminders, daily journal reminder, monthly leaderboard archive + freeze refill, storage orphan sweep).
- Presigned RustFS storage (`public/` and `private/journal_proof/<userId>/<uuidv7>.<ext>`).
- Detailed error handling (`422` field maps, `requestId`, dev stack traces, prod-safe payloads) and `POST /error-reports` admin email reporting.
- Multi-stage Alpine Docker builds, standalone `migrate.ts` entrypoint, bundled production seeder, and v2-to-v3 data migration & leaderboard snapshot backfill scripts (44 pinned legacy user UUIDs).

### Changed
- Renamed `checkins.type` values: `school` → `attendance`, `morning` → `early_wake`.
- Normalized habit journal worship flags into `journal_worship_entries` and split exercise/study into `journal_exercise_entries` and `journal_study_entries`.
- Removed `/api` route prefix for path-stripped reverse-proxy routing.
- Set OpenAPI server URL from `API_URL`.

### Removed
- Removed `@elysia/bearer`, `better-elysia-oauth2`, `web-push`, `services/ocr`, `calendar` (replaced by `holidays` + `schedules`), standalone `iot` module, and server-side `pdfkit`/`sharp` report generation.
- Removed `color` decoration type and unused color rewards.
