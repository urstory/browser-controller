import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.e2e.test.ts"],
    testTimeout: 60000, // E2E tests may take longer
    hookTimeout: 30000,
    pool: "forks", // Use forks for better isolation
    poolOptions: {
      forks: {
        singleFork: true, // Run tests sequentially for browser tests
      },
    },
  },
});
