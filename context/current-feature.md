# Current Feature: Auth Phase 3 - Auth UI (Sign In, Register & Sign Out)

Replace the NextAuth default pages with custom sign-in and register pages, and show the signed-in user's avatar, name and a sign-out menu at the bottom of the sidebar.

## Status

In Progress

## Goals

- **Sign in page (`/sign-in`)**: email and password fields, "Sign in with GitHub" button, link to register, form validation and error display
- **Register page (`/register`)**: name, email, password and confirm password fields; validation (passwords match, email format); submits to `/api/auth/register`; redirects to `/sign-in` on success
- **Sidebar user area**: user avatar (GitHub image or initials fallback) and user name at the bottom of the sidebar
- Dropdown/dropup on avatar click with a "Sign out" link; signing out logs the user out and redirects
- Link to `/profile` from the user area
- Reusable avatar component that handles both the image and the initials case (e.g. "Brad Traversy" → "BT")
- NextAuth configured to use the custom sign-in page instead of `/api/auth/signin`

## Notes

- Spec: `context/features/auth-phase-3-spec.md`
- Avatar logic: use `image` when the user has one (GitHub), otherwise initials from `name`
- Reuse the existing `loginSchema`/`registerSchema` in `src/lib/validations/auth.ts` for client-side validation
- `src/proxy.ts` currently redirects unauthenticated users to `/api/auth/signin`; this should point to `/sign-in` (via `pages.signIn` in the auth config)
- Spec conflicts to resolve during implementation:
  - "Dropdown on avatar click" and "clicking on the icon should go to `/profile`" both describe the avatar click; likely the avatar opens the menu, with a "Profile" entry linking to `/profile`
  - Testing step 4 says "avatar shows in top bar", but the requirements place it at the bottom of the sidebar
- `/profile` page itself is not in scope (link only)
- Dashboard data still reads the demo user; switching data to the signed-in user is not in this spec
- Testing: custom `/sign-in` renders; GitHub and email/password sign-in work; avatar shows (image or initials); dropdown opens; sign out logs out and redirects; `/register` creates an account and redirects to `/sign-in`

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
- **Auth Phase 2 - Credentials Provider** — Credentials provider added to edge-safe `src/auth.config.ts` as an `authorize: () => null` placeholder and overridden in `src/auth.ts` with Zod-validated bcrypt login (email trimmed and lowercased; users without a password rejected); `POST /api/auth/register` (`src/app/api/auth/register/route.ts`) validates name/email/password/confirmPassword, returns 400 on invalid input, 409 on duplicate email (including the P2002 race), hashes with bcryptjs (12 rounds) and returns 201 with the user; shared `loginSchema`/`registerSchema` in `src/lib/validations/auth.ts` (8–72 char passwords); `zod` added as a direct dependency; no migration needed (`password` already on User); registration, credentials sign-in and GitHub OAuth verified (Completed)
