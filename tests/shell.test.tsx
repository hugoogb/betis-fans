import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { Cabecera } from '@/components/Cabecera'
import { Pie } from '@/components/Pie'
import { SITE_NAME } from '@/lib/site'

test('la cabecera lleva a las secciones y avisa de que no es oficial', () => {
  const html = renderToStaticMarkup(<Cabecera />)
  expect(html).toContain('aria-label="Principal"')
  for (const path of [
    '/',
    '/partidos',
    '/temporadas',
    '/rivales',
    '/plantilla',
    '/vitrina',
    '/historia',
  ]) {
    expect(html).toContain(`href="${path}"`)
  }
  expect(html).toContain(SITE_NAME)
  expect(html).toContain('Web no oficial')
})

test('el pie lleva el aviso legal y las fuentes', () => {
  const html = renderToStaticMarkup(<Pie />)
  expect(html).toContain('sin relación con el Real Betis Balompié ni con LaLiga')
  for (const path of ['/fuentes', '/estadio', '/enlaces']) expect(html).toContain(`href="${path}"`)
})
