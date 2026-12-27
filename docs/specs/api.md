# API Specification (`api.md`)

## 1. Core Architecture & Conventions

- **Framework:** ElysiaJS running on **Bun** (`apps/api`).
- **Base Path:** `/api`
- **Timezone:** All date boundaries, deadlines, check-in windows, journal lock windows (`03:00 WIB`), and monthly resets evaluate in **WIB (`UTC+7`)**.
- **End-to-End Type Safety:** Export `export type App = typeof app` from the API entry point so `apps/web` consumes routes via **Eden Treaty**.
- **Validation:** Use **TypeBox** (`t.*`). Reuse generated schemas from `apps/api/src/lib/db/types.ts` (`drizzle-orm/typebox`) wherever possible to avoid duplicating table schemas.
- **Style Skills:** Follow `elysia-v2-style` (feature-based `route`/`model`/`service`/`repository`/`plugin` layout, Elysia v2 APIs, no `create*()` wrappers) and `ts-style` for all `apps/api` code.

### Response Format

- **Success:**

  ```json
  {
    "success": true,
    "data": {},
    "meta": { "page": 1, "limit": 20, "total": 100 },
    "gamification": {
      "xpGained": 50,
      "quests": [],
      "achievements": [],
      "badges": [],
      "decorations": []
    }
  }

  ```

  _(Omit `meta` when pagination or extra metadata is not applicable. Omit `gamification` when no quests progressed/completed and no achievements, badges, or decorations were unlocked on that request.)_

- **Error:**

  ```json
  {
    "success": false,
    "error": {
      "code": "FORBIDDEN",
      "message": "You do not have permission to perform this action.",
      "details": null
    }
  }

  ```

### Global Error Handling (`onError`)

- `400 BAD_REQUEST` — Malformed request or domain rule violation.
- `401 UNAUTHORIZED` — Missing, invalid, or expired session/token.
- `403 FORBIDDEN` — Valid session, but denied by permission evaluation.
- `404 NOT_FOUND` — Resource does not exist.
- `409 CONFLICT` — Unique constraint collision (e.g., duplicate check-in or username).
- `422 UNPROCESSABLE_ENTITY` — TypeBox validation error (`details` lists invalid fields).
- `429 TOO_MANY_REQUESTS` — Cooldown active (e.g., Classroom sync).
- `500 INTERNAL_SERVER_ERROR` — Unexpected server error (never leak stack traces in production).

---

## 2. Auth & Permission Macro

### Session & Token Handling

- **Token transport:** `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies **and** `Authorization: Bearer <access_token>` header.
  - `POST /api/auth/login` and `POST /api/auth/refresh` also return tokens in JSON `data`.
  - `POST /api/auth/refresh` reads `refresh_token` cookie first, falling back to body `{ refreshToken }`.
- `access_token` — JWT (`{ sub, sid }`), expires in **1 hour** (`3_600s`).
- `refresh_token` — Opaque 64-byte base64url token, HMAC-SHA256 hashed (`HASH_SECRET`) and stored in `sessions` with `ip` and `user_agent`; **30-day sliding TTL** (`2_592_000s`).
- **Atomic rotation:** `POST /api/auth/refresh` performs a conditional `UPDATE` matching `refresh_token_hash`, `revoked_at IS NULL`, and `expires_at > now()`, setting `refreshed_at = now`, `last_used_at = now`, and sliding `expires_at = now + 30d`. Replaying a rotated token returns `401`.
- **Activity timestamps:** `users.last_signed_in_at` is updated on login/OAuth callback; `users.last_seen_at` is updated on sign-in, refresh, and throttled (`60s`) during authenticated session resolution.
- **Google OAuth:** Uses PKCE (`S256`) + CSRF `state` in an `HttpOnly` `oauth_state` cookie (`10m`), requests `openid`, `email`, `profile`, `classroom.courses.readonly`, and `classroom.coursework.me.readonly`, and encrypts stored tokens with AES-256-GCM (`TOKEN_ENCRYPTION_KEY`).
- **OpenAPI docs:** Served at `/api/docs` with `bearerAuth` and `cookieAuth` security schemes, tags, route descriptions, and response schemas.
- On `401` due to an expired `access_token`, clients call `POST /api/auth/refresh` to rotate tokens.

### Route Macro Signature

Authentication and authorization are controlled via two Elysia macro options:

- **Public routes:** Omit both options.
- **Authenticated-only routes (no specific permission):** Use `{ auth: true }`.
- **Permission-gated routes:** Use `{ permission: '<resource>.<action>' }`. This **automatically enforces authentication (`401`)** before evaluating permissions (`403`)—do **not** combine it with `{ auth: true }`.
- **Hardware endpoint (`/api/checkins/rfid`):** Validates a dedicated `x-api-key` header instead.

```ts
// Public
app.get('/albums', handler);

// Authenticated-only (no specific permission required)
app.get('/users/me', {
	auth: true,
}, handler);

// Permission-gated (authentication is automatically implied)
app.post('/assignments', {
	permission: 'assignments.create',
	body: CreateAssignmentBody,
}, handler);
```

### Permission Evaluation Order

Scopes follow `<resource>[.others|.class][.<subresource>].<action>`. `.edit` is renamed to `.update`. `.manage` grants `.view` + `.create` + `.update` + `.delete` on that resource (never `.others.*` or `.class.*`).

Given a requested `permission`:

1. **Authentication:** Verify active session/token. If missing or invalid → **`401 UNAUTHORIZED`**.
2. **Super User Bypass:** If `user.role === 'admin'` → **ALLOW**.
3. **Exact User Override:** Check `user_permissions` for `scope = requestedScope`.
   - `allowed === false` → **DENY (`403`)**
   - `allowed === true` → **ALLOW**
4. **`.manage` Shorthand Override:** If `requestedScope` ends with `.view`, `.create`, `.update`, or `.delete`, check `user_permissions` for `<prefix>.manage` (explicit deny-override on step 3 wins).
5. **Longest-Prefix Wildcard Override:** Walk ancestor prefixes from most-specific to least-specific (e.g., `gamification.others.badges.*` → `gamification.others.*` → `gamification.*`). First override found decides (`false` → `403`, `true` → ALLOW).
6. **Default Role Level:** Match `requestedScope`, `<prefix>.manage` (for CRUD actions), or any ancestor `<prefix>.*` in `DEFAULT_ROLE_PERMISSIONS[user.role]`.
   - Match → **ALLOW**
   - No match → **DENY (`403`)**

---

## 3. Endpoints

### Auth & Sessions (`/api/auth`)

| Method   | Endpoint                    | Access                 | Description                                             |
| -------- | --------------------------- | ---------------------- | ------------------------------------------------------- |
| `POST`   | `/api/auth/login`           | Public                                            | Login with email/username + password                                                              |
| `GET`    | `/api/auth/google`          | Public                                            | Redirect to Google OAuth consent screen (PKCE `S256` + Classroom read-only scopes)                |
| `GET`    | `/api/auth/google/callback` | Public                                            | Exchange code, encrypt & persist Google tokens, redirect to app or `/error?code=OAUTH_FAILED\|NOT_ALLOWED` |
| `POST`   | `/api/auth/refresh`         | Cookie `refresh_token` or body `{ refreshToken }` | Atomically rotate access & refresh tokens via `sessions` (sliding 30d expiry, sets `refreshedAt`) |
| `POST`   | `/api/auth/logout`          | `{ auth: true }`                                  | Revoke current session & clear cookies                                                            |
| `GET`    | `/api/auth/sessions`        | `{ auth: true }`                                  | List active sessions for the current user (includes `isCurrent` and `refreshedAt`)                |
| `DELETE` | `/api/auth/sessions/:id`    | `{ auth: true }`                                  | Revoke a specific owned session (`404` if missing or owned by another user)                       |

### Users, Profile, Members & Structure (`/api/users`)

All `/api/users/:id` and nested `/api/users/:id/<feature>` routes share the `:id` param name (avoiding Eden Treaty type collision) and resolve `'me'`, UUID, or username via `resolveTargetUser` (admin mutations keep UUID validation). Frontend URLs always use `:username`.

| Method   | Endpoint                                      | Access                                                   | Description                                                                                                                                    |
| -------- | --------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/users/me`                               | `{ auth: true }`                                         | Get current user profile (incl. `nis`, `gender`), equipped decorations, and effective permissions                                              |
| `PATCH`  | `/api/users/me`                               | `{ auth: true }`                                         | Edit `avatarUrl`, `bio`, `username`, `profileColor` (`displayName`, `nis`, `role`, `gender`, `rfidUid`, `deletedAt` are locked)                |
| `GET`    | `/api/users/me/settings`                      | `auth: true`                                             | Get current user push/email notification preferences (all `true` when unset)                                                                   |
| `PATCH`  | `/api/users/me/settings`                      | `auth: true`                                             | Partially update current user notification preferences (muting skips push/email only; in-app `notifications` inbox rows still persisted)       |
| `GET`    | `/api/users/structure`                        | `permission: 'users.view'`                               | Get server-built class structure tree (`children[]` with embedded public `user \| null`)                                                       |
| `POST`   | `/api/users/structure`                        | `permission: 'users.structure.manage'`                   | Create a class position seat (`201`)                                                                                                           |
| `PATCH`  | `/api/users/structure/:id`                    | `permission: 'users.structure.manage'`                   | Rename, assign `userId`, reorder `sortOrder`, or move `parentId` (cycle-checked)                                                               |
| `DELETE` | `/api/users/structure/:id`                    | `permission: 'users.structure.manage'`                   | Delete a class position seat (`SET NULL` on child seats)                                                                                       |
| `GET`    | `/api/users/:id`                              | `permission: 'users.view'`                               | View public profile details (incl. `nis`, `positions[]`) and equipped decorations for an active user (`me`, UUID, or username)                 |
| `GET`    | `/api/users`                                  | `permission: 'users.view'` (tiered)                      | List members with `positions[]` (`?role=`, `?search=` name/username/nis, `?position=`, `?hasPosition=`, `?sortBy=`, `?sortDir=`). `users.view`: public fields, active only. `users.list`: adds private/admin fields & `includeDeleted` |
| `POST`   | `/api/users`                                  | `permission: 'users.create'`                             | Provision a new user (`201`, optional `nis`, `gender`, & password, `409` on duplicate email/username/`nis`/`rfidUid`)                          |
| `PATCH`  | `/api/users/:id`                              | `permission: 'users.update'`                             | Update user data (incl. `nis`, `gender`), role, password, `rfidUid`, or `deletedAt` (ISO soft-deactivates + revokes sessions; `null` restores) |
| `DELETE` | `/api/users/:id`                              | `permission: 'users.delete'`                             | Soft-delete by default (sets `deletedAt`, revokes sessions; blocks self-delete); `?hard=true` permanently deletes (`CASCADE`)                  |
| `GET`    | `/api/users/:id/permissions`                  | `permission: 'users.permissions.update'`                 | List user role, explicit `user_permissions` overrides, and computed effective permissions                                                      |
| `PUT`    | `/api/users/:id/permissions/:scope`           | `permission: 'users.permissions.update'`                 | Upsert an override (`{ allowed: boolean }`) for an exact scope, `.manage`, or hierarchical `<prefix>.*` wildcard (`400` if unknown)            |
| `DELETE` | `/api/users/:id/permissions/:scope`           | `permission: 'users.permissions.update'`                 | Delete a permission override to fall back to `.manage`/wildcards/role defaults (`404` if missing)                                              |
| `GET`    | `/api/users/:id/journals/summary`             | Self / `journals.others.summary` / `journals.others.view` | Range/month journal summary (`me` supported). Self & `journals.others.view`: full (incl. `days[]`). Peer (`journals.others.summary`): aggregate only (no proofs, skip reasons, or prayer flags) |
| `GET`    | `/api/users/:id/journals/:date`               | Self / `journals.others.view`                            | Single-day journal detail including private proofs, notes, and prayer entries                                                                  |
| `GET`    | `/api/users/:id/checkins`                     | Self / `checkins.others.view`                            | Paginated check-in history with timestamps and late flags                                                                                      |
| `GET`    | `/api/users/:id/checkins/summary`             | Self / `checkins.others.view`                            | Server-computed check-in summary (on-time/late counts, streak, freezes)                                                                        |
| `GET`    | `/api/users/:id/assignments`                  | Self / `assignments.others.view`                         | View a student's assignments and completion states (hidden from peers)                                                                         |
| `GET`    | `/api/users/:id/assignments/summary`          | Self / `assignments.others.view`                         | Assignment summary (`total`, `completed`, `pending`, `overdue`, `dueSoon`)                                                                     |
| `GET`    | `/api/users/:id/gamification/summary`         | Self / `gamification.others.summary`                     | Profile/Home summary (`rank`, `totalStudents`, `xp`, `streakCount`, counts; `streakFreezes` & `unseenCount` self/admin only)                   |
| `GET`    | `/api/users/:id/gamification/badges`          | Self / `gamification.others.badges.view`                 | Awarded badges showcase for a user                                                                                                             |
| `GET`    | `/api/users/:id/gamification/achievements`    | Self / `gamification.others.achievements.view`           | Achievements for a user (**unlocked only** for peers; progress included for self/admin)                                                        |
| `GET`    | `/api/users/:id/gamification/xp-logs`         | Self / `admin`                                           | Paginated XP audit log (private)                                                                                                               |
| `GET`    | `/api/users/:id/treasury/dues`                | `permission: 'treasury.view'`                            | Per-user weekly dues history and `creditBalance` (replaces `?userId=` on `GET /api/treasury/dues`)                                            |

### Check-ins & Holidays (`/api/checkins`, `/api/holidays`)

| Method   | Endpoint                | Access                          | Description                                                                                                                        |
| -------- | ----------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/checkins/today`   | `permission: 'checkins.view'`   | Get today's WIB check-in status, mode (`attendance` / `early_wake`), label, holiday info, window bounds, record, and read-only `streakAlert` (`none` / `frozen` / `lost`) |
| `POST`   | `/api/checkins`         | `permission: 'checkins.create'` | Submit daily check-in (`201`, logs `xp_logs` + increments `users.xp`, updates streak/freezes; `400` before open, `409` duplicate)  |
| `POST`   | `/api/checkins/rfid`    | `x-api-key` (`RFID_API_KEY`)    | Submit weekday check-in from ESP32 RFID (`rfidUid`, `201`; `400` on weekends/holidays or before `06:00 WIB`, `401` bad key, `404` unknown UID) |
| `GET`    | `/api/checkins/history` | `permission: 'checkins.view'`          | View paginated self check-in history (`page`, `limit`, optional `month=YYYY-MM`), `streakCount`, `streakFreezes`, and total `xp`          |
| `GET`    | `/api/checkins/summary` | `permission: 'checkins.class.summary'` | Class-wide check-in summary (on-time/late/absent counts, daily rate, streaks)                                                             |
| `GET`    | `/api/holidays`         | `permission: 'holidays.view'`          | List configured holidays ordered by date (optional `year` and `source` filters)                                                           |
| `POST`   | `/api/holidays`         | `permission: 'holidays.create'`        | Manually add a holiday (`201`, `source = 'manual'`; `409` duplicate date)                                                                 |
| `POST`   | `/api/holidays/fetch`   | `permission: 'holidays.create'`        | Sync Indonesian national holidays from `api-hari-libur.vercel.app` (updates `api` names, preserves `manual` entries)                      |
| `PATCH`  | `/api/holidays/:id`     | `permission: 'holidays.update'`        | Update a holiday's `date` or `name` (`404` missing, `409` duplicate date)                                                                 |
| `DELETE` | `/api/holidays/:id`     | `permission: 'holidays.delete'`        | Delete a holiday by UUID (`404` missing)                                                                                                  |

### Daily Journals (`/api/journals`)

| Method | Endpoint                       | Access                          | Description                                                                                                                                      |
| ------ | ------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`  | `/api/journals/today`          | `permission: 'journals.view'`   | Fetch or initialize today's WIB habit journal with core worship defaults and synced check-in points                                              |
| `GET`  | `/api/journals/:date`          | `permission: 'journals.view'`   | Fetch journal for a specific WIB date (read-only after `03:00 WIB` next day; uninitialized dates return synthesized payload without DB writes)   |
| `PUT`  | `/api/journals/:date/worship`  | `permission: 'journals.submit'` | Replace core & extra _ibadah sunnah_ entries (`+2` each), recompute total points, and delta-log XP to `xp_logs`                                  |
| `PUT`  | `/api/journals/:date/exercise` | `permission: 'journals.submit'` | Upsert exercise module (clears opposite branch; enforces `journal_proof/<userId>/` key prefix), recompute totals, and delta-log XP               |
| `PUT`    | `/api/journals/:date/study`    | `permission: 'journals.submit'` | Upsert study module (clears opposite branch; enforces `journal_proof/<userId>/` key prefix), recompute totals, and delta-log XP                  |
| `DELETE` | `/api/journals/:date/exercise` | `permission: 'journals.submit'` | Clear exercise module entry (`null`, `+0` points), recompute totals, and delta-log XP                                                            |
| `DELETE` | `/api/journals/:date/study`    | `permission: 'journals.submit'` | Clear study module entry (`null`, `+0` points), recompute totals, and delta-log XP                                                               |
| `GET`  | `/api/journals/summary`        | `permission: 'journals.class.summary'` | Class-wide journal summary (`?from=&to=`, `?search=`, `?sort=`, max 93 days) with `dailyTrend[]`, `studentsOnStreaks`, `totalScore`, `totalModules`, `moduleProgress[]`, ordered score buckets, and per-student rows (with `trackedDays`, `loggedDays`, day `level`) |
| `GET`  | `/api/journals/summary/export` | `permission: 'journals.class.export'`  | Export date-range journal summary as `.xlsx` (`?format=xlsx`, optional default; backend renders XLSX only, `422` on `pdf`)                                                                                                                                      |

### Assignments (`/api/assignments`)

| Method   | Endpoint                          | Access                             | Description                                                                                                                                                                       |
| -------- | --------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/assignments`                | `permission: 'assignments.view'`   | List DB assignments (`items`), unimported Classroom work (`externalClassroom`), and `sync` summary; triggers best-effort one-way Classroom sync (`1m` per-user cooldown)          |
| `POST`   | `/api/assignments/sync-classroom` | `permission: 'assignments.view'`   | Trigger manual one-way Classroom sync (`429` with `retryAfterSeconds` on `1m` cooldown; `400` without Google OAuth); targets `GOOGLE_CLASSROOM_COURSE_ID` when set (else all active enrolled student courses), updates imported statuses/XP, and refreshes cached external work |
| `GET`    | `/api/assignments/:id`            | `permission: 'assignments.view'`   | Get single assignment details with caller's `mySubmission` state                                                                                                                  |
| `POST`   | `/api/assignments`                | `permission: 'assignments.create'` | Create internal assignment or import external Classroom work (`source: 'classroom'` requires `classroomCourseId`, `classroomItemId`, `classroomUrl`; `409` on duplicate)           |
| `GET`    | `/api/assignments/summary`        | `permission: 'assignments.class.view'` | Class-wide assignment completion summary                                                                                                                                      |
| `GET`    | `/api/assignments/:id/submissions`| `permission: 'assignments.class.view'` | Per-assignment submission completion roster for teachers/admins                                                                                                               |
| `PATCH`  | `/api/assignments/:id`            | `permission: 'assignments.update'`     | Update mutable fields (`title`, `description`, `deadline`, `classroomUrl`, `attachments`)                                                                                     |
| `DELETE` | `/api/assignments/:id`            | `permission: 'assignments.delete'`     | Permanently delete an assignment and cascade its submissions                                                                                                                  |
| `POST`   | `/api/assignments/:id/done`       | `permission: 'assignments.submit'`     | Mark internal assignment as done (`+25 XP`, `+10 XP` bonus if ≥24h early; idempotent); rejects `source: 'classroom'` with `400`                                               |
| `DELETE` | `/api/assignments/:id/done`       | `permission: 'assignments.submit'`     | Undo mark-as-done on internal assignment and reverse awarded XP in `xp_logs`; rejects `source: 'classroom'` with `400`                                                        |

### Announcements (`/api/announcements`)

| Method   | Endpoint                               | Access                               | Description                                                                                                                                                            |
| -------- | -------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/announcements`                   | `permission: 'announcements.view'`   | Paginated announcements with personal todo check states, `rsvpCount`, and `myRsvp`                                                                                     |
| `GET`    | `/api/announcements/:id`               | `permission: 'announcements.view'`   | Announcement details with todos, `rsvpCount`, `myRsvp`, and ordered `attendees`                                                                                        |
| `POST`   | `/api/announcements`                   | `permission: 'announcements.create'` | Create announcement (`201`) + optional `todos`; stores `reminderAt`; best-effort Resend email & FCM HTTP v1 push dispatch returning delivery summary (`notifications`) |
| `PATCH`  | `/api/announcements/:id`               | `permission: 'announcements.update'` | Update fields and reconcile `todos` (retains check states for kept `id`s, inserts new, removes omitted; foreign `todoId` → `400`)                                      |
| `DELETE` | `/api/announcements/:id`               | `permission: 'announcements.delete'` | Delete announcement (cascades todos, checks, RSVPs)                                                                                                                    |
| `PATCH`  | `/api/announcements/:id/todos/:todoId` | `permission: 'announcements.view'`   | Toggle personal checklist item or set explicit `{ checked }` boolean                                                                                                   |
| `POST`   | `/api/announcements/:id/rsvp`          | `permission: 'announcements.rsvp'`   | Toggle _"Ikut"_ RSVP (`400` when `rsvpEnabled = false`); returns `{ announcementId, rsvped, rsvpCount }`                                                               |

### Class Treasury (`/api/treasury`)

| Method   | Endpoint                              | Access                          | Description                                                                                                                                                     |
| -------- | ------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/treasury/summary`               | `permission: 'treasury.view'`   | Get `balance`, `totalIncome`, `duesIncome`, `otherIncome`, `totalExpenses`, `weeklyFee`, `startDate`, `kasDay`, and `currentWeek: { paidCount, unpaidCount }`   |
| `GET`    | `/api/treasury/transactions`          | `permission: 'treasury.view'`   | Paginated transparent ledger history (`type`, `category`, `userId`, `from`, `to`)                                                                               |
| `POST`   | `/api/treasury/transactions`          | `permission: 'treasury.create'` | Record income (outside sources with `userId: null`, or `Kas Mingguan` with required `userId` triggering FIFO allocation → returns `allocatedWeeks`, `creditBalance`) or expense (`201`) |
| `PATCH`  | `/api/treasury/transactions/:id`      | `permission: 'treasury.update'` | Edit a transaction; recomputes FIFO allocations and delta `xp_logs` for linked student(s) if `Kas Mingguan`                                                     |
| `DELETE` | `/api/treasury/transactions/:id`      | `permission: 'treasury.delete'` | Delete transaction; recomputes FIFO allocations and reverses/adjusts `xp_logs` for linked student(s)                                                            |
| `GET`    | `/api/treasury/dues`                  | `permission: 'treasury.view'`   | Read-only monthly matrix (`?month=YYYY-MM`, `?search=`, `?status=`) with `unpaid`/`partial`/`paid` states, linked tx IDs, `creditBalance`, and effective `kasDate` per week (per-user view moved to `GET /api/users/:id/treasury/dues`) |
| `PATCH`  | `/api/treasury/settings`              | `permission: 'treasury.manage'` | Upsert singleton `weeklyFee` (integer ≥ 0), `startDate` (`YYYY-MM-DD`), and `kasDay` (`day_of_week`, default `'friday'`)                                        |
| `PUT`    | `/api/treasury/weeks/:year/:week`     | `permission: 'treasury.manage'` | Set or update custom `kasDate` override for an ISO week (may cross past Sunday; optional `reason`; extends on-time deadline to `max(weekSunday, kasDate)`)       |
| `DELETE` | `/api/treasury/weeks/:year/:week`     | `permission: 'treasury.manage'` | Remove custom `kasDate` override and revert to default `kasDay`                                                                                                 |
| `GET`    | `/api/treasury/export`                | `permission: 'treasury.view'`   | Export treasury recap (`?format=xlsx` only; zero-dep `Summary` + `Transactions` workbook; `format=pdf` returns `422`, printed on frontend from JSON)            |

### Gamification, Leaderboards, & Events

Inline evaluations run synchronously inside relevant mutations via `apps/api/src/lib/gamification/engine.ts` using trigger-indexed hardcoded catalogs (`catalog/*`), incremental `user_stats` counters, a 30s multiplier cache invalidated on event writes, and a single batch `db.transaction`. Mutation responses attach top-level `gamification` (`GamificationModel.payloadSchema`, omitted when empty) for global web/mobile popup queues. Cron-awarded items persist with `seen_at = null` and are fetched/acknowledged via `/unseen`.

| Method   | Endpoint                                    | Access                            | Description                                                                                                       |
| -------- | ------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/gamification/decorations`             | `permission: 'gamification.view'` | List catalog & user-owned decorations                                                                             |
| `PATCH`  | `/api/gamification/decorations/:slug/equip` | `permission: 'gamification.view'` | Equip/unequip decoration (`isEquipped`; max 1 per type); returns top-level `gamification` on profile unlocks      |
| `GET`    | `/api/gamification/unseen`                  | `permission: 'gamification.view'` | List unseen badges, achievements, and decorations (`seen_at IS NULL`, e.g., monthly cron awards)                  |
| `POST`   | `/api/gamification/unseen/ack`              | `permission: 'gamification.view'` | Mark all unseen badges, achievements, and decorations as seen (`seen_at = now()`)                                 |
| `GET`    | `/api/gamification/badges`                  | `permission: 'gamification.view'` | List badges & user awards                                                                                         |
| `GET`    | `/api/gamification/achievements`            | `permission: 'gamification.view'` | List achievements & user progress                                                                                 |
| `GET`    | `/api/gamification/quests`                  | `permission: 'gamification.view'` | List active daily/weekly adaptive quests (evaluates/assigns eligible quests on view)                              |
| `GET`    | `/api/gamification/xp-logs`                 | `permission: 'gamification.view'` | List paginated user XP audit history (optional `sourceType`)                                                      |
| `GET`    | `/api/leaderboards`                         | `permission: 'leaderboards.view'` | Active monthly leaderboard (`?category=xp \| assignments \| journal \| streaks`; single `score`, includes `nis`)  |
| `GET`    | `/api/leaderboards/months`                  | `permission: 'leaderboards.view'` | List available archived months                                                                                    |
| `GET`    | `/api/leaderboards/:month`                  | `permission: 'leaderboards.view'` | View archived monthly snapshot (`YYYY-MM`, optional `category`, includes `nis`)                                   |
| `GET`    | `/api/events`                               | `permission: 'events.view'`       | List active & upcoming multiplier events (optional `includePast`, `targetModule`)                                 |
| `POST`   | `/api/events`                               | `permission: 'events.create'`     | Create a multiplier event (`201`; returns `{ event, warnings }` for overlaps; invalidates multiplier cache)       |
| `PATCH`  | `/api/events/:id`                           | `permission: 'events.update'`     | Update an event (returns `{ event, warnings }`; invalidates multiplier cache)                                     |
| `DELETE` | `/api/events/:id`                           | `permission: 'events.delete'`     | Delete an event (invalidates multiplier cache)                                                                    |

### Albums (`/api/albums`)

| Method   | Endpoint                         | Access                        | Description                                                                                                                                             |
| -------- | -------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/albums`                    | Public                        | List paginated class albums (`mediaCount`, `coverKey`, resolved `coverUrl` via `S3_PUBLIC_URL`)                                                         |
| `GET`    | `/api/albums/:id`                | Public                        | Get album details and paginated `media` items (`objectKey`, resolved `url`)                                                                             |
| `POST`   | `/api/albums`                    | `permission: 'albums.create'` | Create a new album (`201`; optional `coverKey` must be an image under `album/<userId>/`)                                                                |
| `PATCH`  | `/api/albums/:id`                | `permission: 'albums.update'` | Edit album title, description, or `coverKey` (`null` clears cover)                                                                                      |
| `DELETE` | `/api/albums/:id`                | `permission: 'albums.delete'` | Delete an album (cascades `album_media`) and best-effort delete associated public RustFS objects (`deletedObjects`, `failedObjects`)                    |
| `POST`   | `/api/albums/:id/media`          | `permission: 'albums.upload'` | Attach uploaded public `album/<userId>/` image/video key (`201`; `type` inferred from extension when omitted, validated on mismatch, rejects non-media) |
| `DELETE` | `/api/albums/:id/media/:mediaId` | `permission: 'albums.delete'` | Remove media from an album, clear `coverKey` if matched (`clearedCover`), and best-effort delete the RustFS object                                      |

### Schedules (`/api/schedules`)

| Method | Endpoint                 | Access                                 | Description                                                                                                                                                     |
| ------ | ------------------------ | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/schedules/slots`   | Public                                 | Get daily bell/time slot templates (`?day=` optional; ordered by day and `sortOrder`)                                                                           |
| `PUT`  | `/api/schedules/slots`   | `permission: 'schedules.lessons.update'` | Replace slots for one `day` or the full week in one tx (validates `HH:mm`, `startTime < endTime`, `periodNumber` only on `'lesson'`, unique `sortOrder`/period) |
| `GET`  | `/api/schedules/lessons` | Public                                   | Get weekly lesson schedule joined with matching `'lesson'` slots (`?day=` optional; includes `meta: { subjectCount, startTime, endTime }`; orphaned → `null`/`[]`) |
| `PUT`  | `/api/schedules/lessons` | `permission: 'schedules.lessons.update'` | Replace lesson mappings for one `day` or the full week in one tx (validates existing `'lesson'` slot periods and rejects overlapping ranges)                     |
| `GET`  | `/api/schedules/duty`    | Public                                   | Get weekly duty roster (_Jadwal Piket_) with user summaries (`?day=` optional)                                                                                  |
| `PUT`  | `/api/schedules/duty`    | `permission: 'schedules.duty.update'`    | Replace duty roster for one `day` or the full week in one tx (rejects duplicate `(day, userId)` and unknown/soft-deleted users)                                 |

### Activities (`/api/activities`)

| Method   | Endpoint                             | Access                            | Description                                                                                                                                      |
| -------- | ------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`    | `/api/activities`                    | `permission: 'activities.view'`   | List active and archived class activities with `orderCount` (optional `?status=`)                                                                |
| `POST`   | `/api/activities`                    | `permission: 'activities.create'` | Create a new activity record (`201`; `409` duplicate slug)                                                                                       |
| `PATCH`  | `/api/activities/:slug/status`       | `permission: 'activities.create'` | Toggle activity status between `active` and `archived` (locks bazaar mutations to read-only when archived)                                       |
| `GET`    | `/api/activities/bazaar/summary`     | `permission: 'activities.view'`   | Server-computed bazaar summary (`unitPrice`, `totals`, `byItem[]`, `bySeller[]`)                                                                 |
| `GET`    | `/api/activities/bazaar/orders`      | `permission: 'activities.view'`   | List paginated bazaar orders (`?done=`, `?search=`, `?sortBy=`, `?sortDir=`) with `meta.totalRevenue` and `meta.unitPrice`                       |
| `GET`    | `/api/activities/bazaar/orders/:id`  | `permission: 'activities.view'`   | Get a single bazaar order by UUID with recorder summary                                                                                          |
| `POST`   | `/api/activities/bazaar/orders`      | `permission: 'activities.create'` | Create a bazaar order while `bazaar` is `active` (`201`; normalizes `foodFlavors`, computes `price`, awards `pejuang-bazar` via `gamification`) |
| `PATCH`  | `/api/activities/bazaar/orders/:id`  | `permission: 'activities.create'` | Update a bazaar order while `bazaar` is `active` (recomputes `price`, normalizes `foodFlavors`)                                                 |
| `PATCH`  | `/api/activities/bazaar/orders/:id/done` | `permission: 'activities.create'` | Toggle bazaar order `done` flag while `bazaar` is `active`                                                                                   |
| `DELETE` | `/api/activities/bazaar/orders/:id`  | `permission: 'activities.create'` | Delete a bazaar order while `bazaar` is `active`                                                                                                 |

### Notifications (`/api/notifications`)

Email dispatches via **Resend batch HTTP API** (`RESEND_API_KEY`, `EMAIL_FROM`, HTML-escaped body) and mobile push via **FCM HTTP v1 API** (`FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY`, cached RS256 OAuth2 token, automatic pruning of `UNREGISTERED`/`404` stale tokens). Both degrade gracefully (`skipped_unconfigured`) when env vars are unset. Announcements, check-in reminders, journal reminders, and cron-awarded badges also persist rows in the unified `notifications` inbox table.

| Method   | Endpoint                          | Access                                 | Description                                                                                              |
| -------- | --------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/notifications`              | `{ auth: true }`                       | List paginated inbox notifications for the current user (`unreadOnly`, `items`, `unreadCount`)           |
| `PATCH`  | `/api/notifications/:id/read`     | `{ auth: true }`                       | Mark one owned notification as read (`404` if missing or owned by another user)                          |
| `POST`   | `/api/notifications/read-all`     | `{ auth: true }`                       | Mark all unread notifications for the current user as read (returns `{ updatedCount }`)                  |
| `POST`   | `/api/notifications/tokens`       | `permission: 'notifications.register'` | Register or reassign FCM push token (`android` / `ios`) to the authenticated user                        |
| `DELETE` | `/api/notifications/tokens`       | `permission: 'notifications.register'` | Owner-scoped idempotent push token removal on logout (returns `{ token, deleted }`)                      |

### Object Storage — RustFS (`/api/storage`)

Two buckets are configured in **RustFS**:

- **`public`** — Read-only public access (albums, avatars, banners, public attachments).
- **`private`** — Restricted access (habit journal exercise/study proofs). The database stores only the **`object_key`**, never expiring presigned URLs.

The backend generates object keys as `<purpose>/<userId>/<uuidv7>.<ext>` (using `Bun.randomUUIDv7()`) so clients cannot overwrite arbitrary paths. Replaced or removed objects are cleaned up best-effort across albums, user avatars/banners, journal exercise/study proofs, and assignment attachments.

| Method   | Endpoint                       | Access                                                | Description                                                                                                                                             |
| -------- | ------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`   | `/api/storage/public/presign`  | `{ auth: true }` (`avatar`); else `storage.public.upload` | Generate 5-min presigned `PUT` URL (`avatar`/`banner` image ≤10 MB, `album` image/video ≤50 MB, `attachment` image/video/PDF) via Bun native `S3Client` |
| `POST`   | `/api/storage/private/presign` | `permission: 'storage.private.upload'`                | Generate 5-min presigned `PUT` URL for `journal_proof/<userId>/<uuid>.<ext>` (image ≤10 MB, video ≤50 MB)                                               |
| `GET`    | `/api/storage/private/*`       | `permission: 'storage.private.read'`                  | Accept raw or URL-encoded key; verify ownership (or `journals.others.view` / `admin`), redirect `302` to 5-min presigned `GET` (`Cache-Control: private, no-store`) |
| `DELETE` | `/api/storage/:bucket/*`       | `{ auth: true }` (owner or `storage.delete`)          | Delete object (`public` or `private`, raw or URL-encoded key; allowed for path owner `userId` or callers with `storage.delete`)                         |

---

## 4. Background Jobs / Cron (WIB `UTC+7`)

Scheduled via native `Bun.cron` in `apps/api/src/lib/cron.ts`, started only from `apps/api/src/index.ts` (stopped on `SIGINT`/`SIGTERM`).

| Schedule (WIB)               | Status      | Job                                                                                                                     |
| ---------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| `05:45` (Weekend/Holiday)    | Implemented | Push check-in reminder to active students without today's check-in (15 min before `06:00` late cutoff)                  |
| `06:45` (Weekday)            | Implemented | Push check-in reminder to active students without today's check-in (15 min before `07:00` late cutoff)                  |
| `19:00` (Day before `reminder_at`) | Implemented | Push + email reminder for announcements whose `reminder_at` falls tomorrow WIB; atomically claims `reminded_at` to avoid duplicates |
| `21:00` (Daily)              | Implemented | Push reminder to active students with no habit journal row or zero saved module entries for today                       |
| `00:00` (1st of every month) | Implemented | Archive previous month `leaderboard_snapshots`, award `wong-jago` (rank #1 XP) & `pemalas` (0 journal pts) with `seen_at = null` + inbox/push alert, and refill `streak_freezes` to `GREATEST(streak_freezes, 2)` |
| `03:00` (Daily)              | Implemented | Sweep orphaned RustFS objects in `public` and `private` buckets not referenced by the database and older than 24 hours (`Storage.sweepOrphans()`) |
