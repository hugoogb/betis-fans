import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const PAGES = [
  '/',
  '/partidos',
  '/partidos/2025-26-liga-betis-athletic',
  '/partidos?rival=valencia&pagina=2',
  '/partidos/2012-13-liga-athletic-betis',
  '/partidos/1976-77-copa-qf-hercules-betis',
  '/temporadas',
  '/temporadas/2021-22',
  '/temporadas/1955-56',
  '/rivales',
  '/rivales/sevilla',
  '/copa-2022',
  '/plantilla',
  '/plantilla/marc-bartra',
  '/historia',
  '/estadio',
  '/enlaces',
  '/fuentes',
  '/vitrina',
  '/vitrina/2022',
  '/vitrina/lista',
]

for (const path of PAGES) {
  test(`accesible y sin terceros: ${path}`, async ({ page, baseURL }) => {
    const outside: string[] = []
    page.on('request', (request) => {
      const { origin, protocol } = new URL(request.url())
      if (protocol.startsWith('http') && origin !== baseURL) outside.push(request.url())
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path)
    await expect(page.locator('h1')).toHaveCount(1)
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(
      violations.map(({ id, nodes }) => [id, nodes.slice(0, 3).map((node) => node.html)]),
    ).toEqual([])
    expect(outside).toEqual([])
  })
}

for (const path of [...PAGES, '/partidos/2021-22-europa-league-r16-eintracht-betis']) {
  test(`cabe en 320 px: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('de la portada a un partido, con los filtros', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('navigation', { name: 'Principal' }).getByText('Partidos').click()
    await page.getByLabel('Rival').selectOption('Sevilla')
    await page.getByLabel('Campo').selectOption('Fuera')
    await page.getByRole('button', { name: 'Ver partidos' }).click()
    await expect(page).toHaveURL(/rival=sevilla&campo=fuera/)
    await page.locator('main ol a').first().click()
    await expect(page).toHaveURL('/partidos/2025-26-liga-sevilla-betis')
    await expect(page.locator('h1')).toContainText('0-2')
  })

  test('un título se lee sin la vista en 3D', async ({ page }) => {
    await page.goto('/vitrina/1977')
    await expect(page.locator('h1')).toHaveText('Copa del Rey 1977')
    await expect(page.locator('main')).toContainText('Esnaola')
  })
})

for (const path of ['/partidos/nada', '/temporadas/1950-51', '/rivales/nadie', '/vitrina/1990']) {
  test(`no existe: ${path}`, async ({ page }) => {
    expect((await page.goto(path))?.status()).toBe(404)
    await expect(page.locator('h1')).toHaveText('No encontramos esta página.')
  })
}
