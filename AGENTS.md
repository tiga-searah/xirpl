# AGENTS.md

## Project Overview

XI RPL is a Class Management System (CMS) built as a web and mobile application for students and teachers of class XI RPL.

## Tech Stack

- **Runtime & Package Manager:** Bun
- **Monorepo:** Turborepo + Bun workspaces
- **Web Frontend:** SvelteKit (`shadcn-svelte`, `lucide`)
- **Backend API:** ElysiaJS
- **API Client:** Eden Treaty (end-to-end type safety)
- **Database & ORM:** PostgreSQL + Drizzle ORM
- **Mobile App:** Flutter (`Niku`, `lucide`)
- **IoT / Hardware Service:** ESP32 RFID Check-in (PlatformIO)
- **Storage:** RustFS
- **Notifications:** Email & Mobile Push Notifications
- **Code Quality:** TypeScript & Biome
- **Testing:** Bun Test & Playwright
- **Languages:** `.ts`, `.svelte`, `.dart`

## Monorepo Structure

This project follows Turborepo best practices:

```text
xirpl/
├── apps/
│   ├── api/         # Backend & REST API (ElysiaJS)
│   ├── web/         # Main web frontend (SvelteKit)
│   └── mobile/      # Android & iOS app (Flutter)
├── packages/        # Shared packages & utilities
├── services/
│   └── checkins/    # ESP32 RFID check-in service (PlatformIO)
├── docs/
│   └── specs/       # Feature & architecture specifications
├── package.json
├── biome.json
└── turbo.json

```

## Specifications

Always refer to the relevant spec file before designing, writing, refactoring, or modifying code:

- **Core Features:** `@docs/specs/core.md`
- **API:** `@docs/specs/api.md`
- **Web Frontend:** `@docs/specs/frontend-web.md`
- **Mobile App:** `@docs/specs/mobile.md`
- **Database & ORM:** `@docs/specs/database.md`

## Style & Convention Skills

Always follow and load the matching project skill before editing, reviewing, or drafting commits:

- **`ts-style`** — TypeScript (`.ts`) file layout, naming, typing, constants, and syntax conventions. Every `.ts` file must follow these rules; verify each file.
- **`elysia-v2-style`** — ElysiaJS v2 backend (`apps/api`) feature-based structure (`route`/`model`/`service`/`repository`/`plugin`) and v2 API rules.
- **`drizzle-style`** — Drizzle ORM RC PostgreSQL (`apps/api/src/lib/db/`) folder layout, `snakeCase.table`, inline constraints, `defineRelations`, and `drizzle-orm/typebox` reuse.
- **`testing-style`** — Test directory layout and organization conventions. Applies to every app in this monorepo.
- **`commit-style`** — Git commit messages using lowercase Conventional Commits.

## AI Tools

Stack context, installed add-ons, and required skills/MCP tools for each app.

### Backend (`apps/api`)

- **Language & Runtime:** TypeScript on Bun
- **Official Elysia Plugins:** `@elysia/cors`, `@elysia/openapi`, `@elysia/jwt`
- **Skills:** Use `elysiajs` and `drizzle` paired with `elysia-v2-style` and `drizzle-style`.

### Frontend (`apps/web`)

- **Language:** TypeScript
- **Package Manager:** `bun`
- **Add-ons:** `ai-tools`, `sveltekit-adapter` (`@sveltejs/adapter-bun`), `enhanced-img`, `tailwindcss`, `vitest`, `playwright`
- **Skills:** Use `svelte-code-writer` and `svelte-core-bestpractices` for Svelte work, plus `unslop`, `design-taste-frontend`, and `taste-copywriting` for UI and copy.

#### Svelte MCP Tools

When working on Svelte 5 or SvelteKit code in `apps/web`, use the Svelte MCP server tools:

1. **`list-sections`** — Call first to discover all available documentation sections (titles, `use_cases`, paths).
2. **`get-documentation`** — Fetch full documentation for every section relevant to the task after analyzing `list-sections`.
3. **`svelte-autofixer`** — Run on written Svelte code and resolve all issues/suggestions before finishing.
4. **`playground-link`** — Only call after explicit user confirmation, and never for code already written to project files.

## Useful Scripts

- `bun run build` — Build all apps and packages.
- `bun dev` — Start all dev servers (`api`, `web`, `mobile`). _(Do not run if it is already running.)_
- `bun dev:web` — Start only web infrastructure (`api` + `web`).
- `bun dev:mobile` — Start only the Flutter mobile app.
- `bun db <command>` — Run `drizzle-kit` commands (e.g., `bun db migrate`).
- `bun typecheck` — Run TypeScript type checks across all workspaces.
- `bun lint` — Run Biome linter (append `--write` to auto-fix issues).
- `bun format` — Format code with Biome.
- `bun docker` — Build docker images for all apps

## General Guidelines

- Prefer **Bun** over `npm`/`yarn`/`pnpm` for all installs and scripts.
- **Mandatory frontend debounce:** Every frontend search, filter, autocomplete, or auto-save input that calls an API MUST use the shared `debounce` helper (`apps/web/src/lib/utils/debounce.ts`) and call `.cancel()` during cleanup.
- Keep API contracts end-to-end typed using **Eden Treaty** between `apps/api` and `apps/web`.
- Run `bun typecheck` and `bun lint` after making significant changes.
- Keep Flutter/Dart code inside `apps/mobile` separate from Biome/TypeScript tooling.
- Follow existing conventions in each workspace before introducing new dependencies or patterns.
- When writing and after modifying code, verify it matches the relevant style skills.
- Keep `docs/` updated to reflect every change agreed upon during discussions.
