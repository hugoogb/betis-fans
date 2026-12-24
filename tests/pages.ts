import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

export const renderPage = async (element: Promise<ReactElement>) =>
  renderToStaticMarkup(await element)

// Sin etiquetas, para comprobar lo que se lee.
export const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/ ([:,.])/g, '$1')

export const matchLinks = (html: string) =>
  [...html.matchAll(/href="\/partidos\/([^"?]+)"/g)].map((found) => found[1])
