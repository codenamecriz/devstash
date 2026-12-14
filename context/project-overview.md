# DevStash — Project Overview

> One fast, searchable, AI-enhanced hub for all of a developer's knowledge and resources.

---

## 1. Problem

Developers keep their essentials scattered:

| What | Where it usually lives |
| --- | --- |
| Code snippets | VS Code, Notion |
| AI prompts | Old chat threads |
| Context files | Buried in projects |
| Useful links | Browser bookmarks |
| Docs | Random folders |
| Commands | `.txt` files, bash history |
| Project templates | GitHub Gists |

The result is context switching, lost knowledge, and inconsistent workflows. DevStash puts all of it in one place.

## 2. Target Users

| Persona | Primary need |
| --- | --- |
| **Everyday Developer** | Quickly grab snippets, prompts, commands, links |
| **AI-first Developer** | Save prompts, contexts, workflows, system messages |
| **Content Creator / Educator** | Store code blocks, explanations, course notes |
| **Full-stack Builder** | Collect patterns, boilerplates, API examples |

---

## 3. Core Concepts

```mermaid
flowchart LR
    U[User] --> I[Items]
    U --> C[Collections]
    I -- "has one" --> T[Item Type]
    I -- "many-to-many" --> C
    I -- "many-to-many" --> G[Tags]
```

- **Item**: a single saved resource (snippet, prompt, link, file…).
- **Item type**: what kind of item it is. Determines icon, color, and content kind.
- **Collection**: a user-defined group of items of any type. An item can live in many collections (e.g. a React snippet in both *React Patterns* and *Interview Prep*).
- **Tag**: a free-form label on an item, used for search and filtering.

### 3.1 System Item Types

System types are seeded, shared by all users, and cannot be edited or deleted. Users can create custom types later (Pro).

| Type | Content kind | Color | Icon ([Lucide](https://lucide.dev/icons)) | Plan |
| --- | --- | --- | --- | --- |
| Snippet | text | `#3b82f6` blue | [`Code`](https://lucide.dev/icons/code) | Free |
| Prompt | text | `#8b5cf6` purple | [`Sparkles`](https://lucide.dev/icons/sparkles) | Free |
| Command | text | `#f97316` orange | [`Terminal`](https://lucide.dev/icons/terminal) | Free |
| Note | text | `#fde047` yellow | [`StickyNote`](https://lucide.dev/icons/sticky-note) | Free |
| Link | url | `#10b981` emerald | [`Link`](https://lucide.dev/icons/link) | Free |
| File | file | `#6b7280` gray | [`File`](https://lucide.dev/icons/file) | Pro |
| Image | file | `#ec4899` pink | [`Image`](https://lucide.dev/icons/image) | Pro |

Item list URLs use the plural type slug, e.g. `/items/snippets`, `/items/prompts`.

---

## 4. Features

### A. Items
- Create, view, and edit items in a quick-access **drawer** (no full page navigation).
- Markdown editor for text types, with syntax highlighting for code.
- File upload for `file` / `image` types (Cloudflare R2).
- Import code from a local file.
- Favorite and pin items (pinned items sort to the top).
- "Recently used" list.

### B. Collections
- Create collections holding items of any type.
- Add or remove an item to/from multiple collections.
- See which collections an item belongs to.
- Favorite collections.

### C. Search
Search across **titles, content, tags, and types**.

### D. Authentication
- Email + password
- GitHub OAuth

### E. Other
- Export data (JSON / ZIP) (Pro)
- Dark mode by default, light mode optional

### F. AI Features (Pro)
| Feature | Description |
| --- | --- |
| Auto-tag suggestions | Suggest tags from item content |
| Summaries | Short summary of long notes/files |
| Explain This Code | Plain-language explanation of a snippet |
| Prompt optimizer | Rewrite a prompt to be clearer and more effective |

---

## 5. Tech Stack

| Layer | Choice | Docs |
| --- | --- | --- |
| Framework | Next.js 16 (App Router) + React 19 | [nextjs.org/docs](https://nextjs.org/docs) — also bundled in `node_modules/next/dist/docs/` |
| Language | TypeScript | [typescriptlang.org](https://www.typescriptlang.org/docs/) |
| Database | Neon (serverless PostgreSQL) | [neon.com/docs](https://neon.com/docs) |
| ORM | Prisma 7 | [prisma.io/docs](https://www.prisma.io/docs) |
| Auth | Auth.js / NextAuth v5 + Prisma adapter | [authjs.dev](https://authjs.dev) |
| File storage | Cloudflare R2 (S3-compatible API) | [developers.cloudflare.com/r2](https://developers.cloudflare.com/r2/) |
| Caching | Redis (optional, later) | — |
| AI | OpenAI `gpt-5-nano` | [platform.openai.com/docs](https://platform.openai.com/docs) |
| Styling | Tailwind CSS v4 + shadcn/ui | [tailwindcss.com](https://tailwindcss.com/docs) · [ui.shadcn.com](https://ui.shadcn.com) |
| Icons | Lucide (ships with shadcn/ui) | [lucide.dev](https://lucide.dev) |
| Payments | Stripe (subscriptions) | [docs.stripe.com](https://docs.stripe.com/billing/subscriptions/overview) |

**Architecture:** one repo, one Next.js app. Pages are server-rendered, with client components where interactivity is needed. Backend work (saving items, file uploads, AI calls, Stripe webhooks) goes through Route Handlers / Server Actions.

```mermaid
flowchart LR
    B[Browser] --> N[Next.js app<br/>SSR pages + API routes]
    N --> P[(Neon Postgres<br/>via Prisma)]
    N --> R2[(Cloudflare R2<br/>files & images)]
    N --> AI[OpenAI API]
    N --> S[Stripe]
    S -- webhooks --> N
    N -. optional .-> RD[(Redis cache)]
```

> ⚠️ **Database rule:** never use `prisma db push` or change the database structure by hand. Every schema change is a migration created with `prisma migrate dev`, committed, and applied to production with `prisma migrate deploy`.

---

## 6. Data Model

### 6.1 Entity Relationships

```mermaid
erDiagram
    User ||--o{ Item : owns
    User ||--o{ Collection : owns
    User ||--o{ ItemType : "owns (custom only)"
    User ||--o{ Tag : owns
    User ||--o{ Account : "OAuth accounts"
    User ||--o{ Session : sessions
    ItemType ||--o{ Item : categorizes
    ItemType ||--o{ Collection : "default type"
    Item ||--o{ ItemCollection : ""
    Collection ||--o{ ItemCollection : ""
    Item }o--o{ Tag : tagged
```

### 6.2 Prisma Schema (draft)

This is a starting point, not final. Check it against the current Prisma 7 and Auth.js docs before the first migration (see the notes after the schema).

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
  // Prisma 7: the connection URL is set in prisma.config.ts, not here
}

// ─── Auth (Auth.js / NextAuth v5) ────────────────────────────────

model User {
  id                   String    @id @default(cuid())
  name                 String?
  email                String    @unique
  emailVerified        DateTime?
  image                String?
  passwordHash         String?   // null for OAuth-only users

  // Billing
  isPro                Boolean   @default(false)
  stripeCustomerId     String?   @unique
  stripeSubscriptionId String?   @unique

  accounts    Account[]
  sessions    Session[]
  items       Item[]
  itemTypes   ItemType[]
  collections Collection[]
  tags        Tag[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Account {
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@id([provider, providerAccountId])
}

model Session {
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model VerificationToken {
  identifier String
  token      String
  expires    DateTime

  @@id([identifier, token])
}

// ─── Domain ──────────────────────────────────────────────────────

enum ContentType {
  TEXT // snippet, prompt, command, note
  URL  // link
  FILE // file, image
}

model ItemType {
  id          String      @id @default(cuid())
  name        String      // "snippet", "prompt", …
  slug        String      // "snippets" → /items/snippets
  icon        String      // Lucide icon name, e.g. "Code"
  color       String      // hex, e.g. "#3b82f6"
  contentType ContentType
  isSystem    Boolean     @default(false)
  isPro       Boolean     @default(false)

  userId String? // null for system types
  user   User?   @relation(fields: [userId], references: [id], onDelete: Cascade)

  items              Item[]
  defaultCollections Collection[]

  @@unique([userId, slug])
}

model Item {
  id          String      @id @default(cuid())
  title       String
  description String?
  contentType ContentType

  content  String? // TEXT: markdown / code
  url      String? // URL: link target
  fileUrl  String? // FILE: R2 object URL/key
  fileName String? // FILE: original filename
  fileSize Int?    // FILE: bytes
  language String? // optional, for syntax highlighting

  isFavorite Boolean   @default(false)
  isPinned   Boolean   @default(false)
  lastUsedAt DateTime? // for "Recently used"

  userId     String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  itemTypeId String
  itemType   ItemType @relation(fields: [itemTypeId], references: [id])

  collections ItemCollection[]
  tags        Tag[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId, itemTypeId])
  @@index([userId, isPinned])
  @@index([userId, lastUsedAt])
}

model Collection {
  id          String  @id @default(cuid())
  name        String
  description String?
  isFavorite  Boolean @default(false)

  userId        String
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  defaultTypeId String?   // type used for styling a collection with no items
  defaultType   ItemType? @relation(fields: [defaultTypeId], references: [id])

  items ItemCollection[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId])
}

model ItemCollection {
  itemId       String
  collectionId String
  addedAt      DateTime @default(now())

  item       Item       @relation(fields: [itemId], references: [id], onDelete: Cascade)
  collection Collection @relation(fields: [collectionId], references: [id], onDelete: Cascade)

  @@id([itemId, collectionId])
  @@index([collectionId])
}

model Tag {
  id     String @id @default(cuid())
  name   String
  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  items  Item[] // implicit many-to-many

  @@unique([userId, name])
}
```

### 6.3 Notes on the Schema

How this draft differs from the original notes:

- **`contentType` has three values (`TEXT | URL | FILE`).** The original notes listed only `text | file`, but links are their own kind of content with a `url` field.
- **Tags belong to a user.** The original `Tag` had only `id` and `name`, which would make every tag global and visible to everyone. Tags are now unique per user.
- **`lastUsedAt` on Item** supports the "Recently used" feature.
- **`slug`, `contentType`, `isPro` on ItemType** drive the `/items/[slug]` routes, the editor that gets shown, and gating for file/image types.
- **`passwordHash` on User** is needed for email/password sign-in. With the Credentials provider, Auth.js requires **JWT sessions**, so the `Session` table may go unused. Decide this before the first migration.
- **Collection color is computed, not stored.** A card's background color comes from the most common item type in the collection, falling back to `defaultType` when the collection is empty.

### 6.4 Prisma 7 Setup

Check each of these against the current Prisma 7 docs:

- The generator is `prisma-client` (not `prisma-client-js`), with an explicit `output` path.
- The connection URL lives in `prisma.config.ts`.
- The client needs a driver adapter. For Neon that is `@prisma/adapter-neon` (or `@prisma/adapter-pg`).
- System item types are seeded through a seed script (`prisma db seed`), not by hand.

---

## 7. Routes (proposed)

| Route | Purpose |
| --- | --- |
| `/` | Dashboard: collection grid + recent/pinned items |
| `/items/[type]` | All items of one type, e.g. `/items/snippets` |
| `/collections` | All collections |
| `/collections/[id]` | Items in one collection |
| `/search?q=` | Search results |
| `/settings` | Account, billing, export |
| `/sign-in`, `/sign-up` | Auth |
| `/api/auth/[...nextauth]` | Auth.js handlers |
| `/api/upload` | R2 upload (signed URL) |
| `/api/ai/*` | AI features (Pro) |
| `/api/webhooks/stripe` | Stripe subscription events |

Items open in a drawer on top of whatever list is showing, not as a separate page.

---

## 8. Monetization

Freemium, two tiers.

| | **Free** | **Pro** — $8/mo or $72/yr |
| --- | --- | --- |
| Items | 50 total | Unlimited |
| Collections | 3 | Unlimited |
| System types | All except File & Image | All |
| File & image uploads | ❌ | ✅ |
| Custom types | ❌ | ✅ (later) |
| Search | Basic | Full |
| AI features | ❌ | ✅ auto-tag, summaries, explain code, prompt optimizer |
| Export (JSON/ZIP) | ❌ | ✅ |
| Support | Standard | Priority |

> 🚧 **During development:** build the Pro plumbing (`isPro`, Stripe IDs, gating helpers), but let **all users access every feature**. Keep plan checks in one helper (e.g. `canUse(user, feature)`) so enforcement can be switched on later with a single change.

---

## 9. UI / UX

### General
- Modern, minimal, developer-focused. References: [Notion](https://notion.so), [Linear](https://linear.app), [Raycast](https://raycast.com).
- **Dark mode by default**, light mode optional.
- Clean typography, generous whitespace, subtle borders and shadows.
- Syntax highlighting for code blocks.

### Layout

```
┌────────────────┬─────────────────────────────────────────┐
│  Sidebar       │  Main                                   │
│                │                                         │
│  ▸ Snippets    │  ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  ▸ Prompts     │  │Collection│ │Collection│ │Collection│ │
│  ▸ Commands    │  │ (bg =    │ │          │ │          │ │
│  ▸ Notes       │  │ top type)│ │          │ │          │ │
│  ▸ Links       │  └──────────┘ └──────────┘ └──────────┘ │
│  ▸ Files       │                                         │
│  ▸ Images      │  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐        │
│                │  │item │ │item │ │item │ │item │        │
│  Collections   │  │(bdr=│ │     │ │     │ │     │        │
│  ▸ React …     │  │type)│ │     │ │     │ │     │        │
│  ▸ Python …    │  └─────┘ └─────┘ └─────┘ └─────┘        │
└────────────────┴─────────────────────────────────────────┘
                              Item click → slide-over drawer ▸
```

- **Sidebar** (collapsible): item types linking to `/items/[type]`, then the most recent collections.
- **Main**: a grid of collection cards. Each card's **background** color comes from the type it holds most of. Items are listed below as cards with a **border** in their type's color.
- **Item drawer**: opens individual items quickly for viewing and editing.

### Responsive
- Desktop-first, but usable on mobile.
- The sidebar becomes a drawer on mobile.

### Micro-interactions
- Smooth transitions
- Hover states on cards
- Toast notifications for actions
- Loading skeletons

> 💡 Note yellow (`#fde047`) has low contrast on light backgrounds. Use it as an accent (border, icon), not behind text, or pick a darker shade for light mode.

---

## 10. Open Questions

- [ ] Session strategy: JWT (needed for Credentials sign-in) or database sessions?
- [ ] Search: Postgres full-text search at first, or an external service later? What does "basic" search mean on the Free plan?
- [ ] Does the free tier's 50-item limit apply to links and notes too, or only to some types?
- [ ] R2 access: public bucket URLs or signed URLs? Signed URLs are the safer choice for private files.
- [ ] Max file size per upload, and a total storage cap for Pro?
- [ ] Is Redis needed at launch, or can it wait?
