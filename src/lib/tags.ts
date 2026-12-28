// "react, , hooks " -> ["react", "hooks"]
export function parseTags(input: string): string[] {
  const tags = input.split(",").map((tag) => tag.trim());
  return [...new Set(tags.filter(Boolean))];
}
