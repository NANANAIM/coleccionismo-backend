import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import globals from 'globals';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Capas de la arquitectura limpia (ver ../docs/adr/ADR-001-arquitectura-general.md).
// domain: TypeScript puro, sin paquetes externos ni capas superiores.
// application: solo domain (y código propio relativo), nunca infrastructure ni presentation.
const notRelative = {
  regex: String.raw`^(?!\.)`,
  message:
    'Esta capa no puede importar paquetes externos (NestJS, Drizzle, etc.).',
};
const outerLayers = {
  group: [
    '**/infrastructure/**',
    '**/presentation/**',
    '**/infrastructure',
    '**/presentation',
  ],
  message: 'Esta capa no puede depender de infrastructure ni de presentation.',
};

export default defineConfig(
  {
    ignores: [
      'dist/',
      'coverage/',
      'node_modules/',
      'eslint.config.mjs',
      // Hooks y configuración de Claude Code: no son código del backend.
      '.claude/',
      // Stryker sandboxes and reports (npm run test:mutation).
      '.stryker-tmp/',
      'reports/',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true },
      ],
      // NestJS usa clases vacías decoradas como módulos.
      '@typescript-eslint/no-extraneous-class': [
        'error',
        { allowWithDecorator: true },
      ],
    },
  },
  // Scripts de Node en JavaScript (hooks de git): fuera del proyecto de
  // TypeScript, así que se revisan sin información de tipos.
  {
    files: ['scripts/**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
    rules: {
      // En JavaScript no hay anotaciones de tipo que pedir.
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
  {
    files: ['src/modules/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            notRelative,
            {
              group: [
                '**/application/**',
                '**/application',
                ...outerLayers.group,
              ],
              message: 'domain no puede depender de otras capas.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/modules/*/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [notRelative, outerLayers] },
      ],
    },
  },
  {
    files: ['**/*.spec.ts', '**/*.e2e-spec.ts'],
    languageOptions: { globals: { ...globals.vitest } },
    rules: {
      // Los tests de domain y application sí importan vitest y @nestjs/testing.
      'no-restricted-imports': 'off',
      '@typescript-eslint/unbound-method': 'off',
    },
  },
  eslintConfigPrettier,
);
