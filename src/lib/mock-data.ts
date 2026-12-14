export type ContentType = "TEXT" | "URL" | "FILE";

export interface MockUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isPro: boolean;
}

export interface MockItemType {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  contentType: ContentType;
  isSystem: boolean;
  itemCount: number;
}

export interface MockCollection {
  id: string;
  name: string;
  description: string;
  isFavorite: boolean;
  itemCount: number;
  // Types present in the collection, most common first (drives card color + icons)
  typeIds: string[];
}

export interface MockItem {
  id: string;
  title: string;
  description: string;
  contentType: ContentType;
  content: string | null;
  url: string | null;
  language: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  tags: string[];
  itemTypeId: string;
  collectionIds: string[];
  createdAt: string;
  updatedAt: string;
}

export const currentUser: MockUser = {
  id: "user_1",
  name: "John Doe",
  email: "john@example.com",
  image: null,
  isPro: false,
};

export const itemTypes: MockItemType[] = [
  { id: "type_snippet", name: "Snippet", slug: "snippets", icon: "Code", color: "#3b82f6", contentType: "TEXT", isSystem: true, itemCount: 24 },
  { id: "type_prompt", name: "Prompt", slug: "prompts", icon: "Sparkles", color: "#8b5cf6", contentType: "TEXT", isSystem: true, itemCount: 18 },
  { id: "type_command", name: "Command", slug: "commands", icon: "Terminal", color: "#f97316", contentType: "TEXT", isSystem: true, itemCount: 15 },
  { id: "type_note", name: "Note", slug: "notes", icon: "StickyNote", color: "#fde047", contentType: "TEXT", isSystem: true, itemCount: 12 },
  { id: "type_file", name: "File", slug: "files", icon: "File", color: "#6b7280", contentType: "FILE", isSystem: true, itemCount: 5 },
  { id: "type_image", name: "Image", slug: "images", icon: "Image", color: "#ec4899", contentType: "FILE", isSystem: true, itemCount: 3 },
  { id: "type_link", name: "Link", slug: "links", icon: "Link", color: "#10b981", contentType: "URL", isSystem: true, itemCount: 8 },
];

export const collections: MockCollection[] = [
  {
    id: "col_react",
    name: "React Patterns",
    description: "Common React patterns and hooks",
    isFavorite: true,
    itemCount: 12,
    typeIds: ["type_snippet", "type_note", "type_link"],
  },
  {
    id: "col_python",
    name: "Python Snippets",
    description: "Useful Python code snippets",
    isFavorite: false,
    itemCount: 8,
    typeIds: ["type_snippet", "type_note"],
  },
  {
    id: "col_context",
    name: "Context Files",
    description: "AI context files for projects",
    isFavorite: true,
    itemCount: 5,
    typeIds: ["type_file", "type_note"],
  },
  {
    id: "col_interview",
    name: "Interview Prep",
    description: "Technical interview preparation",
    isFavorite: false,
    itemCount: 24,
    typeIds: ["type_note", "type_snippet", "type_link", "type_prompt"],
  },
  {
    id: "col_git",
    name: "Git Commands",
    description: "Frequently used git commands",
    isFavorite: true,
    itemCount: 15,
    typeIds: ["type_command", "type_note"],
  },
  {
    id: "col_ai",
    name: "AI Prompts",
    description: "Curated AI prompts for coding",
    isFavorite: false,
    itemCount: 18,
    typeIds: ["type_prompt", "type_snippet", "type_note"],
  },
];

export const items: MockItem[] = [
  {
    id: "item_1",
    title: "useAuth Hook",
    description: "Custom authentication hook for React applications",
    contentType: "TEXT",
    content:
      "export function useAuth() {\n  const [user, setUser] = useState<User | null>(null);\n  // ...\n  return { user, signIn, signOut };\n}",
    url: null,
    language: "typescript",
    isFavorite: true,
    isPinned: true,
    tags: ["react", "auth", "hooks"],
    itemTypeId: "type_snippet",
    collectionIds: ["col_react"],
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-01-15T10:00:00Z",
  },
  {
    id: "item_2",
    title: "API Error Handling Pattern",
    description: "Fetch wrapper with exponential backoff retry logic",
    contentType: "TEXT",
    content:
      "async function fetchWithRetry(url: string, retries = 3) {\n  for (let i = 0; i < retries; i++) {\n    try {\n      return await fetch(url);\n    } catch {\n      await new Promise((r) => setTimeout(r, 2 ** i * 1000));\n    }\n  }\n  throw new Error(\"Request failed\");\n}",
    url: null,
    language: "typescript",
    isFavorite: false,
    isPinned: true,
    tags: ["api", "fetch", "error-handling"],
    itemTypeId: "type_snippet",
    collectionIds: ["col_react", "col_interview"],
    createdAt: "2026-01-12T09:30:00Z",
    updatedAt: "2026-01-12T09:30:00Z",
  },
  {
    id: "item_3",
    title: "Code Review Prompt",
    description: "Thorough code review focusing on bugs, security and readability",
    contentType: "TEXT",
    content:
      "Review the following code. List bugs, security issues and readability improvements, ordered by severity.",
    url: null,
    language: null,
    isFavorite: true,
    isPinned: false,
    tags: ["ai", "review"],
    itemTypeId: "type_prompt",
    collectionIds: ["col_ai"],
    createdAt: "2026-01-10T14:00:00Z",
    updatedAt: "2026-01-10T14:00:00Z",
  },
  {
    id: "item_4",
    title: "Undo Last Commit",
    description: "Reset the branch to the previous commit, discarding changes",
    contentType: "TEXT",
    content: "git reset --hard HEAD~1",
    url: null,
    language: "bash",
    isFavorite: false,
    isPinned: false,
    tags: ["git"],
    itemTypeId: "type_command",
    collectionIds: ["col_git"],
    createdAt: "2026-01-08T16:20:00Z",
    updatedAt: "2026-01-08T16:20:00Z",
  },
  {
    id: "item_5",
    title: "List Comprehension Examples",
    description: "Common Python list comprehension patterns",
    contentType: "TEXT",
    content: "squares = [x ** 2 for x in range(10)]\nevens = [x for x in nums if x % 2 == 0]",
    url: null,
    language: "python",
    isFavorite: false,
    isPinned: false,
    tags: ["python", "lists"],
    itemTypeId: "type_snippet",
    collectionIds: ["col_python"],
    createdAt: "2026-01-06T11:00:00Z",
    updatedAt: "2026-01-06T11:00:00Z",
  },
  {
    id: "item_6",
    title: "Big O Cheat Sheet",
    description: "Time complexity notes for common data structures",
    contentType: "TEXT",
    content: "- Array access: O(1)\n- Hash map lookup: O(1) average\n- Binary search: O(log n)\n- Sorting: O(n log n)",
    url: null,
    language: null,
    isFavorite: false,
    isPinned: false,
    tags: ["algorithms", "interview"],
    itemTypeId: "type_note",
    collectionIds: ["col_interview"],
    createdAt: "2026-01-05T08:45:00Z",
    updatedAt: "2026-01-05T08:45:00Z",
  },
  {
    id: "item_7",
    title: "React Docs",
    description: "Official React documentation",
    contentType: "URL",
    content: null,
    url: "https://react.dev",
    language: null,
    isFavorite: false,
    isPinned: false,
    tags: ["react", "docs"],
    itemTypeId: "type_link",
    collectionIds: ["col_react", "col_interview"],
    createdAt: "2026-01-04T13:15:00Z",
    updatedAt: "2026-01-04T13:15:00Z",
  },
  {
    id: "item_8",
    title: "Project CLAUDE.md",
    description: "AI context file template for new projects",
    contentType: "FILE",
    content: null,
    url: null,
    language: null,
    isFavorite: false,
    isPinned: false,
    tags: ["ai", "context"],
    itemTypeId: "type_file",
    collectionIds: ["col_context"],
    createdAt: "2026-01-03T10:00:00Z",
    updatedAt: "2026-01-03T10:00:00Z",
  },
];
