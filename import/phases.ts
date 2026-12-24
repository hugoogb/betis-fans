// En el orden en que se juegan: la web ordena con él los partidos sin fecha.
export const PHASES = [
  'league',
  'second-phase',
  'promotion',
  'qualifying',
  'group',
  'playoff',
  'r1',
  'r1-replay',
  'r2',
  'r2-replay',
  'r3',
  'r4',
  'r5',
  'r32',
  'r32-replay',
  'r16',
  'r16-replay',
  'qf',
  'qf-replay',
  'sf',
  'sf-replay',
  'final',
] as const

export type Phase = (typeof PHASES)[number]
