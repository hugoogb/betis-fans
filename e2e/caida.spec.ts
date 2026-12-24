import { expect, test } from '@playwright/test'
import { CAIDA } from '../playwright.config'

test('con la base caída se ve un error, no un archivo vacío', async ({ page }) => {
  expect((await page.goto(`${CAIDA}/partidos`))?.status()).toBe(500)
  await expect(page.locator('h1')).toHaveText('No hemos podido cargar los datos')
  await expect(page.locator('body')).not.toContainText('0 partidos')
})

test('salud avisa de la caída', async ({ request }) => {
  expect((await request.get(`${CAIDA}/api/salud`)).status()).toBe(503)
})

test('la vitrina no depende de la base', async ({ page }) => {
  expect((await page.goto(`${CAIDA}/vitrina/1935`))?.status()).toBe(200)
})
