import { defineConfig, type UserConfig } from 'tsdown';

const config: UserConfig = defineConfig({
  entry: { index: 'src/index.ts' },
  platform: 'neutral',
  target: 'es2023',
  dts: true,
  exports: true,
  publint: { level: 'error' },
  attw: { profile: 'esm-only', level: 'error' },
});
export default config;
