import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    // Coverage instrumentation slows the engine down about fourfold; speed
    // checks allow for it, and so does the time limit of every test.
    // No Supabase env in tests, whatever the shell or a local .env holds: the
    // sign-in template's defaults would otherwise reach the real service
    // (tests/auth.test.ts checks the blank values; TR-photo2pgn-3).
    env: { PERF_FACTOR: process.argv.includes("--coverage") ? "4" : "1", VITE_SUPABASE_URL: "", VITE_SUPABASE_ANON_KEY: "" },
    testTimeout: process.argv.includes("--coverage") ? 20_000 : 5_000,
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "text"],
      include: ["src/lib/**/*.ts", "netlify/lib/**/*.ts"],
      // Browser-only (canvas, Web Worker) or platform wiring: covered by the
      // Playwright walkthrough and the netlify dev run instead.
      exclude: ["src/lib/image.ts", "src/lib/useAnalysis.ts", "src/lib/analysis.worker.ts", "netlify/lib/netlify-deps.ts"],
      thresholds: { statements: 85, branches: 85, functions: 85, lines: 85 },
    },
  },
});
