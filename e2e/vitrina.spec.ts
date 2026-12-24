import { expect, test } from '@playwright/test'

const READY = '[data-estado="lista"] canvas'

test('elegir trofeos, flechas, Escape y Atrás', async ({ page }) => {
  // Sin tarjeta gráfica, girar el trofeo sin parar no deja tiempo para nada más.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 480, height: 480 })
  await page.goto('/vitrina')
  await expect(page.locator(READY)).toBeVisible({ timeout: 45_000 })
  await page.locator('canvas').evaluate((canvas) => canvas.setAttribute('data-mismo', ''))

  await page.getByRole('link', { name: 'Copa del Rey 1977' }).click()
  await expect(page).toHaveURL('/vitrina/1977')
  await expect(page.locator('h1')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL('/vitrina/2005')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL('/vitrina')
  await page.goBack()
  await expect(page.locator('h1')).toHaveText('Copa del Rey 2005')
  // Cambiar de trofeo no vuelve a cargar la escena.
  await expect(page.locator('canvas[data-mismo]')).toHaveCount(1)
})

test('sin la letra, la vitrina y la pancarta se ven igual', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 480, height: 480 })
  await page.route('**/*.woff2', (route) => route.abort())
  await page.goto('/vitrina')
  await expect(page.locator(READY)).toBeVisible({ timeout: 45_000 })
  await page.goto('/')
  await expect(page.locator('main canvas')).toHaveCount(1)
})

test('sin WebGL se ofrece la lista', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('/vitrina/2005')
  await expect(page.getByText('La vista en 3D no se ha podido cargar.')).toBeVisible()
  await expect(page.locator('h1')).toHaveText('Copa del Rey 2005')
})

test('three.js solo se descarga en la vitrina', async ({ page }) => {
  const sizes: number[] = []
  page.on('response', async (response) => {
    if (response.url().endsWith('.js')) sizes.push((await response.body()).length)
  })
  for (const path of ['/', '/partidos', '/estadio']) {
    await page.goto(path, { waitUntil: 'networkidle' })
  }
  expect(sizes.length).toBeGreaterThan(0)
  expect(Math.max(...sizes)).toBeLessThan(400_000)
})

test('la portada: la pancarta tapa la vitrina hasta que se levanta', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const enter = page.getByRole('link', { name: 'Entrar en la vitrina' })
  const covered = page.locator('[inert]').filter({ has: enter })
  await expect(covered).toHaveCount(1)
  await page.mouse.wheel(0, 380)
  await expect(covered).toHaveCount(0)
  await enter.click()
  await expect(page).toHaveURL('/vitrina')
})
