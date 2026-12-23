import { defineConfig } from '@playwright/test';

const demoOnly = process.env.PRISM_E2E_DEMO_ONLY === '1';
const apps = ['host', 'workbench', 'analytics', 'tasks', 'library'];
if (!demoOnly) {
    apps.push('arch');
}
const origin = 'http://127.0.0.1';
const port = 5370;

export default defineConfig({
    testDir: '../../tests/e2e',
    testIgnore: demoOnly ? '**/users.spec.ts' : [],
    forbidOnly: !!process.env.CI,
    outputDir: '../../.local/playwright',
    reporter: 'list',
    workers: 1,
    timeout: 90_000,
    expect: { timeout: 15_000 },
    use: {
        baseURL: `${origin}:${port}`,
        channel: process.env.PRISM_E2E_BROWSER,
        viewport: { width: 1440, height: 960 },
        reducedMotion: 'reduce',
        colorScheme: 'light',
    },
    webServer: apps.map((app, index) => ({
        command: `pnpm --filter prism-${app === 'arch' ? 'host' : app} exec vite --host 127.0.0.1 --strictPort${app === 'arch' ? ' --mode e2e-arch' : ''}`,
        cwd: '../..',
        url: `${origin}:${port + index}/${app === 'host' || app === 'arch' ? '' : 'prism.manifest.json'}`,
        reuseExistingServer: false,
        env: {
            VITE_PORT: String(port + index),
            VITE_SESSION_MODE: app === 'arch' ? 'arch' : 'mock',
            PRISM_ARCH_AUTH_TARGET: 'http://127.0.0.1:1',
            VITE_STANDALONE_USER: 'demo',
            VITE_WORKBENCH_ENTRY: `${origin}:${port + 1}`,
            VITE_ANALYTICS_ENTRY: `${origin}:${port + 2}`,
            VITE_TASKS_ENTRY: `${origin}:${port + 3}`,
            VITE_LIBRARY_ENTRY: `${origin}:${port + 4}`,
        },
    })),
});
