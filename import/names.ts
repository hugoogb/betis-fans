import people from '@/data/people.json'
import teams from '@/data/teams.json'
import venues from '@/data/venues.json'

export type TeamEntry = { id: string; name: string; country: string; printed: string[] }
export type PersonEntry = { id: string; name: string; printed: string[] }
export type VenueEntry = { id: string; name: string; city: string; printed: string[] }
export type Names = { teams: TeamEntry[]; people: PersonEntry[]; venues: VenueEntry[] }

export const NAMES: Names = { teams, people, venues }

const findId = (entries: { id: string; printed: string[] }[], printed: string) =>
  entries.find((entry) => entry.id === printed || entry.printed.includes(printed))?.id

export const teamId = (names: Names, printed: string) =>
  findId(names.teams, printed.replace(/ \([A-Z]{3}\)$/, ''))

export const personId = (names: Names, printed: string) => findId(names.people, printed)

export const venueId = (names: Names, printed: string) => findId(names.venues, printed)
