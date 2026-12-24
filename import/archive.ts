import { readFileSync } from 'node:fs'
import savedCorrections from '@/data/corrections.json'
import { SOURCE_FILES, TABLE_FILES } from './files'
import { NAMES, type Names } from './names'
import { normalise, type Correction, type FinalMatch } from './normalise'
import { readDetailed } from './read-detailed'
import { readResults } from './read-results'
import { readTable } from './read-table'
import { validate } from './validate'

export type Archive = {
  matches: FinalMatch[]
  names: Names
  corrections: Correction[]
}

export function loadArchive(corrections = savedCorrections as Correction[]): Archive {
  const texts = SOURCE_FILES.map((file) => {
    const text = readFileSync(`data/openfootball/${file.path}`, 'utf8')
    return { file, matches: (file.detailed ? readDetailed : readResults)(text, file.path) }
  })
  const tables = TABLE_FILES.flatMap(({ source, path }) =>
    readTable(readFileSync(`data/${source}/${path}`, 'utf8'), source, path),
  )
  const read = [...texts, ...tables]
  const matches = normalise(read, NAMES, corrections)
  validate(read, matches)
  return { matches, names: NAMES, corrections }
}
