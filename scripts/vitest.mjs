// Starts Vitest from a path with an uppercase drive letter. VS Code on Windows can open shells in
// "c:" instead of "C:", which makes Vitest load twice and fail with "failed to find the runner".
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

if (process.platform === "win32") {
  process.chdir(process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase()));
}

await import(pathToFileURL(resolve("node_modules/vitest/vitest.mjs")).href);
