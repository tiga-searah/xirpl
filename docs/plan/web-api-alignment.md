# Web Frontend & API Alignment Plan

Working doc tracking gaps between legacy frontend (`refactor/frontend-sveltekit` branch, `apps/web/src`) and current `apps/api/src/routes`.
Goal: keep all data aggregation on the backend; frontend renders charts, stats, and lists without recalculating domain data.

## Status

Specs updated (`docs/specs/{core,database,api}.md`) — awaiting review before `apps/api` implementation.

## Gap Matrix

| Feature / Old Web File | Missing / Mismatched in Current API | Old Frontend Calculation to Drop | Recommendation | Decision |
| --- | --- | --- | --- | --- |
| **Student Habit Recap & Calendar**<br>`HabitJournal.svelte`, `HabitStats.svelte`, `ProfileStats.svelte` | `GET /api/journals/recap` requires `journals.recap` (`403` for students). No self monthly recap endpoint. | `dailySeries`, `averageScore`, `totalScore`, `levelsByDay`, `perfect` day count, `streakForCheckStatus` (`habit-data.ts:132`). | **Change API.** Add `GET /api/journals/me/recap?month=YYYY-MM` (or allow `journals.view` to read own recap only) returning server-computed `averageScore`, `totalScore`, `averageModules`, `perfectDays`, `trackedDays`, `loggedDays`, `scores[]` (with `level: 0-4`), and `streak`. | Open |
| **Admin Habit Dashboard**<br>`AdminDashboard.svelte`, `habit-admin.ts`, `chart-utils.ts` | `recapResponse.summary` lacks `dailyTrend[]`, `studentsOnStreaks`, `totalScore`, `totalModules`, and `moduleProgress[]` (`collected`, `target`, `pct`). No `search`/`sort` query. | Averages, sums, `computeModuleProgress()` (`chart-utils.ts:29-56`), `perfect`/`tracked`/`logged` filters (`habit-admin.ts:229-230`), `filterAndSortMemberRows()` (`admin-utils.ts:12-38`). | **Change API.** Extend `GET /api/journals/recap` `summary` with `dailyTrend[]`, `studentsOnStreaks`, `totalScore`, `totalModules`, `moduleProgress[]`, and ordered bucket array (`0-20`...`81-100`). Add `moduleProgress[]`, `trackedDays`, `loggedDays`, and day `level` per student, plus `?search=&sort=`. | Open |
| **Profile & Public Profile Stats**<br>`profile/+page.svelte`, `users/[id]/+page.svelte` | `GET /api/users/me` and `GET /api/users/:id` lack `rank`, `totalStudents`, `perfectDays`. Old web fetches whole leaderboard just to compute rank & `entries.length`. | `entries.length`, `entries.find(e => e.user_id === id)`, `perfectDays` filter (`ProfileStats.svelte:26-28`). | **Change API.** Add `rank`, `totalStudents` (and optional `monthlyScore`, `perfectDays`) to `GET /api/users/me` and `GET /api/users/:id`, or add `self` + `totalStudents` on `GET /api/leaderboards`. | Open |
| **Bazaar Orders Summary & Grouping**<br>`BazzarOrdersView.svelte`, `orders.ts` | `GET /api/activities/bazaar/orders` returns flat paginated `data[]` + `meta.totalRevenue` only. Pagination breaks client-side totals/grouping/sorting. | `groupByItem()`, `groupByStudents()`, `computeOrderTotals()`, `sortOrders()` (`orders.ts:207-332`), hardcoded `Rp5.000` (`orders.ts:235,248`). | **Change API.** Add `?sortBy=&sortDir=` and `GET /api/activities/bazaar/summary?groupBy=item\|seller` (counts, food/drink sums, revenue, done count, `unitPrice`), or include `meta.unitPrice` + `meta.totals` alongside grouped endpoint. | Open |
| **Treasury Monthly Grid**<br>`KasSpreadsheet.svelte` | `GET /api/treasury/dues` is single ISO week (`?year=&week=`). `summary` gives `totalIncome`/`totalExpenses`/`balance`, not split by `Kas Mingguan` vs other income. | `iuranTotalKas`, `otherIncomeTotal`, `otherExpenseTotal`, `grandTotalKas`, per-student `paidWeeks`/`totalWeeks`, `complete`/`unpaid` filter (`KasSpreadsheet.svelte:143-183`). | **Change API.** Add `?month=YYYY-MM` (student x week matrix + per-student `paidWeeks`, `totalWeeks`, `totalPaid`, `status` + `?search=&status=`), and add `duesIncome` / `otherIncome` breakdown to `GET /api/treasury/summary`. | Open |
| **Student Directory Dropdowns**<br>`SellerCombobox.svelte`, `funds/+page.server.ts`, `LeaderboardBoard.svelte` | `GET /api/users` requires `users.list` (admin/teacher only). Old web hits `api.users.students.get()`. | Mapping avatars into a `Map` on `LeaderboardBoard.svelte:69-71`. | **Split.** Adjust frontend for Leaderboard (`avatarUrl` already inline) and Bazaar/Treasury (dues + transactions already embed `student` summary). Change API only if non-admin `activities.create` users need seller autocomplete (`GET /api/users/directory` returning `{ id, username, displayName, avatarUrl }`). | Open |
| **Schedules**<br>`schedules/timeline.ts`, `today-schedule.ts` | `GET /api/schedules/lessons` already resolves `startTime`, `endTime`, `slots[]`. No `subjectCount`/`timeRange` metadata. | `getScheduleStats()` (`timeline.ts:32-47`), `buildTimelineItems()` break splitting, `calculateLessonProgress()`, 18:00 next-day rollover. | **Adjust frontend** for live progress bar & timeline interleaving (pure UI/clock logic). Optional **Change API** for `meta: { subjectCount, startTime, endTime }` or `GET /api/schedules/today`. | Open |
| **Check-ins & Streak**<br>`NavBar.svelte`, `HabitJournal.svelte` | Old web calls `api.checkins.streak` + 2 months of `api.checkins.recap` to recompute streak client-side. | `streakForCheckStatus()` (`habit-data.ts:132`), `isLateCheck()`, `lateLabel()`, `attendanceWindow()`. | **Adjust frontend.** `GET /api/checkins/today` already owns `mode`, `label`, `isOpen`, `opensAt`, `lateAfter`, `isHoliday`, `streakAlert`; `GET /api/checkins/history` already returns `streakCount`, `streakFreezes`, `xp`. | Open |
| **Leaderboard Board**<br>`LeaderboardBoard.svelte` | API uses `category=xp\|assignments\|journal\|streaks` (single `score` field), not `points` + `streak` together; `archived` flag replaces old `isBonusMonth`. | Avatar join map (`LeaderboardBoard.svelte:69-71`), `remaining = list.filter(rank > 3)`. | **Adjust frontend.** Map `displayName`/`avatarUrl`/`score` directly. Only change API if podium needs both `xp` and `streakCount` in one row. | Open |
| **Auth / Storage / Notifications / Albums**<br>`api.ts`, `HabitNotifications.svelte`, `AlbumModal.svelte` | Path/contract renames only: `/me` -> `/api/users/me`, `/s3/upload` -> `/api/storage/presign/*`, `/notifications/subscriptions` -> `/api/notifications/devices`, `/calendar/holidays` -> `/api/holidays`, `snake_case` -> `camelCase`, `nis` dropped. `albums` already returns `mediaCount`. | None. | **Adjust frontend.** Rewire Eden Treaty client + global `response.gamification` popup interceptor + `/api/gamification/unseen` boot check. | Open |

## Proposed API Changes (Backend-Only Aggregation)

1. **Journals** — `GET /api/journals/summary` (class, `journals.class.summary`) + `GET /api/journals/summary/export` (`journals.class.export`) + `GET /api/users/:id/journals/summary` (`me` = self full, peer = aggregate only, teacher = full). Extend class summary with `dailyTrend[]`, `studentsOnStreaks`, `totalScore`, `totalModules`, `moduleProgress[]`, ordered buckets; per-student `moduleProgress[]`, `trackedDays`, `loggedDays`, day `level`, `?search=&sort=`.
2. **Treasury** — extend `GET /api/treasury/summary` with `duesIncome`, `otherIncome`, `currentWeek: { paidCount, unpaidCount }`. Move per-user dues to `GET /api/users/:id/treasury/dues`. *(Monthly dues matrix `?month=YYYY-MM` deferred for discussion.)*
3. **Bazaar Orders** — `GET /api/activities/bazaar/summary` (`unitPrice`, `totals`, `byItem[]`, `bySeller[]`) + `?sortBy=&sortDir=` on `GET /api/activities/bazaar/orders`.
4. **Gamification Summary** — `GET /api/users/:id/gamification/summary` (includes `rank`, `totalStudents`, `xp`, `streakCount`, `streakFreezes` self/admin only, `badges`/`achievements`/`quests` counts, `unseenCount` self only). Keeps `/api/users` thin.
5. **Assignments Summary** — `GET /api/users/:id/assignments/summary` (self/teacher: `{ total, completed, pending, overdue, dueSoon }`) + `GET /api/assignments/summary` (class, `assignments.class.view`) + `GET /api/assignments/:id/submissions` (teacher completion roster).
6. **Check-ins Summary** — `GET /api/users/:id/checkins/summary` (self/teacher) + `GET /api/checkins/summary` (class, if needed by teacher view).
7. **Users `nis` column** — add nullable unique `nis` column to `users` (display info on profile & lists like leaderboard; API routes still use UUID `:id` or `:username`; frontend URLs always use `:username`).
8. **Schedules** — add `meta: { subjectCount, startTime, endTime }` on `GET /api/schedules/lessons`.
9. **Storage private proofs** — update `storage/service.ts:125` guard from `journals.recap` to `journals.others.view`.
10. **Leaderboard** — keep single `score` field per `category` (`streakCount` only on `category=streaks`). Include `nis` on entry rows.

## Planned Frontend Adjustments

- Delete `habit-data.ts` client-side streak/score/level calculations (`streakForCheckStatus`, `computeDayScore`, `levelsByDay`, `dailySeries`).
- Delete `chart-utils.ts` `computeModuleProgress` (keep SVG geometry only: `computeRadarLayout`, `computeBarChartLayout`, `computeNiceTicks`).
- Delete `orders.ts` client-side `groupByItem`, `groupByStudents`, `computeOrderTotals`, `sortOrders`, hardcoded `Rp5.000`.
- Delete `KasSpreadsheet.svelte` client-side sum/filter calculations.
- Rewire Eden Treaty routes/casing and add global `response.gamification` popup handler + `/api/gamification/unseen` boot fetch.

## User-Scoped Routes (`/api/users/:id/<feature>`)

**Decided:**
- Use nested `/api/users/:id/<feature>` routes for another user's resources instead of `?userId=` / `?scope=` ownership query params.
- Keep query params for real filters/search/sorting (`?search=`, `?month=`, `?from=`, `?to=`, `?status=`, `?sortBy=`, `?sortDir=`).
- Keep mutations self-only for journals, check-ins, and assignment submissions.
- Include teacher/admin views (`GET /api/assignments/:id/submissions`, per-user journal/check-in detail).

Proposed visibility tiers (pending confirmation):

| Route | Student (peer view) | Teacher / Admin (`journals.recap` / `users.list`) | Notes |
| --- | --- | --- | --- |
| `GET /api/users/:id/journals/summary` | Aggregate stats only | Full (incl. daily breakdown, worship/exercise/study, proofs) | Replaces `/journals/recap?userId=`. Never expose `proofUrl` / `skipReason` / prayer flags to peers. |
| `GET /api/users/:id/journals/:date` | No (`403`) | Yes (`journals.recap`) | Private day entries (proofs, skip reasons, sunnah prayers). |
| `GET /api/users/:id/checkins` | No (`403`) | Yes (`journals.recap`) | Exact tap times / late flags are teacher-only. |
| `GET /api/users/:id/gamification/badges` | Yes (`gamification.view`) | Yes | Public medals showcase on profile. |
| `GET /api/users/:id/gamification/achievements` | Unlocked only (`gamification.view`) | Yes | Unlocked showcase only for peers (no progress bars). |
| `GET /api/users/:id/gamification/xp-logs` | No (`403`) | Admin/self only | Audit history stays private. |
| `GET /api/users/:id/assignments` | No (`403`) | Yes (teacher/admin) | Hide classmate completion status from peers. |
| `GET /api/assignments/:id/submissions` | No (`403`) | Yes (`assignments.create` or `journals.recap`) | Assignment completion roster for teachers. |
| `GET /api/users/:id/treasury/dues` | Yes (`treasury.view`) | Yes | Transparent class ledger; replaces `?userId=` on `GET /api/treasury/dues`. |

Note: All `/api/users/:id` and `/api/users/:id/...` routes share the `:id` param name (avoiding Elysia/Eden Treaty type collision `elysiajs/elysia#1298`) and resolve `'me'`, UUID, or username via `resolveTargetUser` (admin mutations keep UUID validation).

## Permission Scope Redesign

Confirmed rules (implementation touches `constants.ts`, `utils/permissions.ts`, all route guards, `auth-utils.test.ts`, and specs):

- **Hierarchical prefix wildcards:** upgrade `evaluatePermission` / `isValidPermissionScope` (`apps/api/src/lib/utils/permissions.ts`) from 1-level (`resource.*`) to multi-level longest-prefix matching (exact override → longest wildcard override → role defaults).
- **`.others` placement (decided):** `<resource>.others[.<subresource>].<action>` (e.g. `gamification.others.badges.view`).
- **`.edit` → `.update` + `.manage` (decided):** rename `.edit` to `.update` across all scopes; `.manage` = shorthand for **CUD + `.view`** (`.view`, `.create`, `.update`, `.delete`), checked after exact override so deny-override still works; does not imply `.others.*` or `.class.*`.
- **Three-tier symmetry for `journals` (decided: `class`):**
  - Self: `journals.view`, `journals.submit`, `journals.summary`
  - Others: `journals.others.summary` (peer aggregate only), `journals.others.view` (teacher full daily entries + proofs), `journals.others.*`
  - Class: `journals.class.summary` (class-wide summary), `journals.class.export` (XLSX), `journals.class.*`
- **Scope restraint (decided: narrow `.class.*`):** add `.others.*` only on user-owned resources where visibility differs (`journals`, `checkins`, `assignments`, `gamification`, `treasury` dues); add `.class.*` only where class views are restricted (`journals.class.*`, `assignments.class.view`). Keep transparent class-wide resources (`treasury.view`, `activities.view`, `holidays`, `events`, `announcements`, `albums`, `schedules`, `leaderboards`, `storage`) flat.

## Members & Class Structure

Decided (`/api/users` + `/api/users/structure`, replaces separate `/users/directory`):

- **List (`GET /api/users`, permission-tiered):**
  - `users.view` → public fields (`id`, `username`, `displayName`, `nis`, `avatarUrl`, `profileColor`, `role`, `positions: { id, title }[]`, active only).
  - `users.list` (or `users.others.view`) → adds `email`, `lastClassroomSyncAt`, `lastSeenAt`, `lastSignedInAt`, `streakFreezes`, `deletedAt`, `includeDeleted`.
  - Filters: `?role=`, `?search=` (name/username/nis), `?position=` (case-insensitive match via `EXISTS` subquery — no row dupes), `?hasPosition=true` (officers only), `?sortBy=displayName|nis|xp|streakCount`, `?sortDir=asc|desc`.
- **Class structure tree (`class_positions` table):**
  - Columns: `id` (uuid PK), `title` (text), `parentId` (nullable self-FK `onDelete: 'set null'`), `userId` (nullable FK → `users.id` `onDelete: 'set null'`, supports vacant seats & multi-seat titles), `sortOrder` (int default 0), `createdAt`, `updatedAt`.
  - Endpoints:
    - `GET /api/users/structure` (`users.view`) — server-built nested tree (`children[]` with embedded public `user | null`).
    - `POST /api/users/structure` (`201`), `PATCH /api/users/structure/:id` (cycle-checked `parentId`), `DELETE /api/users/structure/:id` — gated by `users.structure.manage`.
- **Specs sync:** update `docs/specs/{api,core,database}.md` once remaining open items are confirmed.

## Treasury Payment Allocation

Decided — replaces checkbox-style per-week `payDue` (`1 tx : 1 due`) with amount-based FIFO allocation (`1 tx : many dues`, `many txs : 1 due`):

- **Input:** single `POST /api/treasury/transactions` (`type: 'income'`, `category: 'Kas Mingguan'`, `userId` required, any `amount >= 1`, `transactionDate` defaults to today WIB). Drop `POST /api/treasury/dues/:id/pay` (clean cutover).
- **Settings (`treasury_settings`):** keep `weeklyFee`, add `startDate` (`date`, earliest billable ISO week) and proposed `kasDay` (`dayOfWeekEnum`, default `'friday'`).
- **Allocation model:**
  - Keep `treasury_dues` (`amountDue`, add `amountPaid` + `'partial'` enum status; drop single `transactionId` FK).
  - Add `treasury_due_allocations` (`transactionId`, `dueId`, `amount`, `createdAt`).
  - Run `recomputeStudentDues(userId, tx)` on create/update/delete of any linked `Kas Mingguan` income transaction: clear & replay that student's payments ordered by `(transactionDate ASC, createdAt ASC)` against oldest unpaid weeks first.
- **Late detection:** compare the covering transaction's `transactionDate` (not `createdAt`) against due deadline (`max(weekSunday, effectiveKasDate)` if overrides may cross Sunday). Award XP (`+15` on-time / `+5` late) only when a week reaches `amountPaid >= amountDue`, via delta `xp_logs`.
- **Excess / advance payment (decided):** hold as `creditBalance` (no pre-allocating future weeks; protects against future `weeklyFee` changes).
- **Read-only monthly grid:** `GET /api/treasury/dues?month=YYYY-MM` (+ `?search=&status=`) returns matrix + `creditBalance` + effective `kasDate`.
- **Frontend shift:** replace clickable checkboxes with a "Record Payment" modal (student, amount, date, quick-fill chips `1w`/`2w`/`4w`/`clear arrears`); turn the monthly grid into a read-only visualization (`paid on-time`, `paid late`, `partial`, `unpaid`, `credit`), clicking a cell opens linked transaction(s).
- **Weekly `kasDate` override (decided):**
  - Add `treasury_week_overrides` (`(periodYear, periodWeek)` PK, `kasDate`, optional `reason`, `updatedBy`, `updatedAt`).
  - Effective `kasDate` = `override?.kasDate ?? dateOfDayInIsoWeek(year, week, settings.kasDay)`.
  - Overrides allowed past Sunday; on-time XP cutoff = `max(weekSunday, effectiveKasDate)`.
  - Endpoints: `PUT /api/treasury/weeks/:year/:week`, `DELETE /api/treasury/weeks/:year/:week` (`treasury.manage`); effective `kasDate` returned inline in `GET /api/treasury/dues?month=YYYY-MM`.
  - `lunasi-kas` quest active from `effectiveKasDate` through `max(weekSunday, effectiveKasDate)`.

## Open Questions

None — all alignment decisions locked and synced into `docs/specs/{core,database,api}.md`.

## Decision Log

- Initial draft created from legacy frontend (`refactor/frontend-sveltekit` branch, `apps/web/src`) vs `apps/api/src/routes` analysis.
- Decided: prefer `/api/users/:id/<feature>` over `?userId=` / `?scope=` ownership query params; keep mutations self-only for journals, check-ins, and assignment submissions; include teacher views (`GET /api/assignments/:id/submissions`, per-user journal/check-in detail).
- Decided: peer `GET /api/users/:id/journals/summary` returns aggregate only; peer `GET /api/users/:id/gamification/achievements` returns unlocked only; treasury per-user dues move from `?userId=` to `GET /api/users/:id/treasury/dues`.
- Decided: Option A for journals summary — `GET /api/journals/summary` (class), `GET /api/journals/summary/export` (class XLSX), `GET /api/users/me/journals/summary` (self, reuses `/api/users/:id/journals/summary`).
- Decided: permission scope segment order `<resource>.others[.<subresource>].<action>`; rename `.edit` → `.update`; `.manage` grants `.view` + `.create` + `.update` + `.delete` (checked after exact override).
- Decided: use `class` (not `global`) for class-wide segment; apply `.class.*` narrowly (`journals.class.*`, `assignments.class.view` only).
- Decided: add `/summary` to all requested modules (`journals`, `treasury`, `bazaar`, `gamification`, `assignments`, `checkins`); place `rank`/`totalStudents` on `gamification/summary` (not `/users`); add back `nis` as display field (frontend routes always use `username`); keep single `score` on leaderboard; add `meta` on `schedules/lessons`; update `storage/service.ts:125` to `journals.others.view`.
- Decided: mount Members & Class Structure under `/api/users` (permission-tiered) and `/api/users/structure` (`users.structure.manage`); include `positions[]` and optional `?position=` / `?hasPosition=` (`EXISTS` filter).
- Decided: treasury FIFO allocation + `treasury_due_allocations` (drop `POST /api/treasury/dues/:id/pay`), `treasury_settings.startDate`, excess held as `creditBalance`, read-only monthly grid (`GET /api/treasury/dues?month=YYYY-MM`).
- Decided: `kasDay` default `'friday'`, `treasury_week_overrides` allowed past Sunday (deadline extends to `max(weekSunday, effectiveKasDate)`), `lunasi-kas` active from `effectiveKasDate` through deadline.
- Synced `docs/specs/{core,database,api}.md`.
