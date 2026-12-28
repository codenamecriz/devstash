import { defineConfig } from "vitest/config";

export default defineConfig({
  // Resolves the "@/*" alias from tsconfig.json
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    // Server actions and utilities only; components are not unit tested
    include: ["src/{actions,lib}/**/*.test.ts"],
    mockReset: true,
    unstubEnvs: true,
  },
});
