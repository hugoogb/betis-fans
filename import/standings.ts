import type { FinalMatch } from './normalise'

type Totals = {
  teamId: string
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  points: number
}

export type StandingRow = Totals & { position: number; complete: boolean }

const difference = (row: Totals) => row.goalsFor - row.goalsAgainst

function totals(matches: FinalMatch[]): Map<string, Totals> {
  const table = new Map<string, Totals>()
  const rowOf = (teamId: string) => {
    const empty = { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }
    const row = table.get(teamId) ?? { teamId, ...empty }
    table.set(teamId, row)
    return row
  }
  const add = (row: Totals, scored: number, conceded: number) => {
    row.played += 1
    row.goalsFor += scored
    row.goalsAgainst += conceded
    if (scored > conceded) row.won += 1
    else if (scored === conceded) row.drawn += 1
    else row.lost += 1
    row.points = row.won * 3 + row.drawn
  }
  for (const { homeId, awayId, score } of matches) {
    const home = rowOf(homeId)
    const away = rowOf(awayId)
    if (!score) continue
    add(home, score.goals[0], score.goals[1])
    add(away, score.goals[1], score.goals[0])
  }
  return table
}

export function standings(matches: FinalMatch[]): StandingRow[] {
  const table = totals(matches)
  const finished = matches.filter((m) => m.score).length
  const complete = finished === table.size * (table.size - 1)

  const byOverall = (a: Totals, b: Totals) =>
    difference(b) - difference(a) || b.goalsFor - a.goalsFor || (a.teamId < b.teamId ? -1 : 1)

  const order = (tied: Totals[]) => {
    if (!complete || tied.length === 1) return tied.sort(byOverall)
    const ids = new Set(tied.map((row) => row.teamId))
    const between = totals(matches.filter((m) => ids.has(m.homeId) && ids.has(m.awayId)))
    return tied.sort((a, b) => {
      const [left, right] = [between.get(a.teamId)!, between.get(b.teamId)!]
      return right.points - left.points || difference(right) - difference(left) || byOverall(a, b)
    })
  }

  const byPoints = Map.groupBy(table.values(), (row) => row.points)
  return [...byPoints.keys()]
    .sort((a, b) => b - a)
    .flatMap((points) => order(byPoints.get(points)!))
    .map((row, index) => ({ ...row, position: index + 1, complete }))
}
