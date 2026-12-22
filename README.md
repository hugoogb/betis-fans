# betis-fans

Unofficial fan project about Real Betis Balompié. Not affiliated with or endorsed by the club or LaLiga.

Status: early development. The look is explored in `prototype/`, which is throwaway code.

## Develop

Needs Node 24 and pnpm.

```bash
pnpm install
pnpm dev
```

Before a commit: `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test`. Tests need neither Docker nor
the network.
