import { beforeAll, expect, test, vi } from 'vitest'
import type { Database } from '@/db/types'
import { openArchive } from './archive-db'
import { matchLinks, renderPage, textOf } from './pages'

const state = vi.hoisted(() => ({ db: undefined as unknown }))
vi.mock('@/lib/db', () => ({
  get db() {
    return state.db
  },
}))

import CopaPage from '@/app/copa-2022/page'
import RivalPage from '@/app/rivales/[id]/page'
import RivalesPage from '@/app/rivales/page'

beforeAll(async () => {
  state.db = (await openArchive()) satisfies Database
})

const page = (id: string) => renderPage(RivalPage({ params: Promise.resolve({ id }) }))
const NEUTRAL = 'Los partidos en campo neutral solo cuentan en el total'
const PENALTIS = 'Los penaltis no cambian el resultado'

test('lista de rivales', async () => {
  const html = await renderPage(RivalesPage())
  const links = [...html.matchAll(/href="\/rivales\/([^"]+)"/g)].map((found) => found[1])
  expect(links).toHaveLength(193)
  expect(links[0]).toBe('sevilla')
})

test('Sevilla', async () => {
  const html = await page('sevilla')
  for (const row of [
    'Total',
    'En casa',
    'Fuera',
    'Primera División',
    'Copa del Rey',
    'Segunda División',
  ]) {
    expect(html).toMatch(new RegExp(`<th[^>]*scope="row"[^>]*>${row}</th>`))
  }
  expect(html).toContain('Mayor victoria')
  expect(html).toContain('Mayor derrota')
  expect(matchLinks(html)).toHaveLength(147)
  expect(html).toContain('href="/partidos?rival=sevilla"')
  expect(html).toContain('No sabemos la fecha de algunos partidos.')
  expect(html).not.toContain(NEUTRAL)
})

test('Valencia lleva las dos notas', async () => {
  const html = await page('valencia')
  expect(html).toContain(NEUTRAL)
  expect(html).toContain(PENALTIS)
})

test('sin derrotas y sin rival', async () => {
  expect(await page('hjk')).not.toContain('Mayor derrota')
  await expect(page('betis')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
})

test('el camino de 2022', async () => {
  const html = await renderPage(CopaPage())
  const links = matchLinks(html)
  expect(links).toHaveLength(8)
  expect(links[0]).toBe('2021-22-copa-r1-alicante-betis')
  expect(links[7]).toBe('2021-22-copa-final-betis-valencia')
  expect(textOf(html)).toContain('Betis 3-2 Rayo Vallecano en el total')
})
