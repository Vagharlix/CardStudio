// Tests de bout en bout : l'appli servie telle quelle par scripts/serve.mjs,
// dans Chromium, avec un remplaçant des commandes natives (tests/e2e/native.mjs).
import { defineConfig } from '@playwright/test'

const port = 4173

export default defineConfig({
  testDir: 'tests/e2e',
  // le chargement des packs de cadres et le rendu de la carte sont lents sur les runners
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'off',
    // CHROMIUM_PATH : un Chromium déjà installé, au lieu de celui de « npx playwright install »
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: {
    command: `node scripts/serve.mjs ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: !process.env.CI,
  },
})
