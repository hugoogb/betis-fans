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

import TemporadaPage from '@/app/temporadas/[label]/page'
import TemporadasPage from '@/app/temporadas/page'

beforeAll(async () => {
  state.db = (await openArchive()) satisfies Database
})

const page = (label: string) => renderPage(TemporadaPage({ params: Promise.resolve({ label }) }))

test('la gráfica y su tabla', async () => {
  const html = await renderPage(TemporadasPage())
  expect(textOf(html)).toContain('5.º en Primera, 65 puntos, temporada 2021-22')
  expect(textOf(html)).toContain('1.º en Segunda, 84 puntos, temporada 2014-15')
  const links = [...html.matchAll(/href="\/temporadas\/([\d-]+)"/g)].map((found) => found[1])
  // 88 ligas en la gráfica y además cinco temporadas solo de Copa en la tabla.
  expect(links).toHaveLength(88 + 93)
  expect([links[0], links[87]]).toEqual(['2025-26', '1928-29'])
  expect(textOf(html)).toContain('Sin Liga en el archivo 1947 a 1954')
  expect(textOf(html)).toContain('1947-48 Solo hay partidos de Copa')
})

test('una temporada completa', async () => {
  const html = await page('2021-22')
  const text = textOf(html)
  expect(text).toContain('5.º')
  expect(text).toContain('65 puntos')
  expect(html.match(/<tr[^>]*aria-current="true"/g)).toHaveLength(1)
  expect(html.match(/<tr/g)).toHaveLength(21)
  expect(matchLinks(html)).toHaveLength(56)
  for (const name of ['Primera División', 'Copa del Rey', 'Europa League']) {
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

test('una temporada antigua dice lo que no se sabe', async () => {
  const text = textOf(await page('1955-56'))
  for (const part of [
    '2.º en su grupo de Segunda, 36 puntos',
    'El orden es el publicado en Wikipedia.',
    'Una victoria valía dos puntos.',
    'La fase de ascenso no cuenta en esta tabla.',
    'No sabemos la fecha de estos partidos.',
    'En el archivo no hay partidos de Copa de esta temporada.',
  ]) {
    expect(text).toContain(part)
  }
  expect(text).not.toMatch(/null|undefined|jornada/i)
})

test('una temporada solo de Copa no tiene clasificación', async () => {
  const html = await page('1947-48')
  expect(html).not.toContain('<table')
  expect(textOf(html)).toContain('En el archivo no hay partidos de Liga de esta temporada.')
  expect(matchLinks(html)).toHaveLength(1)
})

test('las temporadas con título llevan a su trofeo', async () => {
  const html = await page('1934-35')
  expect(textOf(html)).toContain('El Betis ganó la Liga.')
  expect(html).toContain('href="/vitrina/1935"')
})

test('una temporada que no está', async () => {
  await expect(page('1950-51')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
})
