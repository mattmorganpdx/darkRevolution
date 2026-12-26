import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  server: { watch: { ignored: ['**/.worktrees/**', '**/.claude/**'] } },
  // Some tests play whole fights; the machines that run CI are several times slower than a desk.
  test: { environment: 'node', include: ['src/**/*.test.ts'], testTimeout: 30_000 },
});
