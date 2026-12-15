# Implementation Plan — XI RPL SvelteKit Migration

**Project:** XI RPL  
**Repository:** https://github.com/tiga-searah/xirpl  
**Scope:** Frontend only (`apps/web` and `apps/admin`)  
**Target:** One unified SvelteKit application  
**Framework:** SvelteKit + Svelte 5 + TypeScript  
**UI Library:** shadcn-svelte  
**Styling:** Tailwind CSS 4

## 1. Primary Objectives

Migrate the existing Next.js applications into one unified SvelteKit application while preserving the existing UI exactly as it is.

The migration must achieve:

- Preserve the existing web UI without redesign.
- Preserve the existing admin UI without redesign.
- Use shadcn-svelte as the primary UI component system.
- Preserve all existing visual details and interactions.
- Implement a maintainable feature-based architecture.
- Improve frontend performance without sacrificing visual fidelity.
- Preserve existing authentication and backend integration.

## 2. Critical Requirements — Strict UI Preservation

**The existing applications are the design source of truth. Their appearance must not change during migration.**

This is a technology migration, not a UI/UX redesign.

### Non-negotiable rules

1. Do not redesign any existing page.
2. Do not change the existing color palette.
3. Do not change typography, font families, or font weights.
4. Do not change font sizes, line heights, or letter spacing.
5. Do not change spacing, margins, or paddings.
6. Do not change component dimensions or proportions.
7. Do not change border radius, borders, or shadows.
8. Do not change gradients, backgrounds, or opacity.
9. Do not change existing icons or icon placement.
10. Do not change animations, transitions, or interaction behavior.
11. Do not change navigation structure or sidebar behavior.
12. Do not change responsive layouts or breakpoints.
13. Do not remove existing loading, empty, error, or success states.
14. Do not introduce new visual effects or decorative elements.
15. Do not simplify existing pages to reduce implementation effort.

The only permitted differences are technical adaptations required by SvelteKit and shadcn-svelte. They must not introduce observable visual or behavioral differences.

If a visual discrepancy is discovered, fix the new implementation instead of modifying the original design.

## 3. Existing UI Audit

Before migration, inspect both applications completely.

### Web application

Audit:
- Every page and nested route.
- Navigation and header.
- Sidebar and footer.
- Dashboard widgets.
- Forms and validation messages.
- Dialogs, popovers, dropdowns, and tooltips.
- Tables and pagination.
- Charts and visualizations.
- Loading and empty states.
- Mobile navigation.
- Light/dark theme behavior, if present.

### Admin application

Perform the same audit independently.

Do not assume that the admin design is identical to the user application. Preserve both existing visual systems and their differences.

### Required deliverables

Create:
- Route inventory.
- Component inventory.
- Design token inventory.
- Interaction inventory.
- Responsive behavior inventory.
- Screenshot references for every important page and state.

## 4. Design System Preservation

Before porting pages, extract and document the current design system.

Preserve the original:

- CSS variables.
- Theme tokens.
- Tailwind configuration.
- Font definitions.
- Typography scale.
- Spacing scale.
- Color values.
- Border radius values.
- Shadow definitions.
- Animation definitions.
- Component variants.

Do not replace existing design tokens with default shadcn-svelte tokens.

The existing design takes priority over shadcn-svelte defaults.

## 5. UI Component Migration — shadcn-svelte

Use **shadcn-svelte** as the primary component system for the new frontend.

Official documentation:
https://www.shadcn-svelte.com/

### Migration rules

- Use shadcn-svelte components for applicable UI primitives.
- Use Bits UI primitives through shadcn-svelte where appropriate.
- Preserve the original component styling.
- Preserve original component variants.
- Preserve accessibility and keyboard interactions.
- Preserve existing component sizes and dimensions.
- Preserve original interaction behavior.
- Customize shadcn-svelte components when necessary to reproduce the existing UI.

Do not use the default shadcn-svelte appearance if it differs from the existing React implementation.

### Component mapping

Audit actual existing component usage before deciding the mapping.

Examples:

| Existing UI component | Svelte implementation |
|---|---|
| Button | shadcn-svelte Button |
| Input | shadcn-svelte Input |
| Select | shadcn-svelte Select |
| Dialog | shadcn-svelte Dialog |
| Dropdown Menu | shadcn-svelte Dropdown Menu |
| Popover | shadcn-svelte Popover |
| Tooltip | shadcn-svelte Tooltip |
| Tabs | shadcn-svelte Tabs |
| Table | shadcn-svelte Table |
| Checkbox | shadcn-svelte Checkbox |
| Switch | shadcn-svelte Switch |
| Calendar | shadcn-svelte Calendar |
| Sheet | shadcn-svelte Sheet |
| Card | shadcn-svelte Card |
| Skeleton | shadcn-svelte Skeleton |

This is a suggested mapping. Retain custom existing components where they provide behavior or visual details that cannot be reproduced directly by a primitive.

### Component implementation strategy

For every existing component:

1. Identify its original JSX implementation.
2. Record its props and variants.
3. Record its Tailwind classes and CSS.
4. Record its interaction behavior.
5. Find the equivalent shadcn-svelte primitive.
6. Port the component to Svelte 5.
7. Reapply the original styling and variants.
8. Compare the rendered result with the source screenshot.
9. Fix all visual discrepancies.

Do not perform a blind one-to-one replacement of React components.

## 6. Target Folder Structure

```text
apps/web/
├── src/
│   ├── app.html
│   ├── app.d.ts
│   ├── hooks.server.ts
│   ├── hooks.client.ts
│   │
│   ├── routes/
│   │   ├── (public)/
│   │   │   ├── +layout.svelte
│   │   │   ├── +page.svelte
│   │   │   ├── habit/
│   │   │   ├── journal/
│   │   │   ├── schedule/
│   │   │   ├── leaderboard/
│   │   │   ├── albums/
│   │   │   └── bazzar-orders/
│   │   │
│   │   ├── (admin)/
│   │   │   └── admin/
│   │   │       ├── +layout.server.ts
│   │   │       ├── +layout.svelte
│   │   │       ├── +page.server.ts
│   │   │       ├── +page.svelte
│   │   │       ├── users/
│   │   │       ├── checkins/
│   │   │       ├── journals/
│   │   │       ├── habits/
│   │   │       └── bazzar-orders/
│   │   │
│   │   └── auth/
│   │       └── callback/
│   │
│   └── lib/
│       ├── components/
│       │   ├── ui/
│       │   ├── layout/
│       │   └── shared/
│       │
│       ├── features/
│       │   ├── auth/
│       │   ├── habit/
│       │   ├── journal/
│       │   ├── checkins/
│       │   ├── schedule/
│       │   ├── leaderboard/
│       │   ├── albums/
│       │   ├── notifications/
│       │   ├── bazzar-orders/
│       │   ├── users/
│       │   └── admin/
│       │
│       ├── server/
│       │   ├── auth/
│       │   ├── api/
│       │   └── security/
│       │
│       ├── client/
│       ├── constants/
│       ├── types/
│       └── utils/
│
├── static/
├── tests/
│   ├── visual/
│   ├── e2e/
│   └── integration/
│
├── package.json
├── svelte.config.js
├── vite.config.ts
└── tsconfig.json
```

Only create directories when required by actual features.

## 7. Application Hooks and Authentication

### `hooks.server.ts`

Responsibilities:
- Read and validate the existing session.
- Populate `event.locals`.
- Apply security headers.
- Handle server-side request logging.
- Handle global server errors.

Keep the hook lightweight. Authentication implementation must be extracted into dedicated server modules.

### `hooks.client.ts`

Responsibilities:
- Global client error handling.
- Browser observability initialization when required.
- Browser-specific application initialization.

Do not implement authentication or admin authorization in this file.

### Admin authorization

- Use server-side admin layout protection.
- Validate admin permission using the existing authentication contract.
- Preserve the ElysiaJS backend authorization behavior.
- Do not rely on hidden navigation or client-side guards.

## 8. Existing Backend Integration

Backend is strictly out of scope.

Preserve:
- `apps/api`
- `packages/db`
- `packages/shared`
- Existing API routes.
- Existing request and response contracts.
- Existing authentication flow.
- Existing database schema.
- Existing S3 storage integration.

Use the existing `@elysia/eden` integration where compatible with the new frontend.

Do not rewrite backend business logic or introduce direct database access from SvelteKit.

## 9. Performance Engineering

Improve frontend performance without changing the appearance or user experience.

### Rendering

- Use SSR for dynamic user and admin pages.
- Prerender only safe public content.
- Never prerender personalized data.
- Use appropriate loading strategies.

### JavaScript

- Use Svelte 5 native reactivity.
- Lazy-load heavy charts, PDF viewers, and optional modules.
- Split public and admin code where possible.
- Remove unnecessary React runtime dependencies.
- Avoid unnecessary state management libraries.

### Data loading

- Use server load functions for protected data.
- Fetch independent data concurrently.
- Avoid request waterfalls.
- Avoid duplicate API requests.
- Minimize serialized page data.

### Assets

- Preserve existing image content and visual dimensions.
- Optimize delivery without changing displayed appearance.
- Preserve original fonts.
- Reserve image space to prevent layout shifts.
- Lazy-load non-critical media.

### Important

Performance optimization must not modify visible UI dimensions, typography, component placement, animations, or behavior.

## 10. Visual Regression Testing

Visual parity is a required acceptance criterion.

Use Playwright screenshot testing.

### Baseline collection

Before migration, capture screenshots from the existing Next.js applications.

Capture:
- Desktop viewport.
- Tablet viewport.
- Mobile viewport.
- Full-page screenshots.
- Important dialogs and dropdowns.
- Loading and empty states.
- Light/dark modes where supported.
- Key interaction states.

### Comparison

After migration, capture the same screens using the same viewport dimensions, browser, fonts, and test data.

Compare original Next.js screenshots against the SvelteKit implementation.

Investigate:
- Layout shifts.
- Different colors.
- Typography differences.
- Spacing differences.
- Different component dimensions.
- Icon misalignment.
- Border and shadow differences.
- Animation behavior.
- Responsive layout changes.

Use screenshot diff tools and Playwright visual regression tests.

Dynamic timestamps, random data, and other non-deterministic elements should be controlled in the test environment rather than ignored broadly.

### Acceptance target

- No unexplained visual differences.
- No changed UI layout.
- No changed design tokens.
- No missing components.
- No missing interaction states.
- No responsive regressions.

A screenshot comparison passing is necessary but not sufficient. Functional and interaction tests must also pass.

## 11. Functional Migration

Migrate each feature independently.

For every feature:

1. Inspect the existing page.
2. Document its visual reference.
3. Document its interactions.
4. Identify its API dependencies.
5. Port the UI to Svelte.
6. Use shadcn-svelte where appropriate.
7. Preserve styling and variants.
8. Preserve behavior.
9. Run visual regression tests.
10. Run feature-specific E2E tests.

Migrate user and admin features without redesign.

## 12. Testing Strategy

### Unit testing
- Feature logic.
- Data mapping.
- Form validation.
- Derived state.
- Utility functions.

### Integration testing
- API client behavior.
- Authentication context.
- Server load functions.
- Form actions.
- Admin authorization.

### E2E testing
- Login and logout.
- User navigation.
- Habit check-in.
- Journal submission.
- Schedule.
- Albums.
- Notifications.
- Admin dashboard.
- User management.
- Check-in management.
- Journal management.
- Bazzar order management.

### Visual testing
- Page screenshot comparisons.
- Component screenshot comparisons.
- Responsive screenshot comparisons.
- Dialog and dropdown comparisons.
- Theme comparisons.

## 13. Implementation Phases

### Phase 0 — UI and Feature Discovery
- Audit `apps/web`.
- Audit `apps/admin`.
- Document all routes and components.
- Capture original UI screenshots.
- Extract design tokens.
- Document interaction behavior.
- Record performance baselines.

### Phase 1 — Foundation
- Create SvelteKit in `apps/web`.
- Configure Svelte 5.
- Configure TypeScript.
- Configure Tailwind CSS 4.
- Configure shadcn-svelte.
- Configure Bun and Turborepo.
- Configure test infrastructure.

### Phase 2 — Design System Port
- Preserve current CSS variables.
- Preserve typography and fonts.
- Port component primitives.
- Rebuild custom components.
- Match original component styling.
- Run component-level visual comparisons.

### Phase 3 — Application Shell
- Port public layout.
- Port admin layout.
- Preserve navigation.
- Preserve sidebar behavior.
- Preserve responsive behavior.
- Implement authentication and authorization.

### Phase 4 — User Features
- Port every user-facing route.
- Preserve existing interactions.
- Run feature-specific tests.
- Compare screenshots.

### Phase 5 — Admin Features
- Port every admin route.
- Preserve admin-specific design.
- Preserve management workflows.
- Verify authorization.
- Run visual and functional tests.

### Phase 6 — Performance Optimization
- Optimize code splitting.
- Optimize loading.
- Minimize unnecessary JavaScript.
- Optimize asset delivery.
- Validate performance budgets.
- Verify no UI regressions.

### Phase 7 — Final Verification
- Run TypeScript/Svelte checks.
- Run Biome.
- Run unit tests.
- Run integration tests.
- Run Playwright E2E.
- Run visual regression.
- Run Lighthouse CI.
- Verify production build.

### Phase 8 — Cutover
- Deploy to staging.
- Verify all workflows.
- Verify UI parity.
- Test rollback.
- Switch frontend traffic.
- Retire the old `apps/admin` application only after successful cutover.

## 14. Performance and Quality Targets

| Metric | Target |
|---|---:|
| Lighthouse Performance | >= 90 |
| Lighthouse Accessibility | >= 95 |
| Lighthouse Best Practices | >= 95 |
| Public SEO | >= 95 where applicable |
| LCP | <= 2.5 seconds |
| INP | <= 200 ms |
| CLS | <= 0.1 |
| Type errors | 0 |
| Visual regression | No unexplained differences |
| Functional regression | 0 known regressions |

The Core Web Vitals targets apply at the 75th percentile for field measurements. Lighthouse targets are lab measurements.

## 15. Scope Restrictions

Only these frontend applications may be migrated:

- `apps/web`
- `apps/admin`

Do not change:
- `apps/api`
- `packages/db`
- `packages/shared`
- `services/ocr`
- `services/card-checkins`

Necessary root workspace configuration changes are permitted only for the frontend migration.

## 16. Acceptance Criteria

- [ ] One unified SvelteKit application exists.
- [ ] Public and admin experiences are both migrated.
- [ ] shadcn-svelte is used as the primary UI component system.
- [ ] Existing UI is preserved without redesign.
- [ ] Original fonts, colors, spacing, and component dimensions are retained.
- [ ] Existing animations and interaction behavior are preserved.
- [ ] Desktop, tablet, and mobile layouts match the original.
- [ ] Visual regression checks pass.
- [ ] Functional parity is achieved.
- [ ] Authentication works using the existing contract.
- [ ] Admin authorization is enforced server-side.
- [ ] ElysiaJS API implementation remains unchanged.
- [ ] Database and shared packages remain unchanged.
- [ ] Performance targets are validated.
- [ ] Production build succeeds.
- [ ] Rollback is tested.

## 17. Final Instructions for AI Coding Agents

You are performing a frontend framework migration, not a redesign.

The original Next.js `apps/web` and `apps/admin` implementations are the authoritative references for all visual and functional behavior.

Your responsibility is to reproduce their existing UI and interactions in SvelteKit.

**Use shadcn-svelte, but never allow its default styling to override the existing XI RPL design.**

Do not introduce your own design decisions.

Do not simplify pages.

Do not remove existing features.

Do not change layouts to make implementation easier.

Do not modify backend or database implementation.

Before marking a page complete, verify its screenshots, interactions, responsive behavior, and feature parity against the original.

The final result must look and behave like the current applications while running on the new SvelteKit architecture.

**Success means: same UI, same user experience, same functionality, new frontend architecture, and measurable performance improvements.**