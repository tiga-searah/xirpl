# Web Frontend Specification (`frontend-web.md`)

> Rewrite specification for `apps/web` (SvelteKit + Svelte 5). Uses `../xirpl.old/apps/web` strictly as a domain/UX reference, not a codebase to refactor.
> All dates, deadlines, reset windows, and timestamps MUST display in **WIB (`Asia/Jakarta`, UTC+7)**.
> All domain aggregations, totals, ranks, streaks, scores, and groupings come from `apps/api`; the frontend MUST only render and format server data (no recalculation of domain math).

---

## 1. Tech Stack & Dependencies

| Concern | Choice | Notes |
| --- | --- | --- |
| Framework | **SvelteKit 3** + **Svelte 5** (runes) | `@sveltejs/adapter-bun` |
| Styling | **Tailwind CSS v4** | CSS-first `@theme inline` tokens in `src/routes/layout.css` |
| UI Primitives | **`shadcn-svelte`** | Source-owned under `src/lib/components/ui/*`, customized once to tactile Duolingo system |
| Icons | **`@tabler/icons-svelte-runes`** | Single-color inheriting current semantic token |
| Fonts | **`Fredoka`** + **`DM Sans`** | `@fontsource-variable/fredoka`, `@fontsource-variable/dm-sans` (`Lexend` / `Funnel Display` dropped) |
| Theme / Motion | **`mode-watcher`** + View Transitions | Light/dark toggle + day-theme palette switching |
| Toasts | **`svelte-sonner`** | XP gain ticks, action confirmations, API errors |
| Charts | **`layerchart`** | Render-only from backend arrays (zero domain aggregation) |
| API Client | **`@elysia/eden`** (Eden Treaty) | End-to-end typed against `apps/api` `App` type |
| Forms | **Plain Svelte 5 `$state`** | Lightweight client hints + API `422` field error mapping (no extra schema library) |
| PDF Recap | **`@media print` views** | Dedicated print layouts from JSON (no PDF library) |
| Tests | **Vitest** + **Playwright** | Pure helper unit tests + critical-flow E2E smoke tests |

---

## 2. Visual Design System (Tactile Duolingo)

Keep the joyful, tactile **Duolingo** shape language already echoed across check-ins, streaks, quests, and XP — enforced through one strict token system so every screen feels designed as one product.

### Discipline Rules

- Start inside the task; pair every KPI/status with evidence (timestamp, delta, count, or link).
- No decorative clutter: no eyebrow kickers, no `01/02` numbering, no uppercase tracked mono labels, no card-trio filler, no ambient glow, no blurred drop shadows.
- All color, border, radius, and ledge values flow from semantic CSS tokens — never raw hex colors or ad-hoc shadow classes inside feature components.
- Sentence case everywhere. Minimum readable font size `14px` body (`12px` reserved for timestamps, axis ticks, and dense table metadata).

### Elevation & Shape Ladder (3 Levels)

Every surface and control uses solid, blur-free bottom ledges:

| Level | Rule | Used On | Interaction |
| --- | --- | --- | --- |
| **0 · Flat** | `border-2`, `shadow: none` | Nested tiles, inputs, textareas, selects, list rows, heatmap cells | Focus ring (`--ring`) only |
| **1 · Surface** | `border-2`, `shadow: 0 3px 0 0 var(--ledge)` | Cards, popovers, dialogs, banners, sidebar shell | Static (no hover bounce) |
| **2 · Press** | `border-2`, `shadow: 0 4px 0 0 var(--ledge-color)` | Buttons, check-in CTA, active nav pills, tab triggers, selectable option tiles | Active: `translateY(3px)` and ledge collapses to `1px` (`80ms ease-out`) |

- **Radius ladder:** controls/inputs/buttons `rounded-xl` (`12px`), cards/sheets `rounded-2xl` (`16px`), hero banners/modals `rounded-3xl` (`24px`), chips/avatars/meters `rounded-full`.
- **Border discipline:** `2px` on interactive and surface chrome; `1px` only for internal cell dividers inside dense data tables (`/treasury`, `/journals/summary`). Never mix stroke weights side by side.

### Color Tokens & Day Themes

Support light/dark modes (`mode-watcher`, clip-path View Transition reveal) plus school-uniform **day themes** via `html[data-day-theme]`:

- Default (Mon / Wed / Thu / Weekend): **XI RPL Blue** (`#1e88e5` light / `#3fa9f5` dark)
- Tuesday (`data-day-theme="green"`): **Emerald Green** (`#169347` light / `#34d399` dark)
- Friday & Nov 25 (`data-day-theme="yellow"`): **Sun Yellow** (`#facc15`)

Each theme MUST define paired tokens: `--brand`, `--brand-ledge`, `--brand-fg`, `--brand-soft`, `--banner-bg`, `--banner-border`, `--banner-fg`, `--banner-ledge`, `--background`, `--card`, `--foreground`, `--muted`, `--border`, `--ledge`.

> **Contrast requirement:** On `yellow` day theme, banner and primary foreground tokens MUST use dark navy ink (`#0a2540` light / `#181409` dark) — never white text on yellow. All foreground/background pairs MUST meet WCAG AA contrast.

**Shared semantic tokens (invariant across day themes):**

- **Success** (on-time, paid, completed): `#22c55e` / ledge `#15803d`
- **Warning** (late, partial, due soon, freeze): `#f59e0b` / ledge `#b45309`
- **Destructive** (unpaid, overdue, missed, delete): `#ef4444` / ledge `#b91c1c`
- **Streak** (flame icon/pills only): `#ff9600`
- **XP / Crown** (XP chips, top-1 accents only): `#ffc800`

### Typography

- **`Fredoka` (`font-display`):** page headings, modal titles, banner headlines, large KPI numerals (`tabular-nums`), primary tactile button labels (`font-semibold` / `font-bold`).
- **`DM Sans` (`font-sans`):** body copy, labels, forms, tables, tooltips, navigation (`tabular-nums` on every clock, currency `Rp`, count, rank, and score).

### Icons

- Use `@tabler/icons-svelte-runes` exclusively.
- Single-color inheriting semantic text tokens.
- Stroke width: `2` default, `2.25` inside compact buttons/pills, `1.75` inside dense tables.

### Motion

- Mechanical press: `80ms ease-out` ledge collapse (`transform` + `box-shadow`).
- Reward reveals (badge, achievement, quest completion, level-up): overshoot scale (`cubic-bezier(0.34, 1.56, 0.64, 1)`) on the reward emblem only.
- `@media (prefers-reduced-motion: reduce)`: skip decorative transitions and overshoot; jump straight to end state.

### `shadcn-svelte` Customization Targets

Customize primitives once inside `src/lib/components/ui/*` (never repeat style patches across feature components):

- `Button` — variants `default`, `secondary`, `success`, `warning`, `destructive`, `outline`, `ghost`; level `2` tactile ledge + active press (except `ghost` / `link`).
- `Card` — level `1` surface, `border-2 rounded-2xl`.
- `Badge` — `border-2 rounded-full` semantic pill, sentence case, `tabular-nums`.
- `Input`, `Textarea`, `Select` — level `0` flat, `border-2 rounded-xl`, crisp `--brand` focus ring.
- `Dialog`, `AlertDialog`, `Sheet` — level `1` surface, `border-2 rounded-3xl`.
- `Tabs` — chunky pill switcher; active trigger uses level `2` brand ledge.
- `Progress` — thick `rounded-full` meter with subtle glossy top inner-highlight stripe (no glow).
- `Table` — `border-2 rounded-2xl` outer surface with `1px` internal grid dividers for ledger/summary views.
- `Sidebar` — collapsible desktop rail with level `2` active pill state.

---

## 3. Shell, Navigation & Responsive Layout

- **Desktop (`≥ md`):** Collapsible `shadcn-svelte` Sidebar (grouped, icon-rail collapsed mode) + slim sticky TopBar (page title/breadcrumb, compact check-in status pill, streak flame, XP chip, notification bell popover, user avatar menu).
- **Mobile (`< md`):** Slim TopBar + **5-slot tactile bottom bar** (`Home`, `Journals`, `Tasks`, `Kas`, `More` sheet containing full navigation).
- **Command Palette (`Cmd+K` / `Ctrl+K`):** `shadcn-svelte` Command dialog for route jumps, member search (`@username` / NIS via `GET /api/users?search=`), and permission-gated quick actions (check in, record payment, log bazaar order).

**Sidebar Groups:**

- **Daily:** Home (`/`), Journals (`/journals`), Assignments (`/assignments`), Schedules (`/schedules`)
- **Class:** Announcements (`/announcements`), Treasury (`/treasury`), Activities (`/activities`), Albums (`/albums`), Members (`/members`)
- **Progress:** Leaderboards (`/leaderboards`), Quests (`/quests`), Events (`/events`)
- **Manage** *(shown only if user holds at least one matching scope)*: Class Summary (`/journals/summary`), Holidays (`/settings/holidays`), Permissions (`/settings/permissions`)

---

## 4. Route Map

All routes use English, API-aligned paths (no `/admin/*` URLs — management tabs/controls appear inline based on permission scopes). User profile URLs MUST always use `:username` (backend accepts UUID or username).

| Route | Gate | Primary API Endpoints | Description |
| --- | --- | --- | --- |
| `/login` | Public | `POST /api/auth/login`, `GET /api/auth/google` | Centered tactile card: Google OAuth PKCE primary + email/username password fallback. Passes sanitized `next` redirect to API; `/api/auth/google/callback` handles exchange, sets `HttpOnly` cookies, and redirects straight to target path (no frontend `/callback` page needed). |
| `/error` | Public | — | Auth/fatal error view (`?code=OAUTH_FAILED\|NOT_ALLOWED`). |
| `/` | Auth | `GET /api/checkins/today`, `GET /api/schedules/lessons`, `GET /api/users/me/journals/summary`, `GET /api/users/me/assignments/summary`, `GET /api/gamification/quests`, `GET /api/announcements` | **Today Dashboard:** check-in hero card with live cutoff countdown & streak alert, live lesson progress bar, today's habit score ring, due-soon tasks, pinned announcement, active quests. |
| `/journals` | `journals.view` | `GET /api/journals/today`, `GET /api/journals/:date`, `PUT /api/journals/:date/{worship,exercise,study}`, `GET /api/users/me/journals/summary` | Daily habit journal form, proof uploads (presigned private RustFS), sticky live score bar (`points / 100`), `03:00 WIB` lock countdown for yesterday, monthly heatmap calendar. |
| `/journals/summary` | `journals.class.summary` | `GET /api/journals/summary`, `GET /api/journals/summary/export` | Teacher class summary: KPI cards, `dailyTrend[]` chart, `moduleProgress[]` bars, ordered score buckets chart, searchable/sortable student table linking to `/users/[username]`, XLSX export button, print link. |
| `/journals/summary/print` | `journals.class.summary` | `GET /api/journals/summary` | Dedicated `@media print` class recap sheet rendered from JSON. |
| `/assignments` | `assignments.view` | `GET /api/assignments`, `POST /api/assignments/sync-classroom`, `POST /api/assignments` | Assignment list with filters (`pending`, `done`, `classroom`), manual Classroom sync button (handles `429` `retryAfterSeconds` countdown), unimported `externalClassroom` section with **Add** action (`assignments.create`). |
| `/assignments/[id]` | `assignments.view` | `GET /api/assignments/:id`, `POST/DELETE /api/assignments/:id/done`, `GET /api/assignments/:id/submissions`, `PATCH/DELETE /api/assignments/:id` | Detail, attachments, mark-done (or Classroom redirect when `source === 'classroom'`), edit/delete controls (`assignments.update`/`delete`), teacher **Submissions** roster tab (`assignments.class.view`). |
| `/schedules` | Public / Auth | `GET/PUT /api/schedules/{slots,lessons,duty}` | Today/week timeline (default) with `Lessons` & `Picket` tabs (`?tab=`), pure-clock live lesson progress bar, inline slot/lesson/duty editor drawer (`schedules.lessons.update` / `schedules.duty.update`). |
| `/announcements` | `announcements.view` | `GET/POST/PATCH/DELETE /api/announcements`, `PATCH /:id/todos/:todoId`, `POST /:id/rsvp` | Pinned & paginated feed, interactive personal checklist, _"Ikut"_ RSVP toggle with attendee drawer, compose/edit modal (`announcements.create`/`update`) with `reminderAt` picker and best-effort delivery summary. |
| `/treasury` | `treasury.view` | `GET /api/treasury/summary`, `GET /api/treasury/dues`, `GET/POST/PATCH/DELETE /api/treasury/transactions`, `PATCH /api/treasury/settings`, `PUT/DELETE /api/treasury/weeks/:year/:week`, `GET /api/treasury/export` | Summary cards (`balance`, `duesIncome`, `otherIncome`, `totalExpenses`, `currentWeek` paid/unpaid). Tabs: `Monthly Grid` (read-only student × week matrix `?month=YYYY-MM&search=&status=`, cell states `paid` on-time/late, `partial`, `unpaid`, plus `creditBalance`; clicking cell opens allocation drawer) & `Ledger` (paginated tx table). **Record Payment** FIFO modal (`1w`/`2w`/`4w`/`clear arrears`, `treasury.create`), weekly `kasDate` override popover (`treasury.manage`), settings modal, XLSX export, print link (`/treasury/print`). |
| `/treasury/print` | `treasury.view` | `GET /api/treasury/summary`, `GET /api/treasury/transactions`, `GET /api/treasury/dues` | Dedicated `@media print` treasury recap sheet. |
| `/activities` | `activities.view` | `GET/POST /api/activities`, `PATCH /api/activities/:slug/status` | Seasonal class activities hub; create & archive/reactivate controls (`activities.create`). |
| `/activities/bazaar` | `activities.view` | `GET /api/activities/bazaar/summary`, `GET/POST/PATCH/DELETE /api/activities/bazaar/orders`, `PATCH /:id/done` | Server-grouped summary (`totals`, `byItem[]`, `bySeller[]`), filter/sort order table (`?done=&search=&sortBy=&sortDir=`), flavor chips, done toggle, create/edit modal (`activities.create`). Shows read-only banner and disables mutations when `bazaar` activity is `archived`. |
| `/albums` | Public / Auth | `GET/POST /api/albums` | Responsive gallery grid with `mediaCount` & resolved `coverUrl`; create album modal (`albums.create`). |
| `/albums/[id]` | Public / Auth | `GET/PATCH/DELETE /api/albums/:id`, `POST /api/albums/:id/media`, `DELETE /:id/media/:mediaId` | Masonry media grid, fullscreen lightbox (photo + video), presigned public uploader (`albums.upload`), cover selection & delete (`albums.update`/`delete`). |
| `/members` | `users.view` | `GET /api/users`, `GET/POST/PATCH/DELETE /api/users/structure`, `POST /api/users` | Tabs: `Directory` (permission-tiered table/grid with `?role=&search=&position=&hasPosition=&sortBy=&sortDir=`; adds provision modal for `users.create` & private columns + `includeDeleted` for `users.list`) & `Structure` (org tree rendered from `children[]`; inline edit for `users.structure.manage`). |
| `/leaderboards` | `leaderboards.view` | `GET /api/leaderboards`, `GET /api/leaderboards/months`, `GET /api/leaderboards/:month` | Top-3 podium + ranked list, category tabs (`xp`, `assignments`, `journal`, `streaks`), month selector (`archived` badge on past months), displays `nis` + `score`. |
| `/quests` | `gamification.view` | `GET /api/gamification/quests` | Active daily & weekly adaptive quests with progress bars and XP/freeze rewards. |
| `/events` | `events.view` | `GET/POST/PATCH/DELETE /api/events` | Active/upcoming/past multiplier events (`1.5x` pill), overlap `warnings` surfaced on save (`events.create`/`update`/`delete`). |
| `/profile` | Auth | `GET/PATCH /api/users/me`, `GET/PATCH /api/users/me/settings`, `GET /api/users/me/gamification/{summary,badges,achievements,xp-logs}`, `GET/PATCH /api/gamification/decorations`, `GET/DELETE /api/auth/sessions` | Discord-inspired profile header (`profileColor`, avatar/banner upload, decoration equip, locked `displayName`/`nis`). Tabs: `Overview`, `Badges & Achievements`, `XP Log`, `Settings` (push/email mute toggles only — no `theme`, `language`, or `quietHours` yet), `Sessions` (list + revoke). |
| `/users/[username]` | `users.view` | `GET /api/users/:username`, `GET /api/users/:id/gamification/{summary,badges,achievements}`, `GET /api/users/:id/journals/summary`, `GET /api/users/:id/journals/:date`, `GET /api/users/:id/checkins`, `GET /api/users/:id/assignments`, `GET /api/users/:id/treasury/dues` | Permission-tiered profile. Peers see bio, positions, badges, unlocked achievements (no progress bars), and aggregate journal stats only. Teachers/admins (`journals.others.view`, `checkins.others.view`, `assignments.others.view`) unlock full daily journal, proof viewer modal, check-in history, and assignment tabs. |
| `/notifications` | Auth | `GET /api/notifications`, `PATCH /:id/read`, `POST /api/notifications/read-all` | Full unified inbox (filter `unreadOnly`, mark single read, mark all read). Paired with compact bell popover in TopBar. |
| `/settings/holidays` | `holidays.view` | `GET/POST/PATCH/DELETE /api/holidays`, `POST /api/holidays/fetch` | Holiday calendar/table, manual CRUD (`holidays.create`/`update`/`delete`), **"Fetch Holiday"** sync action (`holidays.create`). |
| `/settings/permissions` | `users.permissions.update` | `GET /api/users`, `GET/PUT/DELETE /api/users/:id/permissions/:scope` | Select user → hierarchical scope override matrix (allow / deny / inherit role default) for exact scopes, `.manage`, and wildcards. |

---

## 5. Data Layer, Auth & State Architecture

### Eden Treaty Clients

- **`src/lib/api/server.ts`** — Factory taking SvelteKit `event.cookies` / `event.request` and forwarding incoming cookies to `apps/api` during SSR (`+layout.server.ts`, `+page.server.ts`). Never shares mutable client state across requests.
- **`src/lib/api/client.ts`** — Browser singleton configured with `credentials: 'include'` and automatic single-flight `POST /api/auth/refresh` on `401` (retries original request once, otherwise redirects to `/login?next=<sanitizedPath>`).
- **Single envelope helper (`unwrapApi`):** Validates `{ success, data, meta?, gamification? }`, returns typed data/meta, pushes non-empty `gamification` payload into the global reward queue, and normalizes API errors into `{ status, code, message, fieldErrors? }`.

### Auth & Permission Helper

- Root authenticated layout (`+layout.server.ts`) calls `GET /api/users/me` once and exposes `user` + `permissions` to all child routes.
- `src/lib/utils/permissions.ts` implements `can(scope)` mirroring the backend longest-prefix wildcard + `.manage` rules strictly for **UI visibility** (API remains the source of truth for enforcement).
- Unauthenticated visits under `(app)` redirect to `/login?next=<sanitizedPath>` (reject external/protocol-relative redirects).

### Minimal Rune Stores (`src/lib/stores/`)

Use native SvelteKit `load` + `invalidate()` for server data (no TanStack Query). Keep only three small rune modules:

1. **`gamification.svelte.ts`** — Manages XP toast dispatch and a sequential modal queue for `badges`, `achievements`, `decorations`, and completed `quests`. On authenticated app boot, calls `GET /api/gamification/unseen` (surfaces monthly cron awards such as `wong-jago` / `pemalas`), then calls `POST /api/gamification/unseen/ack` once dismissed.
2. **`ui.svelte.ts`** — Desktop sidebar collapsed preference, mobile `More` sheet state, command palette open state.
3. **`notifications.svelte.ts`** — Lightweight `unreadCount` + latest inbox items synced from TopBar bell popover and `/notifications`.

### Storage Upload Flow (RustFS Direct Presign)

Never proxy binary uploads through SvelteKit server routes:

1. Call `POST /api/storage/public/presign` (`avatar`, `banner`, `album`, `attachment`) or `POST /api/storage/private/presign` (`journal_proof`).
2. `PUT` file directly to returned presigned URL with progress indicator and retry support.
3. Persist only the canonical `objectKey` via the owning feature mutation (`PATCH /api/users/me`, `PUT /api/journals/:date/{exercise,study}`, `POST /api/albums/:id/media`).

### URL-Driven Filters & Reconciliation

- Filters, active tabs, pagination, search strings, sort order, and selected month MUST live in URL search params (e.g., `/treasury?tab=grid&month=2026-12&status=unpaid`) so refresh, back/forward, and shared teacher links stay deterministic.
- Every filtered table or summary view displays backend-returned totals (`meta.total`, `meta.totalRevenue`, `summary.*`) so displayed numbers always match the active query.

### Error & Empty States

| Status | Handling |
| --- | --- |
| `401` | Attempt single-flight refresh; if failed, redirect to `/login?next=<path>`. |
| `403` | Render inline tactile forbidden state explaining missing scope (no blank screen). |
| `404` | Render `+error.svelte` with recovery link to `/`. |
| `400` / `409` / `422` | Show inline form error message and highlight matching field keys from validation response. |
| `429` | Show cooldown feedback (e.g., Classroom sync `retryAfterSeconds` countdown timer). |
| Empty | Specific state explaining why empty + one direct primary action button (never generic _"No data"_). |

---

## 6. Key UX Flows

- **Check-in CTA:** Prominent card on `/` and compact pill in TopBar powered directly by `GET /api/checkins/today` (`mode`, `label`, `isOpen`, `opensAt`, `lateAfter`, `isHoliday`, `streakAlert`). Shows exact countdown to cutoff (`07:00` weekday / `06:00` weekend/holiday), warning pill when streak freeze was consumed or streak reset.
- **Habit Journal Logger:** Sticky bottom bar showing live server-synced score (`X / 100 pts`), per-module status, proof image/video preview + direct RustFS upload retry, and explicit read-only banner + countdown when editing yesterday before `03:00 WIB`.
- **Treasury Payment Flow:** Monthly grid is strictly **read-only** (no clickable paid checkboxes). **Record Payment** modal accepts student autocomplete, amount (`>= 1`), `transactionDate` (defaults today WIB), and quick-fill buttons (`1w`, `2w`, `4w`, `clear arrears`). Backend replays FIFO allocations and returns `allocatedWeeks` + `creditBalance`; clicking any grid cell opens a drawer listing linked transaction(s) and allocations.
- **Gamification Feedback:** Small XP deltas trigger compact `svelte-sonner` toasts (`+15 XP · On-time check-in`). Badge, achievement, decoration, and quest-completion unlocks enter a sequential tactile modal queue (honoring `prefers-reduced-motion`).
- **Schedules Timeline:** Default view highlights current active lesson slot using pure client clock against backend `slots[]` / `meta` (`subjectCount`, `startTime`, `endTime`).

---

## 7. Directory Structure

```text
apps/web/src/
├── app.html
├── app.d.ts
├── routes/
│   ├── layout.css                  # Tailwind v4 + tactile Duolingo tokens + day themes
│   ├── +layout.svelte              # Fonts, mode-watcher, Toaster, GamificationQueue
│   ├── +error.svelte
│   ├── (auth)/
│   │   ├── login/+page.svelte
│   │   └── error/+page.svelte
│   └── (app)/
│       ├── +layout.server.ts       # Auth gate, GET /api/users/me, permissions
│       ├── +layout.svelte          # Sidebar, TopBar, BottomNav, CommandPalette
│       ├── +page.svelte            # Today Dashboard
│       ├── journals/               # Logger, summary, summary/print
│       ├── assignments/            # List, [id] detail + submissions roster
│       ├── schedules/              # Lessons & Picket tabs + manage drawer
│       ├── announcements/          # Feed, checklist, RSVP
│       ├── treasury/               # Monthly grid, ledger, print
│       ├── activities/             # Hub + bazaar/
│       ├── albums/                 # Gallery + [id] lightbox
│       ├── members/                # Directory + Structure tabs
│       ├── leaderboards/           # Podium + monthly archive
│       ├── quests/
│       ├── events/
│       ├── profile/
│       ├── users/[username]/
│       ├── notifications/
│       └── settings/               # holidays/, permissions/
└── lib/
    ├── api/                        # client.ts, server.ts, envelope.ts, upload.ts
    ├── components/
    │   ├── ui/                     # Customized shadcn-svelte primitives
    │   ├── layout/                 # AppSidebar, TopBar, BottomNav, CommandPalette, NotificationBell
    │   ├── shared/                 # UserAvatar, PermissionGate, GamificationQueue, StatusPill, EmptyState, PrintShell
    │   └── charts/                 # layerchart render-only wrappers (Heatmap, DailyTrend, ScoreBuckets, ModuleProgress)
    ├── features/                   # Route-matching domain components
    ├── stores/                     # gamification.svelte.ts, ui.svelte.ts, notifications.svelte.ts
    └── utils/                      # format.ts (WIB dates, Rp currency), permissions.ts, day-theme.ts
```

---

## 8. Verification & Testing Scope

- **Unit tests (`apps/web/tests/` per `testing-style`):**
  - `permissions.ts` longest-prefix wildcard + `.manage` matching (parity with `apps/api`).
  - `format.ts` WIB date/time formatting and `Rp` currency formatting.
  - `day-theme.ts` mapping weekday / Friday / Nov 25 to theme attribute.
  - `envelope.ts` unwrapping, error normalization, and `gamification` payload dispatch.
- **E2E smoke tests (Playwright):**
  - Unauthenticated redirect to `/login` preserving sanitized `next` path.
  - Login flow + Today Dashboard load (`/`).
  - Check-in CTA state + navigation across `Journals`, `Assignments`, `Treasury`, `Members`, `Profile`.
  - Mobile viewport (`390×844`) verifies 5-slot bottom bar + `More` sheet without horizontal overflow.
  - Visual/contrast spot check across Light, Dark, `green`, and `yellow` day themes.
- **Static & MCP checks:**
  - `bun run --cwd apps/web typecheck` (`svelte-check`)
  - `bun run --cwd apps/web lint` (Biome)
  - Svelte MCP `svelte-autofixer` on all authored `.svelte` files.
- **Out of scope for initial rewrite:** Web Push service worker/VAPID registration (API currently registers `android`/`ios` FCM tokens only), offline journal queue, and `theme`/`language`/`quietHours` fields in `user_settings`.
