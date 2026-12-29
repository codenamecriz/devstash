// Common names and file extensions that differ from Monaco's language ids
const LANGUAGE_ALIASES: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  node: "javascript",
  "node.js": "javascript",
  ts: "typescript",
  tsx: "typescript",
  react: "typescript",
  bash: "shell",
  sh: "shell",
  zsh: "shell",
  "shell script": "shell",
  terminal: "shell",
  ps1: "powershell",
  pwsh: "powershell",
  cmd: "bat",
  batch: "bat",
  docker: "dockerfile",
  py: "python",
  rb: "ruby",
  rs: "rust",
  golang: "go",
  kt: "kotlin",
  "c++": "cpp",
  "c#": "csharp",
  cs: "csharp",
  "f#": "fsharp",
  yml: "yaml",
  md: "markdown",
  postgres: "pgsql",
  postgresql: "pgsql",
  gql: "graphql",
  tf: "hcl",
  terraform: "hcl",
  toml: "ini",
  env: "ini",
  svg: "xml",
  vue: "html",
};

// "TSX" -> "typescript"; languages Monaco doesn't know show as plain text
export function getEditorLanguage(language: string | null | undefined): string {
  const name = language?.trim().toLowerCase();
  if (!name) return "plaintext";
  return Object.hasOwn(LANGUAGE_ALIASES, name) ? LANGUAGE_ALIASES[name] : name;
}
