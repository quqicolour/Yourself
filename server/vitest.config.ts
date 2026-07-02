import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

const SHARED = resolve(__dirname, '../shared');

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@yourself\/shared\/(.*)$/, replacement: `${SHARED}/$1.ts` },
      { find: /^@yourself\/shared$/, replacement: `${SHARED}/types.ts` },
    ],
  },
  test: {
    include: ['test/**/*.test.ts'],
    globals: false,
  },
});
