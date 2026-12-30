const globals = require('globals');

module.exports = [
  {
    ignores: [
      'node_modules/**',
      'archive/**',
      'output/**',
      'web/games/vendor/**',
      'tests/legacy/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  {
    files: ['web/**/*.js', 'scripts/**/*.js', 'tests/contracts/**/*.js', 'tests/web/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-undef': 'error',
      'no-constant-condition': 'warn',
    },
  },
  {
    files: ['scripts/**/*.js', 'tests/contracts/**/*.js', 'tests/web/**/*.js'],
    languageOptions: { sourceType: 'commonjs' },
  },
];
