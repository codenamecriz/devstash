# Item Types

Reference for the 7 system item types in DevStash: what each is for, which fields it uses, and how it is displayed.

Each statement here is either **current** (in the code today) or **planned** (in `context/project-overview.md` but not built). At the time of writing, items are only listed on the dashboard and counted in the sidebar and profile. There are no `/items/[type]` pages, no item create/edit UI and no file uploads.

## Overview

Listed in display order (`SYSTEM_ITEM_TYPE_ORDER`).

| Type    | Icon (Lucide) | Color               | `contentType` | Route (planned)   | Plan |
| ------- | ------------- | ------------------- | ------------- | ----------------- | ---- |
| snippet | `Code`        | `#3b82f6` (blue)    | `TEXT`        | `/items/snippets` | Free |
| prompt  | `Sparkles`    | `#8b5cf6` (purple)  | `TEXT`        | `/items/prompts`  | Free |
| command | `Terminal`    | `#f97316` (orange)  | `TEXT`        | `/items/commands` | Free |
| note    | `StickyNote`  | `#fde047` (yellow)  | `TEXT`        | `/items/notes`    | Free |
| file    | `File`        | `#6b7280` (gray)    | `FILE`        | `/items/files`    | Pro  |
| image   | `Image`       | `#ec4899` (pink)    | `FILE`        | `/items/images`   | Pro  |
| link    | `Link`        | `#10b981` (emerald) | `URL`         | `/items/links`    | Free |

The sidebar already links to these routes. Pro status is currently only a `PRO` badge in the sidebar; nothing is gated yet.

## The types

"Key fields" are the fields specific to the type, on top of the [shared properties](#shared-properties). For note, file and image they are inferred from the schema and spec, because the seed has no items of those types.

### Snippet

- **Icon / color:** `Code`, `#3b82f6`
- **Purpose:** reusable code such as hooks, utilities, boilerplate and config files
- **Key fields:** `content` (the code), `language` (for syntax highlighting, e.g. `typescript`, `dockerfile`)
- **Seed data:** 4 items, all with a `language`

### Prompt

- **Icon / color:** `Sparkles`, `#8b5cf6`
- **Purpose:** AI prompts, system messages and workflows
- **Key fields:** `content` (the prompt text)
- **Seed data:** 3 items, none with a `language`. Their content uses Markdown and a `{{code}}` placeholder, which is only a convention in the text; no code processes it.

### Command

- **Icon / color:** `Terminal`, `#f97316`
- **Purpose:** shell commands and one-liners
- **Key fields:** `content` (the command), `language` (`bash` in the seed)
- **Seed data:** 5 items, all with `language: "bash"`

### Note

- **Icon / color:** `StickyNote`, `#fde047`
- **Purpose:** free-form notes, explanations and documentation
- **Key fields:** `content` (Markdown, per the planned editor for text types)
- **Seed data:** none

### File

- **Icon / color:** `File`, `#6b7280`
- **Purpose:** uploaded files such as context files and templates (Pro)
- **Key fields:** `fileUrl` (Cloudflare R2 URL), `fileName` (original name), `fileSize` (bytes)
- **Seed data:** none

### Image

- **Icon / color:** `Image`, `#ec4899`
- **Purpose:** uploaded images such as screenshots and diagrams (Pro)
- **Key fields:** `fileUrl`, `fileName`, `fileSize` (same as file)
- **Seed data:** none

### Link

- **Icon / color:** `Link`, `#10b981`
- **Purpose:** bookmarks to documentation, tools and references
- **Key fields:** `url`
- **Seed data:** 6 items

## Classification: text, file, URL

`Item.contentType` is a Prisma enum (`TEXT`, `FILE`, `URL`) that says which fields hold the item's payload.

| `contentType` | Types                          | Payload fields                    | Optional extra |
| ------------- | ------------------------------ | --------------------------------- | -------------- |
| `TEXT`        | snippet, prompt, command, note | `content`                         | `language`     |
| `FILE`        | file, image                    | `fileUrl`, `fileName`, `fileSize` | none           |
| `URL`         | link                           | `url`                             | none           |

Two things to know when writing item create/edit code:

- **The database does not enforce this table.** All payload fields are nullable, so a link without a `url` is valid to Postgres. Validation has to happen in the application.
- **`contentType` is stored on the item, not on `ItemType`.** Nothing guarantees that it matches the item's type, and `src/lib/constants/item-types.ts` has no type-to-`contentType` map. The seed derives it with `type === "link" ? "URL" : "TEXT"`, which does not cover file and image.

## Shared properties

Every item has these, whatever its type:

| Field                    | Notes                                             |
| ------------------------ | ------------------------------------------------- |
| `id`                     | cuid                                              |
| `title`                  | Required                                          |
| `description`            | Optional                                          |
| `contentType`            | Required, see above                               |
| `isFavorite`, `isPinned` | Default `false`                                   |
| `createdAt`, `updatedAt` | Set automatically                                 |
| `userId`                 | Owner; items are deleted with the user            |
| `itemTypeId`             | Required link to `ItemType`                       |
| `tags`                   | Many-to-many with `Tag`                           |
| `collections`            | Many-to-many with `Collection` (`ItemCollection`) |

Each `ItemType` row has `name`, `icon`, `color`, `isSystem` and an optional `userId`. System types have `isSystem: true` and `userId: null`. A set `userId` is meant for custom types, which are planned.

## Display

### Current

All types share the same components. Only the icon, color and label change.

| Place                             | What the type controls                                                      |
| --------------------------------- | --------------------------------------------------------------------------- |
| Item row (`ItemRow`)              | Left border color, icon, icon color and tinted icon background              |
| Collection card                   | Left border from the most-used type; one colored icon per type it contains  |
| Sidebar types                     | Icon, plural label, item count; `PRO` badge on file and image               |
| Sidebar recent collections        | Dot in the color of the most-used type                                      |
| Profile usage stats               | Icon, tinted background, plural label, item count                           |

The item row shows title, description, tags, date and pin/favorite markers for every type. It does not show `content`, `url`, `language` or file details, and the item queries in `src/lib/db/items.ts` do not select them.

### Planned

From the project overview:

- **Text types:** Markdown editor, with syntax highlighting for code blocks
- **File types:** file upload to Cloudflare R2
- **AI features (Pro):** "Explain This Code" and a prompt optimizer, which by name fit snippets/commands and prompts

The overview does not specify image previews, how links open, or other per-type layouts.

## Where the values live

| Value                          | Source                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Name, icon name, hex color     | `prisma/seed-data.ts` (`SYSTEM_ITEM_TYPES`), written to the `item_types` table by `prisma/seed.ts`      |
| Colors used by the UI          | `--color-<type>` tokens in `src/app/globals.css`, through class maps in `src/lib/constants/item-types.ts` |
| Icon components                | `ITEM_TYPE_ICONS`, keyed by the stored icon name (`"Code"`)                                             |
| Color class maps               | `ITEM_TYPE_TEXT_COLORS`, `_BORDER_COLORS`, `_DOT_COLORS`, `_BG_COLORS`, keyed by plural slug (`"snippets"`) |
| Order and Pro types            | `SYSTEM_ITEM_TYPE_ORDER`, `PRO_ITEM_TYPES`, keyed by singular name (`"snippet"`)                        |
| Slugs and labels               | `getItemTypeSlug` (`snippet` → `snippets`), `getItemTypeLabel` (`snippet` → `Snippets`)                 |

Things to watch for:

- **Colors are defined twice.** The UI never reads `ItemType.color` from the database. Changing a color means updating both `seed-data.ts` and `globals.css`.
- **Custom types would have no color.** The class maps only contain the 7 system slugs, so custom types will need another approach, such as using the stored `color`.
- **System type names are not unique at the database level.** `@@unique([name, userId])` does not block duplicates when `userId` is null, because Postgres treats nulls as distinct. The seed checks for an existing row first.

## Sources

- `context/project-overview.md`
- `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/seed-data.ts`
- `src/lib/constants/item-types.ts` (the research prompt lists `src/lib/constants.tsx`, which does not exist)
- `src/app/globals.css`, `src/lib/db/`, `src/components/dashboard/`, `src/components/profile/ProfileStats.tsx`

Based on the code only; the live database was not queried.
