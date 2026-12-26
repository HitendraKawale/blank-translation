import { defineConfig, type UserConfig } from 'tsdown';

const config: UserConfig = defineConfig({
  entry: {
    index: 'src/index.ts',
    'ai-sdk': 'src/ai-sdk.ts',
    react: 'src/react/client.ts',
    'react-server': 'src/react/react-server.ts',
    'react-provider': 'src/react/provider.ts',
    server: 'src/react/server.ts',
    request: 'src/react/request-missing.ts',
    vite: 'src/vite.ts',
    next: 'src/next.ts',
    'next-loader': 'src/next-loader.ts',
    cli: 'src/cli/main.ts',
  },
  platform: 'neutral',
  target: 'es2023',
  dts: true,
  // Bundlers must see these as separate modules: one is a client boundary, the app replaces the other.
  deps: { neverBundle: [/^blank-translation\//, /^node:/] },
  publint: { level: 'error' },
  attw: { profile: 'esm-only', level: 'error' },
});
export default config;
