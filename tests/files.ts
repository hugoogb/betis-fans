import { readFileSync } from 'node:fs'

export const openfootball = (path: string) => readFileSync(`data/openfootball/${path}`, 'utf8')
