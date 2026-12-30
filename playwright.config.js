const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  outputDir: './output/tests/web',
  testMatch: ['**/tests/web/**/*.spec.js', '**/tests/games/**/*.spec.js'],
  timeout: 30000,
  expect: { timeout: 5000 },
  use: { baseURL: 'http://localhost:8081', trace: 'retain-on-failure' },
  webServer: {
    command: 'node scripts/playwright-static-server.js',
    url: 'http://localhost:8081',
    reuseExistingServer: !process.env.CI,
    env: { PORT: '8081' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Galaxy S9+'], viewport: { width: 412, height: 914 }, isMobile: true } },
    {
      name: 'mobile-landscape',
      use: { ...devices['Galaxy S9+'], viewport: { width: 914, height: 412 }, isMobile: true },
    },
  ],
});
