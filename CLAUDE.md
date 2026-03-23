# Paperclip

Open-source Node.js orchestration platform for running autonomous AI agent companies.

## Project Structure

Monorepo (pnpm workspaces) — version 0.3.1:

- `server/` — Express.js 5 API (59 services, 23 routes)
- `ui/` — React 19 + Vite 6 + Tailwind 4 (34 pages)
- `cli/` — Commander.js CLI, published as `paperclipai` on npm
- `packages/db/` — Drizzle ORM, PostgreSQL (56 schema tables, 41 migrations)
- `packages/shared/` — Types, validators, constants
- `packages/adapters/` — Agent adapters: Claude, Codex, Cursor, Gemini, OpenCode, Pi, OpenClaw
- `packages/adapter-utils/` — Shared adapter utilities
- `packages/plugins/` — Plugin SDK + example plugins
- `skills/` — Claude Code skills

## Key Commands

```bash
pnpm install          # Install dependencies
pnpm dev              # Start dev server (server + ui)
pnpm build            # Build all packages
pnpm test             # Run tests (vitest)
pnpm db:migrate       # Run database migrations
```

## Tech Stack

- **Backend:** Node.js 20+, Express 5, Drizzle ORM, PostgreSQL, Better-auth, Pino, WebSockets, Zod
- **Frontend:** React 19, Vite 6, TypeScript 5.7, Tailwind 4, Radix UI, TanStack Query 5
- **Testing:** Vitest + Playwright (E2E)
- **CI/CD:** GitHub Actions, CalVer versioning

## Work In Progress

- Superpowers plugin and UI integration (AgentDetail.tsx skills tab)
- Plugin examples: paperclip-plugin-superpowers, paperclip-plugin-taste, plugin-x-watchdog
- Release automation with CalVer

## Conventions

- Services live in `server/src/services/`, routes in `server/src/routes/`
- DB schemas in `packages/db/src/schema/`, migrations in `packages/db/migrations/`
- UI pages in `ui/src/pages/`, components in `ui/src/components/`
- Adapters follow `{name}-local/` naming in `packages/adapters/`
