# XI RPL Class Management System

Web and mobile platform for students and teachers of **XI RPL** (SMK N 1 Kandeman). It handles daily attendance, habit journals, assignments synced from Google Classroom, announcements, class treasury, schedules, photo albums, and gamification in one place.

All dates, deadlines, reset windows, and timestamps use **WIB (`Asia/Jakarta`, UTC+7)**.

## Features

- **Auth & RBAC:** Login-only accounts provisioned by admins, Google OAuth (PKCE `S256`) with AES-256-GCM encrypted tokens, email/username fallback, soft-delete blocking, and per-user permission scopes across `student`, `teacher`, and `admin` roles.
- **Check-ins & streaks:** Weekday (*Kehadiran*) and weekend/holiday (*Bangun Pagi*) windows, Indonesian national holiday sync, monthly Streak Freeze refills (2 per month), and push reminders 15 minutes before the late cutoff.
- **Daily habit journals:** Four scored modules (Attendance, Voluntary Worship, Exercise, Study) toward a 100-point daily target, a `03:00 WIB` next-day edit lock, privacy-aware peer summaries, XLSX export, and print-ready PDF views.
- **Assignments:** Internal class tasks plus one-way, read-only Google Classroom sync with selective import and automatic completion and XP updates.
- **Announcements:** Best-effort FCM push and Resend email delivery, evening-before reminders (`19:00 WIB`), personal checklists, and event RSVPs (*Ikut*).
- **Class treasury (*Kas Kelas*):** Public ledger with FIFO weekly dues allocation, credit balance tracking, per-week due date overrides, XP rewards, and XLSX/PDF exports.
- **Gamification & profiles:** Discord-inspired profiles with avatar frames, banners, accent colors, 14 equippable titles, featured badges, and a 3x3 achievements grid. Includes XP logs, cosmetic badges, tiered achievements, adaptive daily and weekly quests, multiplier events, and archived monthly leaderboards across 4 categories.
- **Activities, albums & schedules:** Seasonal class activities (starting with Bazaar Orders), shared RustFS photo and video albums, and public lesson and duty schedules accessible without login.

## Surfaces

| Path | Stack | Purpose |
| --- | --- | --- |
| `apps/web` | SvelteKit 3, Svelte 5, Tailwind CSS v4, `shadcn-svelte` | Main web app (Indonesian UI) |
| `apps/api` | ElysiaJS v2, Bun, Drizzle ORM, PostgreSQL | REST API, RBAC, cron jobs, XLSX exports, Eden Treaty types |
| `apps/mobile` | Flutter, Niku | Android and iOS app with push notifications |
| `services/checkins` | ESP32 RFID (PlatformIO) | Planned physical RFID check-in service |

## Tech stack

- **Runtime & monorepo:** Bun, Turborepo
- **Frontend:** SvelteKit 3, Svelte 5 (runes), Tailwind CSS v4, `shadcn-svelte`, `@tabler/icons-svelte-runes`, `layerchart`, `mode-watcher`, `svelte-sonner`
- **Backend:** ElysiaJS v2, Eden Treaty, Drizzle ORM, PostgreSQL
- **Storage & messaging:** RustFS (S3 presigned uploads), Firebase Cloud Messaging (HTTP v1), Resend
- **Quality:** TypeScript, Biome, Bun Test, Vitest, Playwright

## Repository layout

```text
xirpl/
├── apps/
│   ├── api/            # ElysiaJS v2 API, Drizzle schema, gamification, cron jobs
│   ├── web/            # SvelteKit 3 + Svelte 5 web app
│   └── mobile/         # Flutter mobile app
├── services/
│   └── checkins/       # ESP32 RFID check-in service (PlatformIO)
└── docs/
    ├── plan/           # Alignment plans
    └── specs/          # Technical specifications
```

## Specifications

- [`docs/specs/core.md`](docs/specs/core.md): Core features, domain rules, scoring, and gamification
- [`docs/specs/api.md`](docs/specs/api.md): REST endpoints, auth macros, and background jobs
- [`docs/specs/database.md`](docs/specs/database.md): PostgreSQL enums, Drizzle schemas, and indexes
- [`docs/specs/frontend-web.md`](docs/specs/frontend-web.md): Web design system, route map, and state architecture
