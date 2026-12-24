import { defineConfig } from 'vitest/config'

// The evaluation needs Ollama running, so it is kept out of the ordinary tests.
export default defineConfig({ test: { include: ['eval/**/*.eval.ts'], testTimeout: 4 * 3_600_000, fileParallelism: false } })
