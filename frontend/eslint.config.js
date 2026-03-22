// @ts-check
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  // --- Expo base (TS, React, React-Hooks, Import, Expo-specific rules) ---
  ...expoConfig,

  // --- Project-wide ignores ---
  {
    ignores: [
      'node_modules/**',
      '.expo/**',
      'dist/**',
      'build/**',
      'coverage/**',
      'scripts/**',
      'babel.config.js',
      'metro.config.js',
      'expo-env.d.ts',
    ],
  },

  // --- Enhanced TypeScript rules (TS/TSX files only) ---
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // ---- TypeScript: catch real bugs ----
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      '@typescript-eslint/consistent-type-imports': ['warn', { prefer: 'type-imports', fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-non-null-assertion': 'warn',
      '@typescript-eslint/ban-ts-comment': ['warn', { minimumDescriptionLength: 10 }],
      '@typescript-eslint/no-floating-promises': 'off', // requires type-aware linting; enable if you add parserOptions.project
      '@typescript-eslint/no-misused-promises': 'off', // same

      // ---- Downgrade noisy expo-base rules ----
      '@typescript-eslint/no-require-imports': 'warn',
    },
  },

  // --- Enhanced React rules (JSX files) ---
  {
    files: ['**/*.tsx', '**/*.jsx'],
    rules: {
      // Component & JSX hygiene
      'react/self-closing-comp': 'warn',
      'react/jsx-no-useless-fragment': ['warn', { allowExpressions: true }],
      'react/jsx-pascal-case': ['error', { allowAllCaps: false }],
      'react/no-array-index-key': 'warn',
      // allowAsProps: true permits defining components in tabBarIcon and similar navigator props
      'react/no-unstable-nested-components': ['error', { allowAsProps: true }],
      // Warn only — many existing patterns use `count && <X>` which is safe in RN (no DOM)
      'react/jsx-no-leaked-render': ['warn', { validStrategies: ['ternary', 'coerce'] }],

      // Enforced by TS already but good to be explicit
      'react/prop-types': 'off',
      'react/react-in-jsx-scope': 'off', // not needed with modern React / Expo
    },
  },

  // --- React Hooks rules (all JS/TS files that may contain hooks) ---
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },

  // --- General code-quality rules ---
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      // Clarity
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',

      // Imports
      'import/no-duplicates': 'warn',
      'import/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
  },
]);
