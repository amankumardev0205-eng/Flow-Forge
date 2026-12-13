
# FlowForge

**A collaborative project management SaaS platform.**

FlowForge helps teams organize work, manage projects, track tasks, and collaborate efficiently through a centralized workspace.

## Features

- User authentication and profile management
- Multi-workspace support
- Workspace invitations and role-based access control
- Project and task management
- Kanban board with drag-and-drop
- Task comments and activity history
- In-app notifications
- Dashboard and project analytics

## Tech Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS

### Backend
- Node.js
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL

### Tools
- pnpm workspaces
- Git and GitHub
- Docker
- Vitest
- Playwright

## Project Structure

```text
FlowForge/
├── apps/
│   ├── web/          # Frontend application
│   └── api/          # Backend API
├── packages/         # Shared packages
├── docs/             # Project documentation
├── prd.md
├── tech.md
├── todo.md
├── docker-compose.yml
└── package.json
```

## Getting Started

### Prerequisites

- Node.js
- pnpm
- Docker Desktop

### Installation

```bash
pnpm install
```

### Start PostgreSQL

```bash
docker compose up -d
```

### Development

```bash
pnpm dev
```

> Check the individual workspace scripts in `apps/web` and `apps/api` for available commands.

## Project Status

Currently under active development.

See [todo.md](./todo.md) for the development roadmap.

## License

This project is currently intended for learning and portfolio purposes.
