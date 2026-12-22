import { readFileSync } from 'node:fs'
import savedCorrections from '@/data/corrections.json'
import revisions from '@/data/openfootball/SOURCE.json'
import { SOURCE_FILES } from './files'
import { NAMES, type Names } from './names'
import { normalise, type Correction, type FinalMatch } from './normalise'
import { readDetailed } from './read-detailed'
import { readResults } from './read-results'
import { validate } from './validate'

export type Archive = {
  matches: FinalMatch[]
  names: Names
  corrections: Correction[]
  revision: string
}

export function loadArchive(corrections = savedCorrections as Correction[]): Archive {
  const read = SOURCE_FILES.map((file) => {
    const text = readFileSync(`data/openfootball/${file.path}`, 'utf8')
    return { file, matches: (file.detailed ? readDetailed : readResults)(text, file.path) }
  })
  const matches = normalise(read, NAMES, corrections)
  validate(read, matches)
  return {
    matches,
    names: NAMES,
    corrections,
    revision: `espana@${revisions.espana} champions-league@${revisions['champions-league']}`,
  }
}
