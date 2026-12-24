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

import PartidosPage from '@/app/partidos/page'

beforeAll(async () => {
  state.db = (await openArchive()) satisfies Database
})

const SIN_FECHA = 'No sabemos la fecha de algunos partidos.'

const page = (searchParams: Record<string, string>) =>
  renderPage(PartidosPage({ searchParams: Promise.resolve(searchParams) }))

test('sin filtros', async () => {
  const html = await page({})
  expect(textOf(html)).toContain(
    '3.532 partidos: 1.433 ganados, 881 empatados, 1.218 perdidos. 5.021 goles a favor y 4.737 en contra.',
  )
  expect(textOf(html)).toContain(
    'Liga de 1928-29 a 2025-26, Copa de 1925-26 a 2024-25, Europa de 1964-65 a 2024-25, Copa de la Liga de 1982-83 a 1985-86 y Supercopa de 2005-06.',
  )
  expect(matchLinks(html)).toHaveLength(50)
  expect(html).toMatch(/href="\/partidos\?pagina=71"[^>]*>Última/)
  expect(html).not.toContain(SIN_FECHA)
})

test('una temporada sin fechas ni jornadas', async () => {
  const text = textOf(await page({ temporada: '1928-29', competicion: 'segunda' }))
  expect(text).toContain(SIN_FECHA)
  expect(text.match(/Sin fecha Segunda División/g)).toHaveLength(18)
  expect(text).not.toMatch(/null|undefined|jornada/i)
})

test('los filtros quedan elegidos en el formulario', async () => {
  const html = await page({ rival: 'sevilla', campo: 'fuera', temporada: '2025-26' })
  expect(html).toMatch(/<option value="sevilla" selected=""/)
  expect(html).toMatch(/<option value="fuera" selected=""/)
  expect(matchLinks(html)).toEqual(['2025-26-liga-sevilla-betis'])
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
