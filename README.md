# FlowForge

Collaborative project management SaaS built with React, TypeScript, Vite, Express, Prisma, and PostgreSQL.

## Repository Structure

```text
flowforge/
├── apps/
│   ├── web/        # React + TypeScript + Vite frontend
│   └── api/        # Express + TypeScript REST API & Prisma ORM (apps/api/prisma/)
├── packages/       # Reserved for shared packages (if needed)
├── docs/           # Architecture and design documentation
├── docker-compose.yml
├── package.json
└── pnpm-workspace.yaml
```

## Prerequisites

- **Node.js**: >= 22 LTS (tested with v24.13.0)
- **pnpm**: Workspace package manager (`corepack enable` or `npm install -g pnpm`)
- **Docker Desktop**: For local PostgreSQL 16 (`docker-compose.yml`)

## Local Setup

1. **Install dependencies**

   ```bash
   pnpm install
   ```

2. **Create environment files**

   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env
   ```

3. **Start local PostgreSQL 16**

   ```bash
   pnpm db:up
   ```

4. **Generate Prisma client, run migrations, and seed development data**

   ```bash
   pnpm db:generate
   pnpm db:migrate
   pnpm db:seed
   ```

5. **Start frontend and backend development servers**

   ```bash
   pnpm dev
   ```

   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:4000/api/v1/health`

## Root Scripts

| Command             | Description                                                                 |
| ------------------- | --------------------------------------------------------------------------- |
| `pnpm dev`          | Run `web` and `api` dev servers in parallel                                 |
| `pnpm build`        | Build all workspace packages                                                |
| `pnpm lint`         | Run ESLint across the repository                                            |
| `pnpm format`       | Format files with Prettier                                                  |
| `pnpm format:check` | Check formatting with Prettier                                              |
| `pnpm typecheck`    | Run strict TypeScript checks across all packages                            |
| `pnpm test`         | Run package test suites                                                     |
| `pnpm db:up`        | Start local PostgreSQL 16 via Docker Compose                                |
| `pnpm db:down`      | Stop local Docker Compose services                                          |
| `pnpm db:generate`  | Generate Prisma Client in `apps/api`                                        |
| `pnpm db:migrate`   | Create/apply Prisma migrations in `apps/api`                                |
| `pnpm db:seed`      | Run `apps/api/prisma/seed.ts`                                               |
| `pnpm db:reset`     | Reset local database and re-run migrations/seed (destructive to local data) |
