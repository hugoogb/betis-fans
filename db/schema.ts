import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  char,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  pgView,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'

const id = () => bigint({ mode: 'number' }).generatedAlwaysAsIdentity().primaryKey()

export const source = pgTable('source', {
  id: text().primaryKey(),
  name: text().notNull(),
  licence: text().notNull(),
  url: text().notNull(),
  credit: text().notNull(),
})

export const importRun = pgTable(
  'import_run',
  {
    id: id(),
    sourceId: text('source_id')
      .notNull()
      .references(() => source.id),
    revision: text().notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    status: text({ enum: ['running', 'ok', 'failed'] })
      .notNull()
      .default('running'),
    counts: jsonb().$type<Record<string, number>>().notNull().default({}),
    error: text(),
  },
  (t) => [check('import_run_status', sql`${t.status} IN ('running','ok','failed')`)],
)

export const competition = pgTable(
  'competition',
  {
    id: text().primaryKey(),
    name: text().notNull(),
    kind: text({ enum: ['league', 'cup'] }).notNull(),
  },
  (t) => [check('competition_kind', sql`${t.kind} IN ('league','cup')`)],
)

export const season = pgTable('season', {
  id: smallint().primaryKey(),
  label: text().notNull().unique(),
})

export const team = pgTable('team', {
  id: text().primaryKey(),
  name: text().notNull(),
  country: char({ length: 3 }).notNull(),
  colour1: text('colour_1'),
  colour2: text('colour_2'),
})

export const teamAlias = pgTable(
  'team_alias',
  {
    sourceId: text('source_id')
      .notNull()
      .references(() => source.id),
    alias: text().notNull(),
    teamId: text('team_id')
      .notNull()
      .references(() => team.id),
  },
  (t) => [primaryKey({ columns: [t.sourceId, t.alias] })],
)

export const venue = pgTable('venue', {
  id: text().primaryKey(),
  name: text().notNull(),
  city: text().notNull(),
})

export const person = pgTable('person', {
  id: text().primaryKey(),
  name: text().notNull(),
  wikidataId: text('wikidata_id').unique(),
})

export const personAlias = pgTable(
  'person_alias',
  {
    sourceId: text('source_id')
      .notNull()
      .references(() => source.id),
    alias: text().notNull(),
    personId: text('person_id')
      .notNull()
      .references(() => person.id),
  },
  (t) => [primaryKey({ columns: [t.sourceId, t.alias] })],
)

export const match = pgTable(
  'match',
  {
    id: id(),
    slug: text().notNull().unique(),
    competitionId: text('competition_id')
      .notNull()
      .references(() => competition.id),
    seasonId: smallint('season_id')
      .notNull()
      .references(() => season.id),
    phase: text().notNull(),
    matchday: smallint(),
    playedOn: date('played_on'),
    localTime: time('local_time'),
    kickoff: timestamp({ withTimezone: true }),
    homeId: text('home_id')
      .notNull()
      .references(() => team.id),
    awayId: text('away_id')
      .notNull()
      .references(() => team.id),
    venueId: text('venue_id').references(() => venue.id),
    neutral: boolean().notNull().default(false),
    status: text({ enum: ['scheduled', 'played', 'awarded', 'postponed'] }).notNull(),
    homeGoals: smallint('home_goals'),
    awayGoals: smallint('away_goals'),
    homeGoals90: smallint('home_goals_90'),
    awayGoals90: smallint('away_goals_90'),
    homeGoalsHt: smallint('home_goals_ht'),
    awayGoalsHt: smallint('away_goals_ht'),
    homePens: smallint('home_pens'),
    awayPens: smallint('away_pens'),
    extraTime: boolean('extra_time').notNull().default(false),
    attendance: integer(),
    calendarSequence: integer('calendar_sequence').notNull().default(0),
    sourceId: text('source_id')
      .notNull()
      .references(() => source.id),
    sourceRef: text('source_ref').notNull(),
    importRunId: bigint('import_run_id', { mode: 'number' })
      .notNull()
      .references(() => importRun.id),
  },
  (t) => [
    unique('match_identity').on(t.competitionId, t.seasonId, t.phase, t.homeId, t.awayId),
    check('match_teams_differ', sql`${t.homeId} <> ${t.awayId}`),
    check('match_status', sql`${t.status} IN ('scheduled','played','awarded','postponed')`),
    check('match_attendance_positive', sql`${t.attendance} > 0`),
    check(
      'match_score_when_finished',
      sql`(${t.status} IN ('played','awarded')) = (${t.homeGoals} IS NOT NULL AND ${t.awayGoals} IS NOT NULL)`,
    ),
    check('match_pens_paired', sql`(${t.homePens} IS NULL) = (${t.awayPens} IS NULL)`),
    index('match_home').on(t.homeId, t.playedOn.desc().nullsFirst()),
    index('match_away').on(t.awayId, t.playedOn.desc().nullsFirst()),
  ],
)

const matchId = () =>
  bigint('match_id', { mode: 'number' })
    .notNull()
    .references(() => match.id, { onDelete: 'cascade' })

export const matchCorrection = pgTable(
  'match_correction',
  {
    matchId: matchId(),
    field: text().notNull(),
    sourceUrl: text('source_url').notNull(),
    recordedOn: date('recorded_on').notNull(),
    note: text(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.field] })],
)

export const lineupEntry = pgTable(
  'lineup_entry',
  {
    matchId: matchId(),
    teamId: text('team_id')
      .notNull()
      .references(() => team.id),
    seq: smallint().notNull(),
    printedName: text('printed_name').notNull(),
    personId: text('person_id').references(() => person.id),
    starter: boolean().notNull(),
    line: smallint(),
    captain: boolean().notNull().default(false),
    onMinute: smallint('on_minute'),
    offMinute: smallint('off_minute'),
  },
  (t) => [
    primaryKey({ columns: [t.matchId, t.teamId, t.seq] }),
    index('lineup_person').on(t.personId),
  ],
)

export const matchEvent = pgTable(
  'match_event',
  {
    matchId: matchId(),
    seq: smallint().notNull(),
    teamId: text('team_id')
      .notNull()
      .references(() => team.id),
    kind: text({
      enum: ['goal', 'penalty', 'own_goal', 'yellow', 'second_yellow', 'red'],
    }).notNull(),
    minute: smallint().notNull(),
    added: smallint(),
    printedName: text('printed_name').notNull(),
    personId: text('person_id').references(() => person.id),
  },
  (t) => [
    primaryKey({ columns: [t.matchId, t.seq] }),
    check(
      'match_event_kind',
      sql`${t.kind} IN ('goal','penalty','own_goal','yellow','second_yellow','red')`,
    ),
  ],
)

export const matchOfficial = pgTable(
  'match_official',
  {
    matchId: matchId(),
    seq: smallint().notNull(),
    name: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.seq] })],
)

export const standing = pgTable(
  'standing',
  {
    competitionId: text('competition_id')
      .notNull()
      .references(() => competition.id),
    seasonId: smallint('season_id')
      .notNull()
      .references(() => season.id),
    teamId: text('team_id')
      .notNull()
      .references(() => team.id),
    position: smallint().notNull(),
    played: smallint().notNull(),
    won: smallint().notNull(),
    drawn: smallint().notNull(),
    lost: smallint().notNull(),
    goalsFor: smallint('goals_for').notNull(),
    goalsAgainst: smallint('goals_against').notNull(),
    points: smallint().notNull(),
    complete: boolean().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.competitionId, t.seasonId, t.teamId] }),
    unique('standing_position').on(t.competitionId, t.seasonId, t.position),
  ],
)

export const trophy = pgTable('trophy', {
  id: text().primaryKey(),
  competitionId: text('competition_id')
    .notNull()
    .references(() => competition.id),
  seasonId: smallint('season_id')
    .notNull()
    .references(() => season.id),
  year: smallint().notNull().unique(),
  title: text().notNull(),
  decidingMatchId: bigint('deciding_match_id', { mode: 'number' }).references(() => match.id),
  summary: text().notNull(),
  facts: jsonb().$type<[string, string][]>().notNull(),
  sourceUrl: text('source_url').notNull(),
})

export const betisMatch = pgView('betis_match', {
  id: bigint({ mode: 'number' }).notNull(),
  slug: text().notNull(),
  competitionId: text('competition_id').notNull(),
  seasonId: smallint('season_id').notNull(),
  phase: text().notNull(),
  matchday: smallint(),
  playedOn: date('played_on'),
  localTime: time('local_time'),
  kickoff: timestamp({ withTimezone: true }),
  homeId: text('home_id').notNull(),
  awayId: text('away_id').notNull(),
  venueId: text('venue_id'),
  neutral: boolean().notNull(),
  status: text({ enum: ['scheduled', 'played', 'awarded', 'postponed'] }).notNull(),
  homeGoals: smallint('home_goals'),
  awayGoals: smallint('away_goals'),
  homePens: smallint('home_pens'),
  awayPens: smallint('away_pens'),
  extraTime: boolean('extra_time').notNull(),
  attendance: integer(),
  atHome: boolean('at_home').notNull(),
  rivalId: text('rival_id').notNull(),
  goalsFor: smallint('goals_for'),
  goalsAgainst: smallint('goals_against'),
  result: text({ enum: ['win', 'draw', 'loss'] }),
  wonShootout: boolean('won_shootout'),
}).as(sql`
  SELECT
    m.id, m.slug, m.competition_id, m.season_id, m.phase, m.matchday, m.played_on, m.local_time,
    m.kickoff, m.home_id, m.away_id, m.venue_id, m.neutral, m.status, m.home_goals, m.away_goals,
    m.home_pens, m.away_pens, m.extra_time, m.attendance,
    m.home_id = 'betis' AS at_home,
    CASE WHEN m.home_id = 'betis' THEN m.away_id ELSE m.home_id END AS rival_id,
    CASE WHEN m.home_id = 'betis' THEN m.home_goals ELSE m.away_goals END AS goals_for,
    CASE WHEN m.home_id = 'betis' THEN m.away_goals ELSE m.home_goals END AS goals_against,
    CASE
      WHEN m.home_goals IS NULL THEN NULL
      WHEN m.home_goals = m.away_goals THEN 'draw'
      WHEN (m.home_goals > m.away_goals) = (m.home_id = 'betis') THEN 'win'
      ELSE 'loss'
    END AS result,
    CASE WHEN m.home_pens IS NULL THEN NULL
      ELSE (m.home_pens > m.away_pens) = (m.home_id = 'betis') END AS won_shootout
  FROM ${match} m
  WHERE 'betis' IN (m.home_id, m.away_id)
`)
