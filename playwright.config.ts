import { defineConfig, devices } from '@playwright/test'

export const CAIDA = 'http://127.0.0.1:3101'

const server = (port: number, databaseUrl: string) => ({
  command: 'node .next/standalone/server.js',
  url: `http://127.0.0.1:${port}/enlaces`,
  // En local se pueden dejar los servidores en marcha y repartir las pruebas.
  reuseExistingServer: !process.env.CI,
  env: { PORT: String(port), HOSTNAME: '127.0.0.1', DATABASE_URL: databaseUrl },
})

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Sin tarjeta gráfica, como en CI, el patio en 3D lo dibuja el procesador y tarda.
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: !!process.env.CI,
  retries: 0,
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:3100' },
  webServer: [
    server(3100, process.env.DATABASE_URL ?? ''),
    // Un puerto cerrado: la base de datos está caída.
    server(3101, 'postgresql://nadie:nada@127.0.0.1:1/nada'),
  ],
})
