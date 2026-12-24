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

beforeAll(async () => {
  state.db = (await createArchiveDb()) satisfies Database
})

const page = (searchParams: Record<string, string>) =>
  renderPage(PartidosPage({ searchParams: Promise.resolve(searchParams) }))

test('sin filtros', async () => {
  const html = await page({})
  expect(textOf(html)).toContain(
    '601 partidos: 245 ganados, 152 empatados, 204 perdidos. 846 goles a favor y 810 en contra.',
  )
  expect(textOf(html)).toContain(
    'Liga de 2012-13 a 2025-26, Copa de 2020-21 a 2024-25 y Europa de 2021-22 a 2024-25',
  )
  expect(matchLinks(html)).toHaveLength(50)
})

test('los filtros quedan elegidos en el formulario', async () => {
  const html = await page({ rival: 'sevilla', campo: 'fuera' })
  expect(html).toMatch(/<option value="sevilla" selected=""/)
  expect(html).toMatch(/<option value="fuera" selected=""/)
  expect(matchLinks(html)).toHaveLength(13)
})

test('cambiar de página conserva los filtros', async () => {
  const html = await page({ temporada: '2021-22', pagina: '2' })
  expect(html).toContain('href="/partidos?temporada=2021-22"')
  expect(matchLinks(html)).toHaveLength(6)
})

test('la final y el resultado en palabras', async () => {
  const text = textOf(await page({ campo: 'neutral', temporada: '2021-22' }))
  for (const part of ['Copa del Rey', 'final', '1-1', '5-4 en penaltis', 'Empate']) {
    expect(text).toContain(part)
  }
  expect(text).toContain(
    '1 partido: 0 ganados, 1 empatado, 0 perdidos. 1 gol a favor y 1 en contra.',
  )
})

test('sin resultados', async () => {
  const html = await page({ rival: 'hjk', resultado: 'perdido' })
  expect(html).toContain('No hay partidos con estos filtros.')
  expect(html).toMatch(/href="\/partidos"[^>]*>Quitar filtros/)
})
