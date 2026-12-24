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

import HomePage from '@/app/page'
import { aniversarios } from '@/lib/queries/today'

let db: Database
beforeAll(async () => {
  db = await createArchiveDb()
  state.db = db
})

test('un día con partido', async () => {
  const { exact, rows } = await aniversarios(db, '2026-04-23')
  expect(exact).toBe(true)
  expect(rows.map((row) => row.slug)).toContain('2021-22-copa-final-betis-valencia')
  expect(rows.every((row) => row.date?.endsWith('04-23'))).toBe(true)
})

test('un día sin partidos da el más cercano, también al cambiar de año', async () => {
  const { exact, rows } = await aniversarios(db, '2026-08-05')
  expect(exact).toBe(false)
  expect(new Set(rows.map((row) => row.date?.slice(5))).size).toBe(1)
  const winter = await aniversarios(db, '2026-12-31')
  expect(['12', '01']).toContain(winter.rows[0].date?.slice(5, 7))
})

test('la portada', async () => {
  const html = await renderPage(HomePage())
  const text = textOf(html)
  expect(html.match(/<h1/g)).toHaveLength(1)
  expect(text).toContain('Último partido del archivo')
  expect(text).toContain('Levante')
  expect(text).toContain('Así acabó la Liga 2025-26')
  expect(html).toContain('href="/vitrina"')
  expect(matchLinks(html).length).toBeGreaterThan(5)
})
