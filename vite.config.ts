import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { relayPlugin } from './worker/dev-plugin.ts';

export default defineConfig({
  // relayPlugin serves /api/relay locally; in production the Cloudflare Worker does.
  plugins: [react(), tailwindcss(), relayPlugin()],
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true },
  // The Builds tests of version 2.0 are skipped if an upload left them behind; see tsconfig.json.
  test: { include: ['tests/**/*.test.ts'], exclude: [...configDefaults.exclude, 'tests/build*.test.ts'], environment: 'node' },
});
