# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Beyblade X Score — Lampung (`artifacts/beyblade-score`)

Real-time tournament scoring web app. Stack: React + Vite + Firebase Realtime Database.

### Tournament Format: Two Stage
1. **Group Stage — Swiss** (configurable rounds, default 6)
   - Players split randomly into Group A and Group B on tournament start
   - Swiss pairings generated per round, avoiding rematches; byes for odd groups
   - After final round: top N per group advance to Finals (configurable 1, 2, or 3)
2. **Final Stage — Bracket** (4 formats based on `finalistsPerGroup`)
   - **1 per group** (2 players): Direct Grand Final (GF1, GF2 if reset)
   - **2 per group** (4 players): Double Elimination — WB_SF1, WB_SF2 → WB_F + LB_R1 → LB_F → GF1 → GF2
   - **3 per group** (6 players): Preliminary round (PRE1, PRE2) + 4-player double elimination
   - **4 per group** (8 players): Quarter-finals (WB_QF1-4) + full double elimination

### Firebase Structure
- `players/` — Player records with `groupId?: "A" | "B"`, `beyblades[3]`
- `arenas/arena1`, `arenas/arena2` — CurrentMatch (live scoring per arena)
- `matchHistory/` — MatchRecord with `stage`, `bracketSlot`, `swissRound`, `groupId`
- `tournament/` — status, stage, currentRound, roundsGenerated, totalRounds, finalistsPerGroup, swissRounds, bracket, champion/second/third
- `hallOfFame/` — Archived tournament results

### Key Files
- `src/lib/types.ts` — All types
- `src/lib/firebase.ts` — Firebase config (scoreboard-beyblade-x-lampung project)
- `src/lib/firebaseHelpers.ts` — Firebase reads/writes + Swiss algorithm + bracket advancement
- `src/components/TournamentControl.tsx` — Start modal: name, rounds, finalistsPerGroup selector
- `src/components/BracketDiagram.tsx` — Visual bracket tree with SVG lines
- `src/components/MatchSchedule.tsx` — Swiss round tabs + final stage bracket
- `src/components/HallOfFame.tsx` — Archived tournaments
- `src/pages/Home.tsx` — Root orchestrator
