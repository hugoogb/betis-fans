import openfootball from '@/data/openfootball/SOURCE.json'
import rsssf from '@/data/rsssf/SOURCE.json'
import schochastics from '@/data/schochastics/SOURCE.json'
import wikipedia from '@/data/wikipedia/SOURCE.json'
import type { SourceId } from './types'

export type Source = {
  id: SourceId
  name: string
  licence: string
  url: string
  credit: string
  revision: string
}

export const SOURCES: Source[] = [
  {
    id: 'openfootball',
    name: 'openfootball',
    licence: openfootball.licence,
    url: 'https://github.com/openfootball',
    credit: 'Datos de openfootball, de dominio público',
    revision: `espana@${openfootball.espana} champions-league@${openfootball['champions-league']}`,
  },
  {
    id: 'schochastics',
    name: 'schochastics/football-data',
    licence: schochastics.licence,
    url: schochastics.url,
    credit: 'Resultados de David Schoch, football-data',
    revision: schochastics.revision,
  },
  {
    id: 'wikipedia',
    name: 'Wikipedia en español',
    licence: wikipedia.licence,
    url: 'https://es.wikipedia.org',
    credit: 'Resultados y clasificaciones de los autores de Wikipedia',
    revision: wikipedia.takenOn,
  },
  {
    id: 'rsssf',
    name: 'RSSSF',
    licence: rsssf.licence,
    url: rsssf.url,
    credit: rsssf.credit,
    revision: rsssf.takenOn,
  },
]
