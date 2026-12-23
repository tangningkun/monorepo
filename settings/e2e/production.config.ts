import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1';
const port = 5380;
const apps = ['host', 'workbench', 'analytics', 'tasks', 'library'];
const entries = Object.fromEntries(
    apps.slice(1).map((app, index) => [`VITE_${app.toUpperCase()}_ENTRY`, `${origin}:${port + index + 1}`]),
);

export default defineConfig({
    testDir: '../../tests/e2e',
    testMatch: '**/*.perf.ts',
    outputDir: '../../.local/playwright-production',
    reporter: 'list',
    workers: 1,
    forbidOnly: !!process.env.CI,
    timeout: 120_000,
    expect: { timeout: 15_000 },
    use: {
        baseURL: `${origin}:${port}`,
        actionTimeout: 15_000,
        channel: process.env.PRISM_E2E_BROWSER,
        viewport: { width: 1440, height: 960 },
        reducedMotion: 'reduce',
        colorScheme: 'light',
    },
    webServer: apps.map((app, index) => ({
        command: `pnpm --filter prism-${app} exec tsx ../../settings/vite/tests/production.ts`,
        cwd: '../..',
        url: `${origin}:${port + index}/${index ? 'prism.manifest.json' : ''}`,
        timeout: 180_000,
        reuseExistingServer: false,
        env: {
            ...entries,
            VITE_PORT: String(port + index),
            VITE_PUBLIC_BASE: `${origin}:${port + index}/`,
            VITE_SESSION_MODE: 'http',
            VITE_API_BASE_URL: `${origin}:${port}`,
            VITE_SESSION_CURRENT: '/test/current',
            VITE_SESSION_SIGN_IN: '/test/login',
            VITE_SESSION_SIGN_OUT: '/test/logout',
        },
    })),
});
