# Core Features Specification (`core.md`)

> All dates, deadlines, reset windows, and timestamps across the application MUST use **WIB (UTC+7)**.

---

## 1. Auth, Users, & Permissions

### Roles

There are 3 primary user roles:

- `student` — Standard class member.
- `teacher` — Subject or homeroom teacher.
- `admin` — Super user with unrestricted access and management privileges across all features.

### Authentication

- **Login only** (no public self-registration). Users are provisioned by `admin` via the User Management page.
- **Primary method:** Google OAuth with PKCE (`S256`), requesting `openid`, `email`, `profile`, and Google Classroom read-only scopes (`classroom.courses.readonly`, `classroom.coursework.me.readonly`). OAuth tokens are encrypted at rest (AES-256-GCM).
- **Fallback method:** Email or username + password.
- **Soft-deleted / inactive accounts:** Setting `deleted_at` (non-null timestamp) blocks login, Google OAuth callback, refresh rotation, and active session access, and revokes active sessions. Clearing `deleted_at` (`null`) restores the account.
- **Session management:** Transported via `HttpOnly` cookies (`SameSite=Lax`, `Secure` in production) or `Authorization: Bearer <access_token>` header; `/login` and `/refresh` also return tokens in JSON:
  - `access_token` — JWT, expires in **1 hour** (silently refreshed while the app is active).
  - `refresh_token` — opaque token, **30-day sliding TTL** reset on each refresh, atomically rotated via `/api/auth/refresh`.

### Authorization (RBAC + Permission Scopes)

- Each user has a base role plus optional fine-grained permission strings following a hierarchical `<resource>[.others|.class][.<subresource>].<action>` convention.
- Each CRUD action has its own distinct permission scope (`.view`, `.create`, `.update`, `.delete`; e.g., `assignments.view`, `assignments.create`, `assignments.update`, `assignments.delete`).
  - `.manage` is a shorthand granting **CUD + `.view`** (`.view`, `.create`, `.update`, `.delete`) on that resource, checked after exact overrides so deny-overrides still apply. It never implies `.others.*` or `.class.*`.
  - Multi-level wildcard scopes match by longest prefix (e.g., `gamification.others.badges.view` checks exact override → `gamification.others.badges.*` → `gamification.others.*` → `gamification.*` → role defaults).
- **`.others.*` & `.class.*` placement:**
  - `.others.*` is added only on user-owned resources where visibility differs (`journals`, `checkins`, `assignments`, `gamification`).
  - `.class.*` is applied narrowly where class-wide views are restricted (`journals.class.*`, `assignments.class.view`, `checkins.class.summary`). Transparent class resources (`treasury.view`, `activities.view`, `holidays`, `events`, `announcements`, `albums`, `schedules`, `leaderboards`, `storage`) remain flat.
- **Members & Class Structure:** `GET /api/users` is permission-tiered (`users.view` returns public fields + `positions[]` for active users; `users.list` adds private/admin fields and `includeDeleted`). Optional `nis` and `gender` (`'male' | 'female'`) are stored as display metadata; API routes accept UUID `:id` or `:username`, and frontend URLs always use `:username`.
- **Self-only mutations:** Journal writes, check-ins, and assignment submissions remain strictly self-only; teachers and admins have read-only inspection views.
- Available permissions are **hardcoded** in the codebase to stay aligned with implemented features.
- Admins bypass scope checks as super users.

---

## 2. Check-ins & Streaks

### Dynamic Mode by Day Type

The check-in feature adapts its label and schedule based on whether the current date is a weekday or a weekend/holiday:

| Day Type              | Display Label | Opens At  | On-Time Window    | Late After    | Input Method                      |
| --------------------- | ------------- | --------- | ----------------- | ------------- | --------------------------------- |
| **Weekday**           | _Kehadiran_   | 06:00 WIB | 06:00 – 07:00 WIB | `> 07:00` WIB | App button _(future: ESP32 RFID)_ |
| **Weekend / Holiday** | _Bangun Pagi_ | 00:00 WIB | 00:00 – 06:00 WIB | `> 06:00` WIB | App button                        |

_Note: Checking in at exactly `07:00` (weekday) or `06:00` (weekend/holiday) counts as on time._

### Holiday Management

- Maintain a `holidays` table managed by `admin`.
- Provide a **"Fetch Holiday"** action in the admin panel that fetches Indonesian national holidays from `https://api-hari-libur.vercel.app/api?year=YYYY`, inserts new dates (`source = 'api'`), updates names on existing `api` entries, and leaves `manual` entries untouched.
- Admins can manually add, edit, or remove dates (e.g., school-specific holidays, _class meeting_).

### Streaks & Streak Freeze

- Daily streak increments on on-time check-in and resets if missed or late.
- **Streak Freeze (Duolingo-style):** Users receive **2 Streak Freezes** per month via **monthly auto-refill** _(cron not yet scheduled)_, and can earn extra freezes as **quest rewards** (cannot be purchased with XP).
  - Missed days are lazily reconciled on the next on-time check-in: if enough freezes cover all missed days since the previous on-time check-in, those freezes are consumed (`freeze_used = true`) and the streak continues.
  - If insufficient freezes remain (or the check-in is late), the streak resets (`1` on an on-time check-in after a gap, `0` on a late check-in).

### Notifications

- Mobile push notification **15 minutes before the late cutoff** (06:45 WIB on weekdays, 05:45 WIB on weekends/holidays) if the user has not checked in yet.

---

## 3. Daily Journals

Two daily journal types are planned:

1. **Habit Journal (_Jurnal Kebiasaan_)** — Active year-round.
2. **Ramadan Journal (_Jurnal Ramadan_)** — Active only during Ramadan. _(Pending specification.)_

### Habit Journal Rules

- **Daily target milestone:** **100 points** (students may exceed 100 via bonus actions).
- **Edit lock:** Yesterday's journal becomes **read-only at 03:00 WIB** the following morning (grace window for late sleepers).
- **Reminder:** Mobile push notification around **21:00 WIB** if the day's journal is still empty.
- **Summary & Export:**
  - **Self summary:** `GET /api/users/me/journals/summary` returns server-computed monthly/range aggregates (`averageScore`, `totalScore`, `averageModules`, `perfectDays`, `trackedDays`, `loggedDays`, `moduleProgress[]`, daily `level: 0–4`, and streak).
  - **Peer vs teacher view:** `GET /api/users/:id/journals/summary` returns aggregate stats only for students (`journals.others.summary`, never exposing `proofUrl`, `skipReason`, or prayer flags), and full daily breakdowns for teachers/admins (`journals.others.view`). Single-day detail (`GET /api/users/:id/journals/:date`) requires self or `journals.others.view`.
  - **Class summary & export:** `GET /api/journals/summary` (`journals.class.summary`) returns class-wide totals, `dailyTrend[]`, `studentsOnStreaks`, `moduleProgress[]`, ordered score buckets, and per-student rows (`?search=&sort=`). Backend generates **XLSX** exports via `GET /api/journals/summary/export` (`journals.class.export`); **PDF** recaps are rendered and printed on the frontend from JSON.
- **XP Sync:** Journal submissions award `Math.floor(total_points / 2)` XP via signed delta entries in `xp_logs` so edits/downgrades keep `users.xp` exact without double-awarding. Check-in points sync into the journal when fetched or updated.

### Module 1: Attendance / Early Wake-Up (_Kehadiran / Bangun Pagi_)

- Automatically pulled from the Check-in module.
- **Max points:** `30` (on time).
- **Late penalty:** `-1` point per started hour late, floored at `0` (`Math.max(0, 30 - hoursLate)`).
  - Example (weekday): `07:01` → `29` pts, `08:10` → `28` pts.

### Module 2: Voluntary Worship (_Ibadah Sunnah_)

- **Ideal points:** `20`
- **Core checklist:**
  - _Salat Tahajud_: `+7`
  - _Salat Dhuha_: `+5`
  - _Salat Qobliyah Subuh_: `+4`
  - _Salat Ba'diah Isya_: `+4`
- **Bonus:** Students may log additional _ibadah sunnah_ entries (`+2` each).

### Module 3: Exercise (_Olahraga_)

- **Ideal points:** `25` | **Skipped points:** `3`
- **Fields & Scoring:**
  - Performed (`yes`/`no`/unselected `null`): `null` (`+0`, clears entry via `DELETE /api/journals/:date/exercise`) / `yes` (`+3`) / `no` (`+1`).
  - If `no`: show required textarea _Reason_ (`+2`).
  - If `yes`:
    - **Exercise Type** (categorized Strava-like dropdown grouped by intensity):
      - `[Ringan]` (e.g., Walking, Stretching, Yoga): `+5`
      - `[Sedang]` (e.g., Jogging, Cycling, Badminton, Aerobics): `+7`
      - `[Berat]` (e.g., Futsal, Basketball, Swimming, HIIT, Gym): `+9`
    - **Duration:**
      - `< 10 min`: `+2`
      - `10–19 min`: `+5`
      - `20–39 min`: `+7`
      - `40–59 min`: `+9`
      - `≥ 60 min`: `+12`
    - **Proof** (photo or video upload to RustFS): `+12`

### Module 4: Study (_Belajar_)

- **Ideal points:** `25` | **Skipped points:** `3`
- **Fields & Scoring:**
  - Performed (`yes`/`no`/unselected `null`): `null` (`+0`, clears entry via `DELETE /api/journals/:date/study`) / `yes` (`+3`) / `no` (`+1`).
  - If `no`: show required textarea _Reason_ (`+2`).
  - If `yes`:
    - **Topic** (text input): `+4`
    - **Media / Resource** (rich input): `+2`
    - **Duration:**
      - `< 5 min`: `+1`
      - `5–29 min`: `+2`
      - `30–59 min`: `+4`
      - `60–89 min`: `+6`
      - `≥ 90 min`: `+8`
    - **Start Proof** (photo or video): `+7`
    - **Finish Proof** (photo or video): `+7`

---

## 4. Assignments

- Similar to Google Classroom _Classwork_.
- Contains: `title`, `description`, `deadline`, and `attachments`.
- **Permissions:**
  - `student` (default): View assignments and mark as done.
  - `teacher` & users with `assignments.*` / `assignments.create`: Create, edit, and delete assignments.
- **Google Classroom Sync (One-Way):**
  - Syncs **Classroom → App** read-only using each user's Google OAuth token (no teacher/admin Classroom API access required; refreshes expired access tokens automatically).
  - When `GOOGLE_CLASSROOM_COURSE_ID` is set, fetches directly from that course (`GET /v1/courses/:id`, supporting both students and subject teachers enrolled in multiple courses); when unset, falls back to listing all active enrolled student courses.
  - Triggered automatically on `GET /api/assignments` (best-effort, non-blocking) or manually via `POST /api/assignments/sync-classroom`, protected by a **1-minute cooldown** (`last_classroom_sync_at`) per user.
  - **External (unimported) Classroom work:** Coursework not yet added to `assignments` is **not** auto-inserted into the database; it is returned under `externalClassroom` (cached in memory during the `1m` cooldown) so users with `assignments.create` get an **"Add"** action to import it.
  - **Submission & status sync:** Any Classroom-sourced item (`source = 'classroom'` or external) redirects students to `classroom_url` instead of local upload or manual mark-as-done (`400` on `POST/DELETE /:id/done`). Completion status (`TURNED_IN`/`RETURNED` vs reclaimed) and XP (`+25` / `+35` early bonus or negative reversal) for imported Classroom assignments update automatically during sync.

---

## 5. Announcements

- **Permissions:** `teacher` and users with the appropriate scope (`announcements.create`, `announcements.update`, `announcements.delete`, `announcements.manage`, or `announcements.*`) can manage announcements.
- **Delivery:** Publishing a new announcement dispatches best-effort **mobile push notifications** (FCM HTTP v1, auto-pruning stale tokens) and **email** (Resend batch API, HTML-escaped) to all active students, returning a delivery summary without failing announcement creation if dispatch is unconfigured or errors.
- **Scheduled Reminders:** Announcements can include an optional `reminder_at` timestamp; a daily `19:00 WIB` `Bun.cron` job sends push + email reminders the evening before (claiming `reminded_at` atomically so restarts never send duplicates).
- **Interactive To-Do List:** Announcements can optionally include a checklist so students can personally track required items.
- **Event RSVP (_"Ikut"_):** Announcements can optionally enable an **RSVP / "Ikut"** toggle so students can confirm attendance for optional/out-of-school class activities (e.g., _"Ngopi pagi di Pantai"_), with a visible attendee list/count.

---

## 6. Class Treasury (_Kas Kelas_)

- Transparent ledger: all students can **view** income, expenses, dues grid, and payment history.
- Users with treasury permissions (`treasury.create`, `treasury.update`, `treasury.delete`, or `treasury.manage`) record transactions and configure settings.
- **Settings:** `weekly_fee` (default `Rp5,000`), `start_date` (earliest billable ISO week), and `kas_day` (default `'friday'`, ideal weekly collection day).
- **Weekly `kas_date` Override:** Treasurers may reschedule a specific week's collection date via `treasury_week_overrides` (allowed to cross past Sunday). Effective `kas_date` = `override.kas_date ?? dateOfDayInIsoWeek(year, week, kas_day)`.
- **FIFO Payment Allocation:** Student *Kas Mingguan* payments are recorded via `POST /api/treasury/transactions` (`type = 'income'`, `category = 'Kas Mingguan'`, `userId` required, any `amount >= 1`). Backend replays that student's linked payments ordered by `(transaction_date ASC, created_at ASC)` across oldest unpaid weeks (`treasury_due_allocations`), marking weeks `unpaid`, `partial`, or `paid`.
  - **Excess / advance payments** are held as `creditBalance` (not pre-allocated into future weeks) to stay accurate across future `weekly_fee` changes.
  - **On-time deadline & XP:** Compare the covering transaction's `transaction_date` (not `created_at`) against `max(weekSunday, effectiveKasDate)` (WIB). Award `+15 XP` on time or `+5 XP` late only when a week transitions to fully `paid` (adjusted via delta `xp_logs` on edit/delete).
- **Read-only Monthly Grid:** `GET /api/treasury/dues?month=YYYY-MM` returns a student × week status matrix (`paid` on-time/late, `partial`, `unpaid`), `creditBalance`, and effective `kasDate`. Clicking a cell inspects linked transaction(s).
- **Summary & Export:** `GET /api/treasury/summary` includes `duesIncome`, `otherIncome`, `totalExpenses`, `balance`, `weeklyFee`, `startDate`, `kasDay`, and `currentWeek` paid/unpaid counts. Backend exports zero-dependency **XLSX** (`Summary` + `Transactions` sheets); **PDF** recaps are printed on the frontend from JSON.

---

## 7. Profile & Gamification

### Profile (Discord-inspired)

- Editable fields: `avatar`, `bio`, `username`, `profile_color`, `profile_decoration` (avatar frames, banners, accent colors, custom titles).
- **Locked field:** `display_name` (stores the user's real name and cannot be edited by the user).
- Decorations are unlocked via Achievements or level milestones.

### Experience Points (XP)

| Action                      | XP Reward                                           |
| --------------------------- | --------------------------------------------------- |
| On-time Check-in            | `+15 XP`                                            |
| Late Check-in               | `+5 XP`                                             |
| Habit Journal submission    | `+1 XP` per `2` journal points (`100 pts = +50 XP`) |
| Complete Assignment         | `+25 XP` (bonus `+10 XP` if completed ≥ 24h early)  |
| Pay weekly treasury dues    | `+15 XP` on time (through Sunday `23:59 WIB`) / `+5 XP` overdue |
| Daily Quest completed       | `+30 XP`                                            |
| Weekly Quest completed      | `+100 XP`                                           |
| Achievement unlocked        | `+50` to `+250 XP` (by rarity/tier)                 |

### Badges (Cosmetic & Fun Status)

Purely cosmetic identifiers displayed on the profile for unique moments, habits, or rankings:

- **Deadlines:** _Detik-detik Terakhir_ (submit ≤ 1h before deadline), _Clutch Player_ (submit ≤ 5m before deadline), _Jalur Langit_ (check in at the final minute before late).
- **Sleep & Habits:** _Burung Hantu_ (submit journal 01:00–02:59 WIB), _Kalong RPL_ (submit past midnight 5 days straight), _Early Bird_ (check in 06:00–06:10 WIB on 5 consecutive weekdays), _No Skip Day_ (no skip reasons for 1 week), _Pemalas_ (empty journal for 1 full month), _Atlet Rebahan_ (select "No Exercise" 7 days straight).
- **Social & Treasury:** _Wong Jago_ (reach Top 1 XP Leaderboard), _Sultan Kelas_ (pre-pay treasury for 1 semester), _Bendahara Paling Sabar_ (log 20 treasury entries), _Anti Ketinggalan_ (complete 5 announcement checklists before H-0).
- **Misc:** _Pejuang Bazar_ (record a class Bazaar order), _Collector_ (unlock 10 badges).

### Achievements (Cumulative & Rewarded)

Tiered milestones (Bronze / Silver / Gold) rewarding **XP and profile decorations**:

- **Check-ins & Streaks:** _Penjaga Pagi_ (10 / 30 / 100 on-time check-ins), _Unstoppable_ (7 / 14 / 30-day streak), _Comeback Kid_ (save streak with Streak Freeze 3 times).
- **Habit Journal:** _Maraton Kebiasaan_ (500 / 1,500 / 3,000 total journal pts), _Hari Sempurna_ (hit ≥ 100 pts 5 / 15 / 30 times), _Ahli Ibadah_ (complete all 4 core sunnah prayers for 7 / 21 / 30 days), _Extra Mile_ (log 20 extra sunnah entries), _Atlet RPL_ (10 / 25 / 50 verified workouts), _Kutu Buku / Tukang Ngoding_ (10 / 25 / 50 total study hours).
- **Assignments & Treasury:** _Penakluk Tugas_ (complete 10 / 25 / 50 assignments), _Proaktif_ (submit ≥ 24h early 5 / 15 times), _Warga Taat Kas_ (pay treasury on time 4 / 12 / 24 weeks straight).
- **Quests & Profile:** _Pemburu Misi_ (complete 10 / 30 / 75 quests), _Rasa Punya Identitas_ (customize avatar, bio, color, and decoration).

### Adaptive Quests (Daily & Weekly)

Dynamically generated based on each student's real-time state, awarding XP and occasional cosmetics:

- **Assignments & Announcements:** _Kejar Deadline_ (triggered when a task is due in ≤ 24h), _Cicil Lebih Awal_ (triggered when a new task is published: finish within 48h), _Anti Ketinggalan_ (complete an active announcement checklist before H-0).
- **Journal & Check-in Behavior:** _Bangkit Lagi_ (if yesterday's journal was empty: finish all 4 modules today), _Balas Dendam Pagi_ (if yesterday's check-in was late: check in on time today), _Jangan Rebahan Terus_ (if no exercise in the last 3 days: exercise ≥ 15 min today), _Pemanasan Poin_ (if weekly journal average is below class average: hit 100 pts today), _Eksplorasi Sunnah_ (if core sunnahs are frequently maxed: add 1 extra sunnah today).
- **Treasury & Events:** _Lunasi Kas_ (active from the week's `effectiveKasDate` through due deadline `max(weekSunday, effectiveKasDate)` if weekly fee is unpaid), _Kejar Bonus Event_ (triggered when an Event multiplier is active: earn ≥ 100 journal pts).

### Leaderboards

Separated into 4 categories and **tracked per month** (a new board starts at `00:00 WIB` on the 1st of each month). Previous months are **archived and remain viewable by all students** rather than overwritten.

Categories:

1. By **Total XP**
2. By **Assignment Completion Points**
3. By **Habit Journal Points**
4. By **Streaks**

**Sorting & Tie-Breaker Order:**

1. **Primary metric** (`DESC` — highest XP, points, or streak count first).
2. **Timestamp / creation date** (`ASC` — earlier achievement/check-in timestamp wins).
3. **`display_name`** (`ASC` — alphabetical A–Z).

_Example (Streaks):_

- Arya (`2` streaks, checked in at `06:50`) vs. Budi (`2` streaks, checked in at `06:30`) → **Budi**, then **Arya**.
- Arya (`3` streaks, checked in at `06:40`) vs. Budi (`3` streaks, checked in at `06:40`) → **Arya**, then **Budi**.

### Gamification Delivery & Unseen Awards

- **Hardcoded Catalogs + Trigger Engine:** Badges, achievements, quests, and decorations live in TypeScript catalogs (`apps/api/src/lib/gamification/catalog/*`) alongside their subscribed `triggers` and pure evaluation rules; the database stores only user state and incremental `user_stats` counters.
- **Inline Popups:** Relevant mutations flush updates in one batch transaction (decorations included atomically with achievement unlocks) and attach an optional top-level `gamification` payload (`xpGained`, progressed/completed `quests`, unlocked `achievements`, `badges`, `decorations`) consumed globally by web and mobile popup queues.
- **Out-of-Request Awards:** Monthly cron badges (`wong-jago`, `pemalas`) persist with `seen_at = null`, create a `badge_awarded` notification inbox entry + push notification, and are surfaced via `GET /api/gamification/unseen` + `POST /api/gamification/unseen/ack`.

### Events

- Admins can schedule time-bounded events with point multipliers (`journal`, `checkin`, `assignment`, or `all`; e.g., _November Special: `1.5x` Habit Journal points_).
- Highest active multiplier applies (`max`), cached in memory for 30s and invalidated immediately on event create/update/delete; overlapping schedules return non-blocking `warnings`.
- Applies to live base XP in journals (stored in `journals.multiplier`), check-ins, and assignments — not quest or achievement rewards.

---

## 8. Activities (_Kegiatan_)

An extensible module for temporary or seasonal class events. Sub-features can be added as needed and locked to read-only once concluded.

### Bazaar Orders

- Viewable by all users with `activities.view`; editable only by users with `activities.create` while the `bazaar` activity status is `active` (setting `status = 'archived'` locks all order mutations to `400` read-only).
- Fields: `buyer_name`, `seller_name`, `food_qty`, `drink_qty`, `food_flavors` (normalized `pedas`, `balado`, `manis`, `original`, or mixed `pedas+manis`), `price` (`5,000 × (food_qty + drink_qty)`), `location`, `notes`, and `done`.
- Recording a bazaar order triggers the `bazaar.order_recorded` gamification event and awards the _Pejuang Bazar_ badge.

---

## 9. Albums

A shared class gallery for storing photos and videos from class activities and memories.

- **Permissions:**
  - All users (`student`, `teacher`, `admin`) have `albums.view` by default to browse and view albums and their media.
  - Managing albums and media uses granular permission scopes:
    - `albums.create` — Create new albums.
    - `albums.update` — Edit album metadata (title, description, cover).
    - `albums.delete` — Delete albums or remove media items.
    - `albums.upload` — Upload photos or videos into an album.
    - `albums.*` — Grants all album actions.
  - Admins bypass scope checks as super users.
- **Media & Storage:**
  - Supports **photos and videos**, uploaded to the **RustFS** `public` bucket under `album/<userId>/`.
  - Database stores only canonical object keys (`cover_key`, `object_key`) and resolves full public URLs (`coverUrl`, `url`) at read time via `S3_PUBLIC_URL` (or `S3_ENDPOINT`/`S3_PUBLIC_BUCKET`, `null` when unconfigured).
  - Deleting an album or media item performs best-effort cleanup of the associated RustFS object(s) after DB commit (never failing the delete if storage is unconfigured or errors); removing a media item matching `cover_key` clears the cover automatically.

---

## 10. Schedules (_Jadwal Pelajaran & Jadwal Piket_)

Publicly viewable class schedules (no authentication required to view).

- **Class Schedule (_Jadwal Pelajaran_):** Weekly timetable of subjects, time slots, and teachers/rooms per day (`Monday`–`Friday` / `Saturday`).
- **Duty Schedule (_Jadwal Piket_):** Daily list of students assigned to class cleaning/duty duties.
- **Replace Semantics & Validation:**
  - All `PUT` endpoints run inside a single transaction and accept an optional `day` field to replace just one day (omitting `day` replaces the full week).
  - `PUT /slots` allows updating slot templates freely even when existing lessons reference older periods; orphaned lessons degrade gracefully to `startTime: null`, `endTime: null`, `slots: []` on read.
  - `PUT /lessons` validates all referenced periods against existing `'lesson'` slots and rejects overlapping ranges; `PUT /duty` validates active (non-deleted) users.
- **Permissions:**
  - **Viewing:** Public (no login required).
  - **Editing:** Requires authentication and the matching permission scope (`schedules.lessons.update` / `schedules.duty.update`, or wildcard `schedules.*`). Admins bypass scope checks.
