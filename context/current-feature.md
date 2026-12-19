# Current Feature: Auth Phase 1 - NextAuth + GitHub Provider

Set up NextAuth v5 with the Prisma adapter and GitHub OAuth, using NextAuth's default pages for testing.

## Status

In Progress

## Goals

- Install NextAuth v5 (`next-auth@beta`) and `@auth/prisma-adapter`
- Split auth config pattern for edge compatibility:
  - `src/auth.config.ts` — edge-compatible config (providers only, no adapter)
  - `src/auth.ts` — full config with Prisma adapter and JWT session strategy
- GitHub OAuth provider
- `src/app/api/auth/[...nextauth]/route.ts` exports handlers from `auth.ts`
- `src/proxy.ts` protects `/dashboard/*` and redirects unauthenticated users to sign-in
- `src/types/next-auth.d.ts` extends the Session type with `user.id`
- Testing: `/dashboard` redirects to sign-in → "Sign in with GitHub" → redirected back to `/dashboard` after auth

## Notes

- Use Context7 to verify the newest NextAuth v5 config and conventions
- Use `next-auth@beta` (not `@latest`, which installs v4)
- Proxy file must be at `src/proxy.ts` (same level as `app/`)
- Use a named export: `export const proxy = auth(...)`, not a default export
- Use `session: { strategy: 'jwt' }` with the split config pattern
- Don't set a custom `pages.signIn` — use NextAuth's default page
- Environment variables: `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`
- References: https://authjs.dev/getting-started/installation#edge-compatibility, https://authjs.dev/getting-started/adapters/prisma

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
- **Fix Mobile Sheet Backdrop + Quick Wins** — `DashboardShell` closes the mobile drawer when the viewport reaches the desktop breakpoint (`matchMedia` listener), so the sheet backdrop no longer stays blurred over the page; `md:hidden` removed from `SheetContent`. Quick wins from the code-scanner report: pinned items and sidebar favorites capped at 10 (`PINNED_ITEMS_LIMIT`, `SIDEBAR_FAVORITES_LIMIT`), `lib/prisma.ts` throws a clear error when `DATABASE_URL` is missing, ESLint ignores `src/generated/**`, `TypeDot` has `role="img"`, `Count` no longer exported, dashboard components import `cn` from `@/lib/utils`; `code-scanner` subagent added in `.claude/agents/` (Completed)
