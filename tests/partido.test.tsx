import { readFileSync } from 'node:fs'
import { beforeAll, expect, test, vi } from 'vitest'
import penaltis from '@/data/penaltis.json'
import type { Database } from '@/db/types'
import { loadArchive } from '@/import/archive'
import { seasonLabel } from '@/import/files'
import { openArchive } from './archive-db'
import { matchLinks, renderPage, textOf } from './pages'

const state = vi.hoisted(() => ({ db: undefined as unknown }))
vi.mock('@/lib/db', () => ({
  get db() {
    return state.db
  },
}))

import PartidoPage, { generateMetadata } from '@/app/partidos/[slug]/page'

beforeAll(async () => {
  state.db = (await openArchive()) satisfies Database
})

const props = (slug: string) => ({ params: Promise.resolve({ slug }) })
const page = (slug: string) => renderPage(PartidoPage(props(slug)))

test('un partido con todos los datos', async () => {
  const text = textOf(await page('2025-26-liga-betis-athletic'))
  for (const part of [
    'Jornada 3',
    '31 de agosto de 2025',
    '19:00',
    'La Cartuja',
    '65.222',
    'Goles',
    'Alineaciones',
    'Tarjetas',
    'Árbitros',
    'Cédric Bakambu',
    'Aitor Paredes',
    'Marc Bartra',
    'en propia puerta',
  ]) {
    expect(text).toContain(part)
  }
})

test('un partido con solo el resultado', async () => {
  const html = await page('2012-13-liga-athletic-betis')
  const text = textOf(html)
  expect(text).toContain('3-5')
  expect(text.match(/sin dato/g)).toHaveLength(2)
  for (const heading of ['Goles', 'Alineaciones', 'Tarjetas', 'Árbitros']) {
    expect(html).not.toMatch(new RegExp(`<h2[^>]*>${heading}`))
  }
  expect(text).toContain('No tenemos goleadores, tarjetas ni alineaciones de este partido.')
  expect(text).not.toMatch(/null|undefined/)
})

test('un partido sin fecha ni jornada', async () => {
  const slug = '1928-29-segunda-betis-alaves'
  const text = textOf(await page(slug))
  expect(text).toContain('Fecha sin dato')
  expect(text).not.toMatch(/null|undefined|jornada|Partido anterior|Partido siguiente/i)
  expect((await generateMetadata(props(slug))).title).toMatch(/^Betis \d+-\d+ Alavés$/)
})

test('si puede haber partidos sin fecha en medio, se dice', async () => {
  expect(textOf(await page('1990-91-liga-betis-tenerife'))).toContain(
    'Partido siguiente con fecha:',
  )
})

test('tandas de las que solo se sabe quién ganó', async () => {
  const { matches } = loadArchive()
  const noted = readFileSync('data/rsssf/copa.csv', 'utf8')
    .split('\n')
    .flatMap((line) => {
      const [competition, season, phase, , home, away, , , , note] = line.split(',')
      const winner = note?.match(/^Pasa el (\S+) por penaltis/)?.[1]
      if (!winner) return []
      const match = `${seasonLabel(Number(season))}-${competition}-${phase}-${home}-${away}`
      return [{ match, winner: winner === 'Betis' ? 'betis' : home === 'betis' ? away : home }]
    })
  expect(penaltis).toEqual(noted)
  const pending = new Set(penaltis.map(({ match }) => match))
  expect(matches.filter((m) => pending.has(m.slug))).toHaveLength(7)

  const text = textOf(await page('1976-77-copa-qf-hercules-betis'))
  expect(text).toContain('El Betis ganó en los penaltis; no sabemos el resultado de la tanda')
  expect(text).toContain('Derrota y penaltis')
})

test('la final de 2022', async () => {
  const text = textOf(await page('2021-22-copa-final-betis-valencia'))
  expect(text).toContain('El Betis ganó 5-4 en los penaltis')
  expect(text).toContain('1-1 a los 90 minutos')
  expect(text).toContain('Campo neutral')
})

test('una tanda perdida', async () => {
  const text = textOf(await page('2020-21-copa-qf-betis-athletic'))
  expect(text).toContain('El Athletic ganó 4-1 en los penaltis')
})

test('enlaces a temporada, rival y partidos vecinos', async () => {
  const html = await page('2025-26-liga-betis-athletic')
  expect(html).toContain('href="/temporadas/2025-26"')
  expect(html).toContain('href="/rivales/athletic"')
  expect(matchLinks(html)).toEqual(['2025-26-liga-celta-betis', '2025-26-liga-levante-betis'])
})

test('metadatos y 404', async () => {
  expect(await generateMetadata(props('2025-26-liga-betis-athletic'))).toMatchObject({
    title: 'Betis 1-2 Athletic, 31 ago 2025',
  })
  await expect(page('nada')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
})
