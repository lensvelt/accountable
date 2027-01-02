import { Agent } from 'node:http'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { browserSettings } from './src/lib/browserSettings.ts'

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? '8000'
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)

// Connections to the server are kept open and used again. Opening a new one for each request, as
// Vite does otherwise, sometimes loses the end of a large reply on Windows. They close after two
// quiet seconds, before the server would close them at five.
const agent = new Agent({ keepAlive: true, timeout: 2000 })

const folder = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  define: mode === 'test' ? {} : browserSettings(process.env),
  logLevel: 'warn',
  // One each, so the tests can run their own copy while the app is open.
  cacheDir: `../node_modules/.vite/${webPort}`,
  server: {
    // Open to this computer only, as the server is.
    host: '127.0.0.1',
    port: webPort,
    strictPort: true,
    // Vite would otherwise hand any file in the project, the database included, to any page on
    // this computer. Only the screens' own code can be fetched, and only by the screens.
    cors: false,
    fs: { allow: [folder('.'), folder('../node_modules')] },
    // The server checks which address a request came from, so that has to be passed on as it is.
    proxy: { '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false, agent } },
  },
  test: {
    environment: 'jsdom',
    env: { SUPABASE_URL: 'http://sign-in.test', SUPABASE_PUBLISHABLE_KEY: 'test' },
    setupFiles: './src/test-setup.ts',
    // Only to stop a test that hangs. Every core is busy, so a sound one can take a few seconds.
    testTimeout: 15_000,
    coverage: {
      // Every file of the screens counts, including those no test loads.
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test-setup.ts', 'src/test-utils.tsx'],
      reporter: ['text'],
      thresholds: { lines: 80 },
    },
  },
}))
