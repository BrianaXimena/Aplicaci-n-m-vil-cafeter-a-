import { defineConfig, devices } from '@playwright/test';

// Pruebas E2E de Coffee Manager. Requieren la API Laravel en http://localhost:8000
// Ejecutar: npx playwright test
const baseURL = 'http://localhost:8100';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  outputDir: 'test-results',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-MX',
  },
  projects: [
    {
      name: 'Escritorio (Edge)',
      use: { ...devices['Desktop Edge'], channel: 'msedge', viewport: { width: 1366, height: 900 } },
    },
  ],
  webServer: {
    command: 'npm start -- --port 8100',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
