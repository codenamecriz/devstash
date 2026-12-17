# Current Feature: Fix Mobile Sheet Backdrop + Quick Wins

Fix the mobile drawer backdrop that stays over the page after resizing to desktop, plus low-risk cleanups from the code-scanner report.

## Status

In Progress

## Goals

- **Mobile drawer backdrop (main fix):** in `DashboardShell.tsx`, close the mobile drawer (`setMobileOpen(false)`) when `matchMedia(DESKTOP_QUERY)` starts matching, so the blurred backdrop no longer stays on screen after widening the window; drop the now-unneeded `md:hidden` on `SheetContent`
- **Limit pinned items:** add a `take` limit to `getPinnedItems` in `src/lib/db/items.ts` (new constant, e.g. `PINNED_ITEMS_LIMIT`)
- **Limit sidebar favorites:** add a `take` limit to the favorites query in `getSidebarCollections` in `src/lib/db/collections.ts` (new constant, e.g. `SIDEBAR_FAVORITES_LIMIT`)
- **Clear `DATABASE_URL` error:** `src/lib/prisma.ts` throws a clear error when `DATABASE_URL` is missing, like `scripts/test-db.ts` does
- **ESLint ignores generated code:** add `src/generated/**` to `globalIgnores` in `eslint.config.mjs`
- **Accessible collection dot:** `TypeDot` in `SidebarCollections.tsx` uses `role="img"` (or an `sr-only` label) so its `aria-label` is announced
- **`Count` not exported:** remove `export` from `Count` in `SidebarTypes.tsx` (only used in that file)
- **One `cn` import path:** app components import `cn` from `@/lib/utils` (`DashboardShell`, `SidebarCollections`, `SidebarLink`, `SidebarSection`); shadcn `ui/` files stay as generated

## Notes

- Source: code-scanner report (drawer fix is #6; quick wins are #8, #11, #12, #15, #16, #17)
- Reproduce the drawer bug: open `/dashboard` under 768px wide, open the drawer, widen past 768px; the page stays blurred until the first click
- Out of scope because they relate to auth: user filter in `where` (#2), shared current-user helper (#4), demo seed password (#5), mock sidebar user (#10)
- Out of scope because they are not quick wins: collection count queries (#1), system type unique index (#3), `server-only` package (#7), composite indexes (#9), seed transaction (#13), test-db cleanup (#14), stats query merge (#18), shared script client (#19), file splits

## History

<!-- Keep this updated. Earliest to latest -->

- **Initial setup** — Next.js 16 + React 19 + Tailwind CSS v4 scaffold, default assets removed, project context docs added (Completed)
- **Dashboard UI Phase 1** — shadcn/ui setup (Button, Input, Kbd), `/dashboard` route with sidebar/main placeholders, logo, top bar with search and action buttons (display only), dark theme matched to design (Completed)
- **Dashboard UI Phase 2** — Sidebar with type links (`/items/[slug]`), favorite/recent collections, user avatar area, collapsible sections; toggle collapses to an icon rail (types only) on desktop and opens a drawer (shadcn Sheet) on mobile; type color tokens and icon map in `lib/constants/item-types.ts` (Completed)
- **Dashboard UI Phase 3** — Main dashboard area: header, 4 stats cards (items, collections, favorite items, favorite collections), collection cards grid with type-colored borders and icons, pinned items and 10 recent items as item rows with tags and dates; type border/background color maps added to `lib/constants/item-types.ts` (Completed)
- **Prisma + Neon PostgreSQL Setup** — Prisma 7 with `prisma-client` generator (output `src/generated/prisma`), `prisma.config.ts` with dotenv, Neon driver adapter client singleton in `lib/prisma.ts`; initial schema (users, NextAuth models, items, item types, collections, item-collection join, tags) with indexes and cascade deletes; `init` migration applied to the dev branch; idempotent system item type seed; `scripts/test-db.ts` (`npm run db:test`) for connection, counts and cascade checks (Completed)
- **Seed Data** — `prisma/seed.ts` rewritten to seed the 7 system item types, a demo user (`demo@devstash.io`, bcryptjs-hashed password, 12 rounds) and 5 collections with 18 sample items (snippets, prompts, commands, real-URL links); sample content in `prisma/seed-data.ts`; seed is re-runnable (resets only the demo user's items and collections); `scripts/test-db.ts` extended to verify the demo user, collections and items against the seed data (Completed)
- **Dashboard Collections** — Dashboard collection cards and collection stats now read from Neon via Prisma (`src/lib/db/collections.ts`: `getRecentCollections` for the 6 most recently updated with per-type item counts, `getCollectionStats`); card border color from the most-used type, icons for every type in the collection; stats and collections grid streamed inside `<Suspense>` with skeleton fallbacks (required by Cache Components); demo user stands in until auth; item stats and item rows still use mock data (Completed)
- **Dashboard Items** — Pinned items, 10 recent items and item stats (items, favorite items) now read from Neon via Prisma (`src/lib/db/items.ts`: `getPinnedItems`, `getRecentItems`, `getItemStats`); item row icon/border derived from the item type, tags shown; pinned section hidden when empty; items streamed via `DashboardItems` inside `<Suspense>` with skeleton fallback; seed pins 3 demo items (`isPinned` added to seed data); sidebar still uses mock data (Completed)
- **Stats & Sidebar** — Sidebar types and collections now read from Neon via Prisma (`getSystemItemTypes` in `src/lib/db/items.ts` with per-type item counts in a fixed display order; `getSidebarCollections` in `src/lib/db/collections.ts` returning favorites plus the 5 most recently updated non-favorites); dashboard layout starts both queries unawaited and the client sidebar reads them with `use()` inside `<Suspense>` with skeleton fallbacks; type links go to `/items/[slug]` with plural labels; favorites keep the star, recents show a colored dot for the most-used type; "View all collections" link to `/collections`; empty groups hidden; seed marks "React Patterns" as a favorite (`isFavorite` added to seed data); dashboard stats were already database-backed (Completed)
- **Add Pro Badge to Sidebar** — shadcn/ui Badge added (`src/components/ui/badge.tsx`); subtle outline `PRO` badge shown before the item count on the File and Image sidebar types (`ProBadge` in `SidebarTypes.tsx`), hidden in the collapsed icon rail; `PRO_ITEM_TYPES` constant in `lib/constants/item-types.ts`; display only, no gating yet (Completed)
