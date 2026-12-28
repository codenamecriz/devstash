# Item CRUD Architecture

A design for creating, viewing, editing and deleting all 7 item types through one set of code. **Nothing here is built yet** unless it is marked "exists". Code blocks are sketches and have not been compiled.

See [item-types.md](item-types.md) for the types and their fields.

## The design in brief

- **One action file** (`src/actions/items.ts`) handles every mutation. It never branches on item type.
- **Queries live in `src/lib/db/items.ts`** and are called directly from server components.
- **One route** (`/items/[type]`) lists any type. An item opens in a drawer on top of the list.
- **Components adapt by type**, mostly by content type (`TEXT`, `FILE`, `URL`).
- **Validation rules per type live in a Zod schema**, so the server can enforce what the database does not.

## Prerequisites

These must be done first or together with the first CRUD feature:

1. **Read the signed-in user's data.** `lib/db/items.ts` and `lib/db/collections.ts` still filter by `demo@devstash.io`. If mutations save to the session user, new items will not appear on the dashboard for anyone else. Each query should take a `userId`, as `getProfile(userId)` already does.
2. **Protect the route.** Add `/items/:path*` to the matcher in `src/proxy.ts`. Pages and actions must still check the session themselves.

## File structure

```
src/
├── actions/
│   └── items.ts                  # new: createItem, updateItem, deleteItem, setItemFlag
├── app/(dashboard)/items/[type]/
│   ├── page.tsx                  # new: list for one type
│   └── not-found.tsx             # new: unknown type
├── components/items/
│   ├── ItemList.tsx              # new: server, fetches and lists items
│   ├── ItemRow.tsx               # move from components/dashboard, add link
│   ├── ItemDrawerLoader.tsx      # new: server, fetches the open item
│   ├── ItemDrawer.tsx            # new: client, Sheet with view and edit modes
│   ├── ItemActions.tsx           # new: client, favorite, pin, copy, edit, delete
│   ├── ItemContent.tsx           # new: picks the view for the type
│   ├── ItemForm.tsx              # new: client, used for create and edit
│   ├── ItemTypeFields.tsx        # new: picks the inputs for the type
│   ├── NewItemDialog.tsx         # new: client, opened from the top bar
│   └── DeleteItemDialog.tsx      # new: client, confirmation
└── lib/
    ├── constants/item-types.ts   # extend: content type map, slug lookup
    ├── db/items.ts               # extend: getItemsByType, getItemById, userId arguments
    └── validations/items.ts      # new: Zod schemas
```

`components/ui/` still needs a textarea and a select. Sheet, Dialog, AlertDialog and Sonner toasts exist.

## Routing: `/items/[type]`

The sidebar already links to plural slugs such as `/items/snippets`. The page turns the slug back into a type name and rejects anything else:

```ts
// lib/constants/item-types.ts
export function getItemTypeFromSlug(slug: string): string | undefined {
  return SYSTEM_ITEM_TYPE_ORDER.find((name) => getItemTypeSlug(name) === slug);
}
```

```tsx
// app/(dashboard)/items/[type]/page.tsx
export function generateStaticParams() {
  return SYSTEM_ITEM_TYPE_ORDER.map((name) => ({ type: getItemTypeSlug(name) }));
}

export default async function ItemsPage({ params, searchParams }: PageProps<"/items/[type]">) {
  const { type: slug } = await params;
  const typeName = getItemTypeFromSlug(slug);
  if (!typeName) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1>{getItemTypeLabel(typeName)}</h1>
      <Suspense fallback={<ItemListSkeleton />}>
        <ItemList typeName={typeName} />
      </Suspense>
      <Suspense fallback={null}>
        <ItemDrawerLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
```

Why it looks like this (Cache Components is on in this project):

- **`generateStaticParams`** makes the 7 slugs known at build time, so the page can await `params` outside `<Suspense>` and the heading can be prerendered. Without it, reading `params` must be wrapped in `<Suspense>`.
- **`ItemList` and `ItemDrawerLoader`** depend on the request, so they stay inside `<Suspense>` and call `await connection()` before Prisma, like the dashboard sections do.
- **`searchParams` is passed down as a promise.** Awaiting it in the page itself would stop the shell from being prerendered.

### Opening an item

The URL holds the open item: `/items/snippets?item=<id>`. `ItemRow` is a link that adds the parameter, and closing the drawer removes it.

This follows the drawer in the design screenshot, keeps fetching in server components, and makes refresh, the back button and shared links work. The dashboard can use the same loader with `/dashboard?item=<id>`.

The cost is a server round trip per open. If the drawer feels slow, open it straight away with a skeleton while the item loads.

If the item does not exist or belongs to someone else, show the same "Item not found" message in the drawer for both cases.

## Queries: `lib/db/items.ts`

| Function                        | Returns                                                                  |
| ------------------------------- | ------------------------------------------------------------------------ |
| `getItemsByType(userId, type)`  | `ItemSummary[]`, the same shape `ItemRow` uses today                     |
| `getItemById(userId, itemId)`   | Full item with payload fields, tags and collections, or `null`           |
| Existing queries                | Same as now, with a `userId` argument                                    |

- Every query filters by `userId`, including `getItemById`.
- Lists do not select `content`, which can be large.
- Lists need a limit. Start with a fixed `take` and add pagination later.

The form also needs the user's collections for its picker. That is a small new query in `lib/db/collections.ts`, because `getSidebarCollections` only returns a limited set.

## Mutations: `actions/items.ts`

| Action                               | Purpose                                            |
| ------------------------------------ | -------------------------------------------------- |
| `createItem(input)`                  | Create an item with its tags and collections       |
| `updateItem(itemId, input)`          | Save the edit form                                 |
| `deleteItem(itemId)`                 | Delete one item                                    |
| `setItemFlag(itemId, flag, value)`   | Favorite and pin buttons, without the full form    |

Each action follows the same steps, and returns `{ success, data, error }` plus `fieldErrors` like `actions/profile.ts`:

1. Check the session with `auth()`.
2. Validate the input with Zod.
3. Write with Prisma, always scoped to the session user.
4. Refresh the UI.
5. Return the result. Log unexpected errors and return a generic message.

```ts
export async function updateItem(itemId: string, input: unknown): Promise<ItemActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: SIGNED_OUT_ERROR };

  const parsed = itemSchema.safeParse(input);
  if (!parsed.success) return { success: false, fieldErrors: toFieldErrors(parsed.error) };

  const { type, tags, collectionIds, ...fields } = parsed.data;
  // update({ where: { id: itemId, userId, itemType: { name: type } }, data: ... })
}
```

### Rules for writes

- **Ownership:** put `userId` in the `where` of every update and delete. Never look an item up by `id` alone. Prisma throws `P2025` when nothing matches; return that as "Item not found".
- **Collections:** check that every `collectionId` belongs to the user. Otherwise a user could add items to someone else's collection.
- **Type is fixed after creation.** Including the type in the `where` also stops a snippet from being saved with link fields.
- **System types:** look up `itemTypeId` with `isSystem: true` and the type name. Do not accept an `itemTypeId` from the client.
- **Tags are shared by all users** (`Tag.name` is unique). Trim and lowercase names, use `connectOrCreate`, and on edit replace the item's links only. Never rename or delete a `Tag` row as part of an item edit.
- **Collection order:** "recent" collections sort by `updatedAt`, which adding or removing an item does not change. Update it explicitly if those changes should count.

### Refreshing the UI

A change can affect the list, the dashboard, the sidebar counts and the drawer. Call `revalidatePath("/", "layout")` after a successful write. It covers all of them and clears the client cache.

The lighter `refresh()` from `next/cache` only reruns the current route. Per the bundled docs, routes prefetched earlier can still show old data until they go stale.

## Where type-specific logic lives

| Concern                             | Location                                    |
| ----------------------------------- | ------------------------------------------- |
| Icon, color, label, slug            | `lib/constants/item-types.ts` (exists)      |
| Type to content type                | `lib/constants/item-types.ts` (new map)     |
| Which fields are allowed/required   | `lib/validations/items.ts`                  |
| Which inputs to show                | `ItemTypeFields`                            |
| How the payload is displayed        | `ItemContent`                               |
| What "Copy" copies                  | `ItemActions`                               |
| **Actions and queries**             | **No type branches**                        |

The map gives the server one source for `contentType`, so the client never sends it:

```ts
export const ITEM_TYPE_CONTENT = {
  snippet: "TEXT",
  prompt: "TEXT",
  command: "TEXT",
  note: "TEXT",
  file: "FILE",
  image: "FILE",
  link: "URL",
} as const;
```

The schema is where the server learns the rules, because the database allows any combination of payload fields:

```ts
const base = { title, description, tags, collectionIds };

export const itemSchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.enum(["snippet", "command"]), content, language }),
  z.object({ ...base, type: z.enum(["prompt", "note"]), content }),
  z.object({ ...base, type: z.literal("link"), url }),
  // file and image are added together with uploads
]);
```

Zod drops unknown keys, so a link cannot be saved with `content`. Limit `url` to `http` and `https`: a `javascript:` URL rendered as a link would run code in the user's browser.

## Component responsibilities

| Component          | Kind   | Responsibility                                                                    |
| ------------------ | ------ | --------------------------------------------------------------------------------- |
| `ItemList`         | Server | Checks the session, fetches items for a type, shows rows or an empty state        |
| `ItemRow`          | Server | One item summary; links to the drawer. Same for every type                        |
| `ItemDrawerLoader` | Server | Reads `?item=`, fetches the item, renders `ItemDrawer` or nothing                 |
| `ItemDrawer`       | Client | Sheet, header, tags, collections and dates; switches between view and edit        |
| `ItemActions`      | Client | Favorite, pin, copy, edit and delete buttons                                      |
| `ItemContent`      | Shared | Chooses the display for the payload                                               |
| `ItemForm`         | Client | Shared fields, submit, errors; calls `createItem` or `updateItem`                 |
| `ItemTypeFields`   | Client | Chooses the inputs for the type                                                   |
| `NewItemDialog`    | Client | Type picker plus `ItemForm`; preselects the type when opened on `/items/[type]`   |
| `DeleteItemDialog` | Client | Confirms, calls `deleteItem`, closes the drawer                                   |

How the two adapting components differ by type:

| Type             | `ItemContent` (view)                 | `ItemTypeFields` (form)       |
| ---------------- | ------------------------------------ | ----------------------------- |
| snippet, command | Code block, highlighted by `language` | Code textarea, language select |
| prompt, note     | Rendered Markdown                    | Markdown editor               |
| link             | URL that opens in a new tab          | URL input                     |
| file             | File name, size, download            | Upload                        |
| image            | Preview, file name, size             | Upload                        |

Reuse what exists: `useActionState` with `useSubmitWithoutReset` keeps form values after a failed save (the form can turn its `FormData` into the action's input object), and `toast` reports success. `FormField` and `FormError` are in `components/auth/`; move them to `components/shared/` when items start using them.

## File and image items

These need Cloudflare R2, which is not set up. Build the other five types first; the structure above does not change.

- **Upload:** an API route (`/api/upload`), following the coding standards. It checks the session, size and file type, and stores the file under a key that includes the user's ID.
- **Create:** the form sends the returned key to `createItem`. The server checks that the key belongs to the user and never accepts a full `fileUrl` from the client.
- **Delete:** removing the row does not remove the file. Delete the R2 object after the database delete succeeds, and log failures.

This adds one content-specific step to `deleteItem`: if the item has a file, clean it up. It depends on `fileUrl` being set, not on the type name.

## Suggested build order

1. Prerequisites, then the `/items/[type]` list
2. Drawer in view mode for text and link types
3. Create, with the schema and `NewItemDialog`
4. Edit, delete, favorite and pin
5. File and image types with R2

The validation schemas and actions are the parts to unit test. Tests use Vitest and live next to the source files (see Testing in `context/coding-standards.md`).

## Open decisions

- **Syntax highlighting and Markdown:** no library is chosen. Rendered Markdown must be sanitized, or have raw HTML turned off.
- **Pro limits:** the overview says gating comes before launch. When it does, the check for 50 items and Pro-only types belongs in `createItem`, with the UI only reflecting it.
- **Custom types:** this design assumes the 7 system types. Custom types would need a stored content type and color.

## Sources

- `context/project-overview.md`, `context/coding-standards.md`, `context/screenshots/dashboard-ui-drawer.png`
- `docs/item-types.md` (the research prompt lists `docs/content-types.md`, which does not exist)
- `prisma/schema.prisma`
- `src/lib/constants/item-types.ts` (the prompt lists `src/lib/constants.tsx`, which does not exist)
- Existing patterns in `src/actions/profile.ts`, `src/lib/db/`, `src/app/(dashboard)/`, `src/components/dashboard/`, `src/proxy.ts`
- Bundled Next.js 16.5.1 docs: dynamic routes, `generateStaticParams`, `page`, `refresh`, `revalidatePath`
