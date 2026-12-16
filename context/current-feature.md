# Current Feature

**Prisma + Neon PostgreSQL Setup** — Set up Prisma 7 ORM with a Neon PostgreSQL (serverless) database and create the initial schema.

## Status

In Progress

## Goals

- Use Neon PostgreSQL (serverless)
- Install and configure Prisma 7 (note breaking changes from earlier versions)
- Create initial schema based on the data models in `context/project-overview.md` (this will evolve)
- Include NextAuth models (Account, Session, VerificationToken)
- Add appropriate indexes and cascade deletes
- Create the initial migration with `prisma migrate dev` (never `db push`)

## Notes

- `DATABASE_URL` points to the Neon **development** branch; a separate **production** branch exists. Always create migrations, never push directly unless specified.
- Prisma 7 has breaking changes. Read the full upgrade guide before implementing: https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7
- Setup guide: https://www.prisma.io/docs/getting-started/prisma-orm/quickstart/prisma-postgres
- Prisma docs: https://prisma.io/docs (fetch latest)
- Spec: `context/features/database-spec.md`

## History

<!-- Keep this updated. Earliest to latest -->

- **Initial setup** — Next.js 16 + React 19 + Tailwind CSS v4 scaffold, default assets removed, project context docs added (Completed)
- **Dashboard UI Phase 1** — shadcn/ui setup (Button, Input, Kbd), `/dashboard` route with sidebar/main placeholders, logo, top bar with search and action buttons (display only), dark theme matched to design (Completed)
- **Dashboard UI Phase 2** — Sidebar with type links (`/items/[slug]`), favorite/recent collections, user avatar area, collapsible sections; toggle collapses to an icon rail (types only) on desktop and opens a drawer (shadcn Sheet) on mobile; type color tokens and icon map in `lib/constants/item-types.ts` (Completed)
- **Dashboard UI Phase 3** — Main dashboard area: header, 4 stats cards (items, collections, favorite items, favorite collections), collection cards grid with type-colored borders and icons, pinned items and 10 recent items as item rows with tags and dates; type border/background color maps added to `lib/constants/item-types.ts` (Completed)
