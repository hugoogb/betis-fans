import { expect, test, vi } from 'vitest'

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@/lib/db', () => ({ db: { execute } }))

import { GET } from '@/app/api/salud/route'

test('salud responde 200 si la base contesta', async () => {
  execute.mockResolvedValue({})
  const response = await GET()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
})

test('salud responde 503 si la base falla', async () => {
  execute.mockRejectedValue(new Error('caída'))
  const response = await GET()
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ ok: false })
})
