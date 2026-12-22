import { expect, test } from 'vitest'
import { parseScore } from '@/import/score'

test.each([
  ['2-1 (1-0)', { goals: [2, 1], halfTime: [1, 0], ninety: null, pens: null, extraTime: false }],
  ['0-0', { goals: [0, 0], halfTime: null, ninety: null, pens: null, extraTime: false }],
  [
    '2-4 a.e.t. (2-2, 1-1)',
    { goals: [2, 4], halfTime: [1, 1], ninety: [2, 2], pens: null, extraTime: true },
  ],
  [
    '5-4 pen. 1-1 a.e.t. (1-1, 1-1)',
    { goals: [1, 1], halfTime: [1, 1], ninety: [1, 1], pens: [5, 4], extraTime: true },
  ],
])('lee %s', (text, expected) => {
  expect(parseScore(text)).toEqual(expected)
})

test.each(['', '2-1 (1-0', '2-1 golden goal', '2-1 (1-0, 0-0)'])('rechaza "%s"', (text) => {
  expect(() => parseScore(text)).toThrow('Marcador')
})
