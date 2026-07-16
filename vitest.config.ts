import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@schedule/shared": path.resolve(__dirname, "packages/shared/src"),
      "@schedule/domain": path.resolve(__dirname, "packages/domain/src"),
      "@schedule/database": path.resolve(__dirname, "packages/database/src"),
      "@schedule/api-client": path.resolve(__dirname, "packages/api-client/src")
    }
  },
  ssr: {
    external: ["node:sqlite"]
  },
  test: {
    environment: "jsdom",
    environmentMatchGlobs: [["tests/integration/**", "node"]],
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"]
  }
});
