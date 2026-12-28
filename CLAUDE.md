# DevStash

A developer knowledge hub for snippets, commands, prompts, notes, files, images, links and custom types.

## Context Files

Read the following to get the full context of the project:

- @context/project-overview.md
- @context/coding-standards.md
- @context/ai-interaction.md
- @context/current-feature.md

## Commands

- `npm run dev` — start the dev server (http://localhost:3000)
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint (flat config in `eslint.config.mjs`, uses `eslint-config-next`)
- `npm run test` — Vitest unit tests, single run (`vitest.config.mts`)
- `npm run test:watch` — Vitest in watch mode

Unit tests cover server actions and utilities only (`src/actions`, `src/lib`), not components. See Testing in `context/coding-standards.md`.

## Neon Database (MCP)

When using the Neon MCP server:

- **Project:** always use the `devstash` project (ID `fancy-silence-51306324`). Don't list or act on any other Neon project.
- **Branch:** always use the development branch (ID `br-plain-snow-bi4mnphc`, endpoint `ep-young-night-bioqqlj5`) for every query, schema check and SQL statement. This is the branch `DATABASE_URL` in `.env` points to.
- **Production is off-limits:** never read from, write to, run migrations on, reset or delete the production branch unless I explicitly say "production" in my request. "The database" or "the DB" means the development branch.
- Always pass the project ID and development branch ID explicitly. Never rely on the project's default branch, which is usually production.
- If the project or branch can't be found, or it's unclear which branch a request means, stop and ask. Never fall back to production.
- Destructive operations (dropping tables, deleting data, resetting or deleting branches) need my confirmation, even on the development branch.
- Schema changes still go through `npx prisma migrate dev`, never through raw SQL via MCP (see Database Migrations in `context/project-overview.md`).

## Next.js version caveat

This Next.js version differs from older releases. Per AGENTS.md, consult the bundled docs in `node_modules/next/dist/docs/` before writing Next.js code rather than relying on prior knowledge.
