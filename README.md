# betis-fans

Unofficial fan project about Real Betis Balompié. Not affiliated with or endorsed by the club or LaLiga.

Status: first full version, not deployed yet. `prototype/` is throwaway code kept as a reference for the look.

## Develop

Needs Node 24 and pnpm.

```bash
pnpm install
pnpm dev
```

### Database

Needs Docker. The local Postgres 17 listens on port 5447.

```bash
cp .env.example .env
docker compose -f docker/docker-compose.yml up -d
pnpm db:migrate
pnpm db:import
```

`pnpm db:import` loads the match archive from `data/`. It can be run again at any time: it updates what changed
and never deletes matches. The results come from [openfootball](https://github.com/openfootball),
[schochastics/football-data](https://github.com/schochastics/football-data), Spanish Wikipedia and
[RSSSF](https://www.rsssf.org). `data/README.md` has the licences, what each one covers and the known gaps.

### Checks

Before a commit: `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test`. Tests need neither Docker nor
the network.

Browser tests need a migrated and imported database in `DATABASE_URL`, and a build:

```bash
pnpm exec playwright install chromium
pnpm build && DATABASE_URL=postgresql://betisfans:betisfans_dev@127.0.0.1:5447/betisfans pnpm test:e2e
```

### Content written by hand

`data/trophies.json`, `data/historia.json` and `data/estadio.json` hold texts with their source links. The stadium
return date in `data/estadio.json` goes stale: update `text` and `asOf` together. `data/penaltis.json` says who won the
shoot-outs with no known score; a test compares it with the notes in `data/rsssf/copa.csv`.
