import { defineConfig } from '@playwright/test';

// Build the package and the examples first: `pnpm test:e2e` in the root does both.
// BUNDLER=webpack tests only the Next.js example, built and served with webpack: `pnpm test:e2e:webpack`.
const webpack = process.env.BUNDLER === 'webpack';
const apps = [
  { name: 'next', port: 4101, cwd: '../examples/next', command: 'pnpm next start -p 4101' },
  {
    name: 'next-dev',
    port: 4102,
    cwd: '../examples/next',
    command: `pnpm next dev${webpack ? ' --webpack' : ''} -p 4102`,
  },
  {
    name: 'vite',
    port: 4103,
    cwd: '../examples/vite',
    command: 'pnpm vite preview --port 4103 --strictPort',
  },
  {
    name: 'vite-dev',
    port: 4104,
    cwd: '../examples/vite',
    command: 'pnpm vite --port 4104 --strictPort',
  },
].filter((app) => !webpack || app.name.startsWith('next'));

export default defineConfig({
  forbidOnly: !!process.env.CI,
  timeout: 30_000,
  use: { locale: 'en-US' },
  projects: apps.map(({ name, port }) => ({
    name,
    testMatch: `${name.split('-')[0]}.test.ts`,
    use: { baseURL: `http://localhost:${port}` },
  })),
  webServer: apps.map(({ port, cwd, command }) => ({
    command,
    cwd,
    url: `http://localhost:${port}`,
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
  })),
});
