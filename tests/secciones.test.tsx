import { beforeAll, expect, test, vi } from 'vitest'
import type { Database } from '@/db/types'
import { openArchive } from './archive-db'
import { renderPage, textOf } from './pages'

const state = vi.hoisted(() => ({ db: undefined as unknown }))
vi.mock('@/lib/db', () => ({
  get db() {
    return state.db
  },
}))

import EnlacesPage from '@/app/enlaces/page'
import EstadioPage from '@/app/estadio/page'
import FuentesPage from '@/app/fuentes/page'
import HistoriaPage from '@/app/historia/page'
import JugadorPage from '@/app/plantilla/[id]/page'
import PlantillaPage from '@/app/plantilla/page'
import TrofeoPage from '@/app/vitrina/(sala)/[ano]/page'
import ListaPage from '@/app/vitrina/lista/page'
import historia from '@/data/historia.json'
import trophies from '@/data/trophies.json'
import { matchDetail } from '@/lib/queries/matches'
import { player, squad } from '@/lib/queries/people'
import { season } from '@/lib/queries/seasons'
import { homeAt } from '@/lib/queries/venues'

let db: Database
beforeAll(async () => {
  db = await openArchive()
  state.db = db
})

test('la plantilla suma lo mismo que las alineaciones', async () => {
  const rows = await squad(db)
  expect(rows.reduce((sum, row) => sum + row.starts, 0)).toBe(38 * 11)
  // 59 goles a favor en Liga, menos los que marcaron los rivales en su puerta.
  const total = rows.reduce((sum, row) => sum + row.goals, 0)
  expect(total).toBeGreaterThan(50)
  expect(total).toBeLessThanOrEqual(59)
  expect(rows.every((row) => row.played >= row.starts && row.played <= 38)).toBe(true)
  expect(rows.map((row) => row.played)).toEqual(
    rows.map((row) => row.played).toSorted((a, b) => b - a),
  )
})

test('página de plantilla y de jugador', async () => {
  const rows = await squad(db)
  const html = await renderPage(PlantillaPage())
  expect(html.match(/href="\/plantilla\//g)).toHaveLength(rows.length)
  const jugador = await player(db, 'marc-bartra')
  expect(jugador?.matches).toHaveLength(jugador!.played)
  const page = await renderPage(JugadorPage({ params: Promise.resolve({ id: 'marc-bartra' }) }))
  expect(textOf(page)).toContain('Marc Bartra')
  await expect(
    renderPage(JugadorPage({ params: Promise.resolve({ id: 'nadie' }) })),
  ).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
})

test('La Cartuja', async () => {
  const cartuja = await homeAt(db, 'la-cartuja')
  expect(cartuja.summary.played).toBe(19)
  expect(cartuja.crowds).toHaveLength(19)
  const text = textOf(await renderPage(EstadioPage()))
  expect(text).toContain('67.447')
  expect(text).toContain('temporada 2029-30')
  expect(text).toContain('10 de diciembre de 2026')
})

test('la historia va en orden y sus enlaces a partidos existen', async () => {
  const years = historia.entries.map((entry) => Number(entry.year))
  expect(years).toEqual(years.toSorted((a, b) => a - b))
  for (const { link } of historia.entries) {
    const [, section, id] = link?.[0].match(/^\/(partidos|temporadas)\/(.+)$/) ?? []
    if (section === 'partidos') expect(await matchDetail(db, id)).not.toBeNull()
    if (section === 'temporadas') expect(await season(db, id)).not.toBeNull()
  }
  expect(textOf(await renderPage(Promise.resolve(HistoriaPage())))).toContain('1907')
})

test('los cuatro títulos, con sus fuentes', async () => {
  const html = await renderPage(Promise.resolve(ListaPage()))
  for (const { title, result, sources } of trophies) {
    expect(textOf(html)).toContain(title)
    expect(textOf(html)).toContain(result)
    expect(sources.length).toBeGreaterThan(1)
  }
  const page = (ano: string) => renderPage(TrofeoPage({ params: Promise.resolve({ ano }) }))
  expect(await page('2022')).toContain('href="/copa-2022"')
  const final = await page('1977')
  expect(final).toContain('href="/partidos/1976-77-copa-final-betis-athletic"')
  expect(final).toContain('href="/temporadas/1976-77"')
  for (const { match, season: label } of trophies) {
    expect((await matchDetail(db, match))?.season).toBe(label)
  }
  await expect(page('1990')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
})

test('fuentes y enlaces', async () => {
  const text = textOf(await renderPage(FuentesPage()))
  for (const part of [
    'CC0-1.0',
    'David Schoch',
    'ODC-By-1.0',
    'CC-BY-SA-4.0',
    'Los 74 artículos de Wikipedia',
    'José Vicente Tejedor Carnicero',
    'Liga de 1928-29 a 2025-26',
  ]) {
    expect(text).toContain(part)
  }
  expect(await renderPage(Promise.resolve(EnlacesPage()))).toContain('realbetisbalompie.es')
})
