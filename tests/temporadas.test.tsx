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
import TemporadaPage from '@/app/temporadas/[label]/page'
import TemporadasPage from '@/app/temporadas/page'

beforeAll(async () => {
  state.db = (await createArchiveDb()) satisfies Database
})

const page = (label: string) => renderPage(TemporadaPage({ params: Promise.resolve({ label }) }))

test('la gráfica y su tabla', async () => {
  const html = await renderPage(TemporadasPage())
  expect(html).toContain('2021-22: 5.º en Primera, 65 puntos')
  expect(html).toContain('2014-15: 1.º en Segunda, 84 puntos')
  const links = [...html.matchAll(/href="\/temporadas\/([\d-]+)"/g)].map((found) => found[1])
  expect(links).toHaveLength(28)
  expect([links[0], links[14]]).toEqual(['2012-13', '2025-26'])
})

test('una temporada completa', async () => {
  const html = await page('2021-22')
  const text = textOf(html)
  expect(text).toContain('5.º')
  expect(text).toContain('65 puntos')
  expect(html.match(/<tr[^>]*aria-current="true"/g)).toHaveLength(1)
  expect(html.match(/<tr/g)).toHaveLength(21)
  expect(matchLinks(html)).toHaveLength(56)
  for (const name of ['LaLiga', 'Copa del Rey', 'Europa League']) {
    expect(html).toMatch(new RegExp(`<h2[^>]*>${name}`))
  }
  expect(html).toContain('href="/copa-2022"')
})

test('una temporada con huecos', async () => {
  const html = await page('2025-26')
  expect(textOf(html)).toContain(
    'En el archivo no hay partidos de Copa ni de Europa de esta temporada.',
  )
  expect(html).not.toContain('href="/copa-2022"')
})

test('una temporada que no está', async () => {
  await expect(page('1990-91')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
})
