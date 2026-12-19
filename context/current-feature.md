# Current Feature: Auth Phase 2 - Credentials (Email/Password) Provider

Add a Credentials provider for email/password sign-in, plus a registration API route.

## Status

In Progress

## Goals

- Use `bcryptjs` for hashing (already installed)
- `password` field on the User model (already present in the schema as `String?`, so no migration needed)
- `src/auth.config.ts`: add a Credentials provider with an `authorize: () => null` placeholder (keeps the config edge-safe)
- `src/auth.ts`: override the Credentials provider with real bcrypt validation (look up the user by email, compare the password hash)
- `POST /api/auth/register` route:
  - Accepts `name`, `email`, `password`, `confirmPassword`
  - Validates the input (Zod, per coding standards) and checks the passwords match
  - Checks the user doesn't already exist
  - Hashes the password with bcryptjs
  - Creates the user
  - Returns a success or error JSON response with the right status codes
- GitHub OAuth keeps working

## Notes

- Split pattern: `auth.config.ts` is shared with `proxy.ts` (edge-safe, no Prisma/bcrypt), so it only gets the placeholder; `auth.ts` replaces it with the real `authorize`
- JWT sessions are already in place (required for Credentials); the session callback already copies `token.sub` to `session.user.id`
- Seed uses bcryptjs with 12 rounds; match that in registration
- Testing:
  1. Register via curl: `curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d '{"name":"Test","email":"test@test.com","password":"password123","confirmPassword":"password123"}'`
  2. Go to `/api/auth/signin`
  3. Sign in with email/password
  4. Verify redirect to `/dashboard`
  5. Verify GitHub OAuth still works
- Reference: https://authjs.dev/getting-started/authentication/credentials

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
- **Auth Phase 1 - NextAuth + GitHub Provider** — NextAuth v5 (`next-auth@beta`) with `@auth/prisma-adapter`; split config: edge-safe `src/auth.config.ts` (GitHub provider only) and `src/auth.ts` (Prisma adapter reusing `lib/prisma.ts`, JWT sessions, session callback copying `token.sub` to `session.user.id`); handlers exported from `src/app/api/auth/[...nextauth]/route.ts`; `src/proxy.ts` (named `proxy` export, matcher `/dashboard/:path*`) redirects unauthenticated users to the default `/api/auth/signin` with a `callbackUrl`; `src/types/next-auth.d.ts` adds `user.id` to Session; GitHub sign-in verified end to end (account and user rows created); dashboard still reads demo user data (Completed)
