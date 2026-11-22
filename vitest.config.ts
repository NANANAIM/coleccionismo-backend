import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    // A Stryker sandbox holds a full copy of the repo, specs included.
    exclude: [...configDefaults.exclude, '.stryker-tmp/**'],
    coverage: {
      provider: 'v8',
      // Measure every source file, not only the ones a test imports:
      // an untested domain file must count as 0 %, not disappear.
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/db/migrations/**'],
      reporter: ['text', 'text-summary', 'html'],
      // docs/CALIDAD.md, section 4. infrastructure and presentation have no
      // threshold: they are covered by e2e tests.
      thresholds: {
        'src/**/domain/**': { lines: 90 },
        'src/**/application/**': { lines: 80 },
      },
    },
  },
});
