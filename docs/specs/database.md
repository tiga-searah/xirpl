# Database & ORM Specification (`database.md`)

## 1. Conventions, Structure, & Drizzle Guidelines

### Stack & General Conventions

- **Database:** PostgreSQL
- **ORM:** Drizzle ORM (`drizzle-kit` via `bun db <command>`)
- **Style Skills:** Follow `drizzle-style` (targeting `drizzle-orm@rc`, `snakeCase.table`, inline single-column constraints, `defineRelations`, `drizzle-orm/typebox`) paired with `ts-style`.
- **Timezone:** Store all timestamps as `timestamptz` (UTC internally). All business-day calculations, deadlines, lock windows (`03:00 WIB`), and monthly resets evaluate in **WIB (`UTC+7`)**.
- **Primary Keys:** `uuid` with `defaultRandom()` (except singleton config tables such as `treasury_settings`).
- **Hardcoded Catalogs:** Permissions, badges, achievements, quests, and profile decorations are **hardcoded in TypeScript** alongside their trigger logic. The database stores only **user state and progress** referenced by `slug` / `scope`.
- **Cascades:** Use `ON DELETE CASCADE` for user-owned state tables and child entries; use `ON DELETE SET NULL` for audit references (`created_by`, `recorded_by`).

### Folder Structure (`apps/api/src/lib/db/`)

```
apps/api/src/lib/db/
├── schema/         # Drizzle table & enum definitions, split by domain (enums.ts, auth.ts, users.ts, etc.)
├── relations.ts    # Table relations using defineRelations
├── index.ts        # Drizzle entry point (exports db)
└── types.ts        # Inferred types & TypeBox schemas via drizzle-orm/typebox (for Elysia)

```

### Schema Writing Guidelines

- **Naming & Casing:** Define TypeScript properties in `camelCase` and declare tables with `snakeCase.table(...)` from `drizzle-orm/pg-core` so properties map automatically to `snake_case` columns in PostgreSQL:
```ts
import {
	snakeCase as pg,
	pgEnum,
	text,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';

export const users = pg.table('users', {
	id: uuid().defaultRandom().primaryKey(),
	fullName: text().notNull(), // -> full_name in DB
	createdAt: timestamp().defaultNow().notNull(), // -> created_at in DB
});
```

- **Constraints:** Prefer **inline column modifiers** for single-column constraints (e.g., `userId: uuid().unique().notNull()`). Use table-level callbacks only for **composite** keys/uniques (e.g., `(userId, date)`) or **partial unique indexes** (e.g., `WHERE is_equipped = true`).
- **Validation Reuse:** Export TypeBox schemas from `types.ts` using `drizzle-orm/typebox` so Elysia routes reuse database schemas instead of redefining them manually. Follow `elysia-v2-style` when consuming them in `apps/api/src/routes/<feature>/model.ts`.

---

## 2. PostgreSQL Enums

- `user_role`: `'student' | 'teacher' | 'admin'`
- `user_gender`: `'male' | 'female'`
- `holiday_source`: `'api' | 'manual'`
- `checkin_mode`: `'attendance' | 'early_wake'`
- `checkin_method`: `'app' | 'rfid'`
- `journal_type`: `'habit' | 'ramadan'`
- `exercise_intensity`: `'light' | 'medium' | 'heavy'`
- `assignment_source`: `'internal' | 'classroom'`
- `submission_status`: `'pending' | 'done'`
- `treasury_tx_type`: `'income' | 'expense'`
- `due_status`: `'unpaid' | 'partial' | 'paid'`
- `decoration_type`: `'frame' | 'banner' | 'title' | 'color'`
- `quest_status`: `'active' | 'completed' | 'expired'`
- `leaderboard_category`: `'xp' | 'assignments' | 'journal' | 'streaks'`
- `activity_status`: `'active' | 'archived'`
- `push_platform`: `'android' | 'ios'`
- `notification_type`: `'announcement' | 'announcement_reminder' | 'checkin_reminder' | 'journal_reminder' | 'badge_awarded'`
- `media_type`: `'image' | 'video'`
- `day_of_week`: `'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'`
- `schedule_slot_type`: `'lesson' | 'break' | 'activity'`

---

## 3. Schema Definitions

### Auth, Users, & Permissions

#### `users`

Core user account, profile, and aggregate gamification stats.

- `id` `uuid PK`
- `email` `text UNIQUE NOT NULL`
- `username` `text UNIQUE NOT NULL`
- `display_name` `text NOT NULL` _(real name; immutable by user)_
- `nis` `text UNIQUE NULL` _(student ID display metadata; routes still use UUID `:id` or `:username`)_
- `password_hash` `text NULL` _(optional for Google OAuth-only users)_
- `role` `user_role NOT NULL DEFAULT 'student'`
- `gender` `user_gender NULL`
- `avatar_url` `text NULL`
- `bio` `text NULL`
- `profile_color` `text NULL`
- `xp` `integer NOT NULL DEFAULT 0` _(all-time total XP)_
- `streak_count` `integer NOT NULL DEFAULT 0`
- `streak_updated_at` `timestamptz NULL` _(tie-breaker for Streaks leaderboard)_
- `streak_freezes` `integer NOT NULL DEFAULT 2` _(monthly refill + quest rewards)_
- `last_classroom_sync_at` `timestamptz NULL` _(1 min per-user cooldown)_
- `last_seen_at` `timestamptz NULL` _(updated on sign-in, refresh, and throttled `60s` on authenticated requests)_
- `last_signed_in_at` `timestamptz NULL` _(updated on password or Google OAuth sign-in)_
- `rfid_uid` `text UNIQUE NULL` _(reserved for ESP32 RFID check-in)_
- `deleted_at` `timestamptz NULL` _(when non-null, soft-deletes user and blocks sign-in, OAuth, refresh, and session resolution; `null` = active)_
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`

#### `user_settings`

Per-user notification delivery preferences. Row created lazily on first `PATCH`; missing row implies all toggles `true`. Muting push/email never suppresses in-app `notifications` inbox rows.

- `user_id` `uuid PK FK -> users.id (CASCADE)`
- `push_checkin_reminder` `boolean NOT NULL DEFAULT true`
- `push_journal_reminder` `boolean NOT NULL DEFAULT true`
- `push_announcements` `boolean NOT NULL DEFAULT true`
- `email_announcements` `boolean NOT NULL DEFAULT true`
- `push_awards` `boolean NOT NULL DEFAULT true`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`

#### `user_permissions`

Extra granular permission scopes assigned on top of default role scopes.

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `scope` `text NOT NULL` _(e.g. `assignments.create`, `journals.others.view`, `gamification.others.*`)_
- `allowed` `boolean NOT NULL DEFAULT true`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **Unique:** `(user_id, scope)`

#### `oauth_accounts`

Stores per-user Google OAuth tokens for login and Google Classroom sync.

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `provider` `text NOT NULL` _(`'google'`)_
- `provider_account_id` `text NOT NULL`
- `access_token` `text NOT NULL` _(AES-256-GCM encrypted at rest via `TOKEN_ENCRYPTION_KEY`)_
- `refresh_token` `text NULL` _(AES-256-GCM encrypted at rest; preserved on re-auth when Google omits it)_
- `expires_at` `timestamptz NULL`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`
- **Unique:** `(provider, provider_account_id)`

#### `sessions`

Tracks active login sessions, refresh token rotation, and device metadata.

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `refresh_token_hash` `text UNIQUE NOT NULL` _(HMAC-SHA256 hex digest using `HASH_SECRET`)_
- `ip` `text NULL`
- `user_agent` `text NULL`
- `expires_at` `timestamptz NOT NULL` _(30-day sliding expiry, set to `now + 30d` on issue and refresh)_
- `refreshed_at` `timestamptz NULL` _(set when tokens rotate via `/api/auth/refresh`)_
- `revoked_at` `timestamptz NULL`
- `last_used_at` `timestamptz NULL` _(updated on session issue and refresh)_
- `created_at` `timestamptz NOT NULL DEFAULT now()`

---

### Check-ins & Holidays

#### `holidays`

- `id` `uuid PK`
- `date` `date UNIQUE NOT NULL`
- `name` `text NOT NULL`
- `source` `holiday_source NOT NULL DEFAULT 'manual'`
- `created_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`

#### `checkins`

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `date` `date NOT NULL` _(WIB date)_
- `mode` `checkin_mode NOT NULL`
- `method` `checkin_method NOT NULL DEFAULT 'app'`
- `checked_in_at` `timestamptz NOT NULL`
- `is_late` `boolean NOT NULL DEFAULT false`
- `points` `integer NOT NULL DEFAULT 0`
- `xp_earned` `integer NOT NULL DEFAULT 0`
- `freeze_used` `boolean NOT NULL DEFAULT false` _(true when lazy reconciliation consumed freezes covering missed days before this check-in)_
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **Unique:** `(user_id, date)`
- _(Check-in only — no `checked_out_at` column.)_

---

### Daily Journals

#### `journals`

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `date` `date NOT NULL` _(WIB date; locked read-only at 03:00 WIB next day)_
- `type` `journal_type NOT NULL DEFAULT 'habit'`
- `checkin_id` `uuid NULL FK -> checkins.id (SET NULL)`
- `checkin_points` `integer NOT NULL DEFAULT 0`
- `total_points` `integer NOT NULL DEFAULT 0`
- `xp_earned` `integer NOT NULL DEFAULT 0`
- `multiplier` `numeric(4,2) NOT NULL DEFAULT 1.00` _(defaults to `1.00` until Events API is implemented)_
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`
- **Unique:** `(user_id, date, type)`

#### `journal_worship_entries`

- `id` `uuid PK`
- `journal_id` `uuid NOT NULL FK -> journals.id (CASCADE)`
- `name` `text NOT NULL`
- `is_core` `boolean NOT NULL DEFAULT false`
- `completed` `boolean NOT NULL DEFAULT false`
- `points` `integer NOT NULL DEFAULT 0`

#### `journal_exercise_entries`

- `id` `uuid PK`
- `journal_id` `uuid UNIQUE NOT NULL FK -> journals.id (CASCADE)`
- `performed` `boolean NOT NULL`
- `skip_reason` `text NULL`
- `exercise_type` `text NULL`
- `intensity` `exercise_intensity NULL`
- `duration_minutes` `integer NULL`
- `proof_url` `text NULL`
- `points` `integer NOT NULL DEFAULT 0`

#### `journal_study_entries`

- `id` `uuid PK`
- `journal_id` `uuid UNIQUE NOT NULL FK -> journals.id (CASCADE)`
- `performed` `boolean NOT NULL`
- `skip_reason` `text NULL`
- `topic` `text NULL`
- `media` `text NULL`
- `duration_minutes` `integer NULL`
- `start_proof_url` `text NULL`
- `finish_proof_url` `text NULL`
- `points` `integer NOT NULL DEFAULT 0`

---

### Assignments & Announcements

#### `assignments`

- `id` `uuid PK`
- `title` `text NOT NULL`
- `description` `text NULL`
- `topic` `text NULL`
- `max_points` `integer NULL` _(NULL = ungraded)_
- `deadline` `timestamptz NULL`
- `source` `assignment_source NOT NULL DEFAULT 'internal'`
- `classroom_course_id` `text NULL`
- `classroom_item_id` `text NULL`
- `classroom_url` `text NULL`
- `attachments` `jsonb NOT NULL DEFAULT '[]'` _(`{ title, url, type?: 'link' | 'file' | 'drive' | 'youtube' | 'form' }[]`)_
- `created_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`
- **Partial Unique Index:** `assignments_classroom_item_unique_idx` on `(classroom_course_id, classroom_item_id)` `WHERE classroom_course_id IS NOT NULL AND classroom_item_id IS NOT NULL`

#### `assignment_submissions`

- `id` `uuid PK`
- `assignment_id` `uuid NOT NULL FK -> assignments.id (CASCADE)`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `status` `submission_status NOT NULL DEFAULT 'pending'`
- `completed_at` `timestamptz NULL`
- `xp_earned` `integer NOT NULL DEFAULT 0`
- **Unique:** `(assignment_id, user_id)`

#### `announcements`

- `id` `uuid PK`
- `title` `text NOT NULL`
- `content` `text NOT NULL`
- `reminder_at` `timestamptz NULL`
- `reminded_at` `timestamptz NULL` _(claimed atomically by `19:00 WIB` cron to prevent duplicate reminders)_
- `rsvp_enabled` `boolean NOT NULL DEFAULT false`
- `created_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`

#### `announcement_todos`

- `id` `uuid PK`
- `announcement_id` `uuid NOT NULL FK -> announcements.id (CASCADE)`
- `label` `text NOT NULL`
- `sort_order` `integer NOT NULL DEFAULT 0`

#### `announcement_todo_checks`

- `todo_id` `uuid NOT NULL FK -> announcement_todos.id (CASCADE)`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `checked` `boolean NOT NULL DEFAULT false`
- `checked_at` `timestamptz NULL`
- **PK:** `(todo_id, user_id)`

#### `announcement_rsvps`

Tracks student _"Ikut"_ confirmations for optional/out-of-school activities.

- `announcement_id` `uuid NOT NULL FK -> announcements.id (CASCADE)`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **PK:** `(announcement_id, user_id)`

---

### Class Treasury (_Kas Kelas_)

#### `class_positions`

Represents the class organizational structure tree (supports vacant seats, multi-seat titles, and users holding multiple positions).

- `id` `uuid PK`
- `title` `text NOT NULL` _(e.g., `'Wali Kelas'`, `'Ketua Kelas'`, `'Bendahara'`)_
- `parent_id` `uuid NULL FK -> class_positions.id (SET NULL)`
- `user_id` `uuid NULL FK -> users.id (SET NULL)` _(soft-deleted users treated as vacant)_
- `sort_order` `integer NOT NULL DEFAULT 0`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`

#### `treasury_settings`

Singleton row (`id = 1`).

- `id` `integer PK DEFAULT 1`
- `weekly_fee` `integer NOT NULL DEFAULT 5000`
- `start_date` `date NOT NULL` _(earliest billable ISO week for FIFO dues allocation)_
- `kas_day` `day_of_week NOT NULL DEFAULT 'friday'` _(default weekly collection day driving `effectiveKasDate` and `lunasi-kas` quest)_
- `updated_by` `uuid NULL FK -> users.id (SET NULL)`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`

#### `treasury_week_overrides`

Per-week custom collection date when a busy week is rescheduled (allowed to cross past Sunday).

- `period_year` `integer NOT NULL`
- `period_week` `integer NOT NULL`
- `kas_date` `date NOT NULL`
- `reason` `text NULL`
- `updated_by` `uuid NULL FK -> users.id (SET NULL)`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`
- **PK:** `(period_year, period_week)`

#### `treasury_transactions`

- `id` `uuid PK`
- `type` `treasury_tx_type NOT NULL`
- `amount` `integer NOT NULL`
- `category` `text NOT NULL`
- `description` `text NULL`
- `user_id` `uuid NULL FK -> users.id (SET NULL)` _(required for `type = 'income'` & `category = 'Kas Mingguan'`; triggers FIFO allocation)_
- `transaction_date` `date NOT NULL` _(used for late detection, not `created_at`)_
- `recorded_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`

#### `treasury_dues`

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `period_year` `integer NOT NULL`
- `period_week` `integer NOT NULL`
- `amount_due` `integer NOT NULL`
- `amount_paid` `integer NOT NULL DEFAULT 0`
- `status` `due_status NOT NULL DEFAULT 'unpaid'` _(`'unpaid' | 'partial' | 'paid'`)_
- `paid_at` `timestamptz NULL` _(date of the transaction that completed `amount_paid >= amount_due`)_
- `xp_earned` `integer NOT NULL DEFAULT 0` _(`+15` on time through `max(weekSunday, effectiveKasDate)`, `+5` late; adjusted via delta `xp_logs` on transaction edit/delete)_
- **Unique:** `(user_id, period_year, period_week)`

#### `treasury_due_allocations`

Join table recording FIFO allocation from student *Kas Mingguan* income transactions to weekly dues. Excess unallocated amount is derived as `creditBalance`.

- `id` `uuid PK`
- `transaction_id` `uuid NOT NULL FK -> treasury_transactions.id (CASCADE)`
- `due_id` `uuid NOT NULL FK -> treasury_dues.id (CASCADE)`
- `amount` `integer NOT NULL`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **Index:** `treasury_due_allocations_tx_idx` on `(transaction_id)`
- **Index:** `treasury_due_allocations_due_idx` on `(due_id)`

---

### Gamification & Leaderboards (User State Only)

#### `user_decorations`

Tracks owned and currently equipped decorations (supports equipping multiple types simultaneously).

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `decoration_slug` `text NOT NULL`
- `decoration_type` `decoration_type NOT NULL`
- `is_equipped` `boolean NOT NULL DEFAULT false`
- `unlocked_at` `timestamptz NOT NULL DEFAULT now()`
- `seen_at` `timestamptz NULL` _(set immediately for inline HTTP unlocks; `NULL` until acked for out-of-request awards)_
- **Unique:** `(user_id, decoration_slug)`
- **Partial Unique Index:** `(user_id, decoration_type) WHERE is_equipped = true` _(max 1 active decoration per type)_

#### `user_badges`

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `badge_slug` `text NOT NULL`
- `period_month` `text NULL` _(e.g. `'2026-12'` for monthly leaderboard badges)_
- `awarded_at` `timestamptz NOT NULL DEFAULT now()`
- `seen_at` `timestamptz NULL` _(set immediately for inline HTTP unlocks; `NULL` until acked for monthly cron awards)_
- **Partial Unique Index:** `(user_id, badge_slug) WHERE period_month IS NULL` _(permanent badges)_
- **Partial Unique Index:** `(user_id, badge_slug, period_month) WHERE period_month IS NOT NULL` _(monthly badges)_

#### `user_achievements`

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `achievement_slug` `text NOT NULL`
- `progress` `integer NOT NULL DEFAULT 0`
- `unlocked_at` `timestamptz NULL`
- `seen_at` `timestamptz NULL` _(set immediately for inline HTTP unlocks; `NULL` until acked for out-of-request awards)_
- **Unique:** `(user_id, achievement_slug)`

#### `user_quests`

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `quest_slug` `text NOT NULL`
- `assigned_date` `date NOT NULL`
- `expires_at` `timestamptz NOT NULL`
- `progress` `integer NOT NULL DEFAULT 0`
- `status` `quest_status NOT NULL DEFAULT 'active'`
- `completed_at` `timestamptz NULL`
- **Unique:** `(user_id, quest_slug, assigned_date)`

#### `user_stats`

Incremental per-user cumulative counters maintained by the gamification engine and reversal helpers (`GREATEST(0, ...)` clamped).

- `user_id` `uuid PK FK -> users.id (CASCADE)`
- `on_time_checkins` `integer NOT NULL DEFAULT 0`
- `freeze_used_count` `integer NOT NULL DEFAULT 0`
- `total_journal_points` `integer NOT NULL DEFAULT 0`
- `perfect_journal_days` `integer NOT NULL DEFAULT 0`
- `full_core_worship_days` `integer NOT NULL DEFAULT 0`
- `extra_sunnah_count` `integer NOT NULL DEFAULT 0`
- `verified_workouts` `integer NOT NULL DEFAULT 0`
- `total_study_minutes` `integer NOT NULL DEFAULT 0`
- `completed_assignments` `integer NOT NULL DEFAULT 0`
- `early_assignments` `integer NOT NULL DEFAULT 0`
- `paid_dues_count` `integer NOT NULL DEFAULT 0`
- `on_time_dues_count` `integer NOT NULL DEFAULT 0`
- `recorded_tx_count` `integer NOT NULL DEFAULT 0`
- `completed_checklists_before_h0` `integer NOT NULL DEFAULT 0`
- `completed_quests_count` `integer NOT NULL DEFAULT 0`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`

#### `events`

Admin-configured multiplier events.

- `id` `uuid PK`
- `name` `text NOT NULL`
- `description` `text NULL`
- `multiplier` `numeric(4,2) NOT NULL DEFAULT 1.00`
- `target_module` `text NOT NULL` _(e.g. `'journal'`, `'checkin'`, `'all'`)_
- `starts_at` `timestamptz NOT NULL`
- `ends_at` `timestamptz NOT NULL`
- `created_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`

#### `xp_logs`

Immutable audit log used to compute monthly XP leaderboards without resetting `users.xp`.

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `source_type` `text NOT NULL` _(e.g. `'checkin'`, `'journal'`, `'assignment'`, `'quest'`, `'achievement'`, `'treasury'`)_
- `source_id` `uuid NULL`
- `amount` `integer NOT NULL`
- `description` `text NULL`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **Index:** `xp_logs_user_created_at_idx` on `(user_id, created_at)`

#### `leaderboard_snapshots`

Archived monthly standings viewable by all students.

- `id` `uuid PK`
- `period_month` `text NOT NULL` _(format: `YYYY-MM`)_
- `category` `leaderboard_category NOT NULL`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `score` `integer NOT NULL`
- `tie_breaker_ts` `timestamptz NOT NULL` _(earliest timestamp wins ties)_
- `rank` `integer NOT NULL`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **Unique:** `(period_month, category, user_id)`
- **Index:** `leaderboard_snapshots_month_cat_rank_idx` on `(period_month, category, rank)`

---

### Albums

#### `albums`

- `id` `uuid PK`
- `title` `text NOT NULL`
- `description` `text NULL`
- `cover_key` `text NULL` _(public RustFS image object key under `album/<userId>/`; resolved to `coverUrl` at read time)_
- `created_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`

#### `album_media`

- `id` `uuid PK`
- `album_id` `uuid NOT NULL FK -> albums.id (CASCADE)`
- `type` `media_type NOT NULL`
- `object_key` `text NOT NULL` _(public RustFS image/video object key under `album/<userId>/`; resolved to `url` at read time)_
- `caption` `text NULL`
- `uploaded_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **Index:** `album_media_album_created_at_idx` on `(album_id, created_at)`

---

### Activities (_Kegiatan_) & Notifications

#### `activities`

- `id` `uuid PK`
- `slug` `text UNIQUE NOT NULL`
- `name` `text NOT NULL`
- `status` `activity_status NOT NULL DEFAULT 'active'`
- `created_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`

#### `bazaar_orders`

- `id` `uuid PK`
- `activity_id` `uuid NOT NULL FK -> activities.id (CASCADE)`
- `buyer_name` `text NOT NULL`
- `seller_name` `text NOT NULL`
- `food_qty` `integer NOT NULL DEFAULT 0`
- `drink_qty` `integer NOT NULL DEFAULT 0`
- `food_flavors` `text[] NOT NULL DEFAULT '{}'` _(normalized `pedas | balado | manis | original` or mixed `+` tokens)_
- `price` `integer NOT NULL DEFAULT 0` _(`5000 * (food_qty + drink_qty)`)_
- `location` `text NULL`
- `notes` `text NULL`
- `done` `boolean NOT NULL DEFAULT false`
- `recorded_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`
- **Index:** `bazaar_orders_activity_created_at_idx` on `(activity_id, created_at)`

#### `push_tokens`

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `token` `text UNIQUE NOT NULL`
- `platform` `push_platform NOT NULL`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`

#### `notifications`

Unified per-user notification inbox populated by announcements, check-in/journal reminders, and cron-awarded badges.

- `id` `uuid PK`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `type` `notification_type NOT NULL`
- `title` `text NOT NULL`
- `body` `text NOT NULL`
- `data` `jsonb NOT NULL DEFAULT '{}'`
- `read_at` `timestamptz NULL`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **Index:** `notifications_user_created_at_idx` on `(user_id, created_at)`
- **Index:** `notifications_user_read_at_idx` on `(user_id, read_at)`

---

### Schedules

#### `schedule_slots`

Defines the school's daily bell/time template per day of week, separating lesson periods from breaks and non-lesson activities.

- `id` `uuid PK`
- `day` `day_of_week NOT NULL`
- `slot_type` `schedule_slot_type NOT NULL`
- `period_number` `integer NULL` _(populated only for `'lesson'`, e.g., `1`–`11`; `NULL` for `'break'` or `'activity'`)_
- `label` `text NOT NULL` _(e.g., `'0'`, `'1'`, `'Rest I'`, `'Rest II'`, `'Check'`)_
- `start_time` `text NOT NULL` _(format `HH:mm`, WIB)_
- `end_time` `text NOT NULL` _(format `HH:mm`, WIB)_
- `note` `text NULL` _(e.g., `'Apel GTK'`, `'Distribusi MBG'`, `'ISOMA'`, `'Kebersihan & Kerapian Kelas'`)_
- `sort_order` `integer NOT NULL DEFAULT 0` _(controls display order, e.g., `3` → `Rest I` → `4`)_
- `updated_by` `uuid NULL FK -> users.id (SET NULL)`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`
- **Unique:** `(day, sort_order)`
- **Partial Unique Index:** `(day, period_number) WHERE period_number IS NOT NULL`

#### `lesson_schedules`

Maps subjects to ranges of lesson periods (`period_number`) rather than raw `HH:mm` timestamps.

- `id` `uuid PK`
- `day` `day_of_week NOT NULL`
- `start_period` `integer NOT NULL` _(e.g., `1`)_
- `end_period` `integer NOT NULL` _(e.g., `3`, covering periods 1–3)_
- `subject` `text NOT NULL`
- `teacher_id` `uuid NULL FK -> users.id (SET NULL)`
- `room` `text NULL`
- `updated_by` `uuid NULL FK -> users.id (SET NULL)`
- `updated_at` `timestamptz NOT NULL DEFAULT now()`
- **Index:** `lesson_schedules_day_period_idx` on `(day, start_period)`

#### `duty_schedules`

Daily class cleaning/duty assignments (_Jadwal Piket_).

- `id` `uuid PK`
- `day` `day_of_week NOT NULL`
- `user_id` `uuid NOT NULL FK -> users.id (CASCADE)`
- `notes` `text NULL` _(optional duty role, e.g., `'Sapu'`, `'Pel'`, `'Buang sampah'`)_
- `updated_by` `uuid NULL FK -> users.id (SET NULL)`
- `created_at` `timestamptz NOT NULL DEFAULT now()`
- **Unique:** `(day, user_id)`

---

## 4. Recommended Indexes

- `sessions(user_id)` — fast active session lookup & revocation.
- `checkins(date)` — daily recap & missing-checkin notification cron.
- `journals(date, type)` — teacher/admin recap filtering.
- `assignments(deadline)` — upcoming deadline queries & adaptive quests.
- `xp_logs(user_id, created_at)` — monthly XP leaderboard aggregation.
- `user_decorations(user_id, decoration_type) WHERE is_equipped = true` — partial unique index enforcing 1 active decoration per slot.
- `leaderboard_snapshots(period_month, category, rank)` — archived monthly leaderboard reads.
- `album_media(album_id, created_at)` — fast gallery rendering and chronological sorting inside an album.
- `lesson_schedules(day, start_period)` — fast ordered weekly timetable reads.
- `bazaar_orders(activity_id, created_at)` — fast paginated order listing per activity.
- `class_positions(parent_id, sort_order)` — fast tree building for `GET /api/users/structure`.
- `treasury_due_allocations(transaction_id)` and `treasury_due_allocations(due_id)` — fast FIFO recompute and cell transaction lookup.
