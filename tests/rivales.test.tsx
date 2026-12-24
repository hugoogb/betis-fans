import { beforeAll, expect, test, vi } from 'vitest'
import type { Database } from '@/db/types'
import { createArchiveDb } from './archive-db'
import { matchLinks, renderPage, textOf } from './pages'

const state = vi.hoisted(() => ({ db: undefined as unknown }))
vi.mock('@/lib/db', () => ({
  get db() {
    return state.db
  },
}))

import PartidosPage from '@/app/partidos/page'
import CopaPage from '@/app/copa-2022/page'
import RivalPage from '@/app/rivales/[id]/page'
import RivalesPage from '@/app/rivales/page'

beforeAll(async () => {
  state.db = (await createArchiveDb()) satisfies Database
})

const page = (id: string) => renderPage(RivalPage({ params: Promise.resolve({ id }) }))
const NEUTRAL = 'Los partidos en campo neutral solo cuentan en el total'
const PENALTIS = 'Una tanda de penaltis cuenta como empate'

test('lista de rivales', async () => {
  const html = await renderPage(RivalesPage())
  const links = [...html.matchAll(/href="\/rivales\/([^"]+)"/g)].map((found) => found[1])
  expect(links).toHaveLength(76)
  expect(links[0]).toBe('sevilla')
})

test('Sevilla', async () => {
  const html = await page('sevilla')
  for (const row of ['Total', 'En casa', 'Fuera', 'LaLiga', 'Copa del Rey']) {
    expect(html).toMatch(new RegExp(`<th[^>]*scope="row"[^>]*>${row}</th>`))
  }
  expect(html).toContain('Mayor victoria')
  expect(html).toContain('Mayor derrota')
  expect(matchLinks(html)).toHaveLength(29)
  expect(html).toContain('href="/partidos?rival=sevilla"')
  expect(html).not.toContain(NEUTRAL)
  expect(html).not.toContain(PENALTIS)
})

test('Valencia lleva las dos notas', async () => {
  const html = await page('valencia')
  expect(html).toContain(NEUTRAL)
  expect(html).toContain(PENALTIS)
})

test('sin derrotas y sin rival', async () => {
  expect(await page('zaragoza')).not.toContain('Mayor derrota')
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
