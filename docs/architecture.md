# FlowForge — Architecture & Phase 0 Decisions

This document records the confirmed product, technical, API, and infrastructure decisions established during Phase 0 based on `prd.md`, `tech.md`, and `todo.md`.

---

## 1. Repository & Monorepo Structure

- **Package manager**: `pnpm` workspaces (`pnpm-workspace.yaml` covering `apps/*` and `packages/*`).
- **Frontend (`apps/web`)**: React + TypeScript SPA built with Vite.
- **Backend (`apps/api`)**: Node.js + Express + TypeScript REST API (`/api/v1`).
- **Shared packages (`packages/*`)**: Reserved for shared environment-independent contracts (e.g., `packages/contracts`) if cross-app schemas/types become necessary in later phases.
- **Prisma location**: `apps/api/prisma/` (containing `schema.prisma`, `migrations/`, and `seed.ts`), aligned with `pnpm --filter @flowforge/api db:*` scripts.

---

## 2. MVP Scope & Domain Policy Decisions

- **Product name**: FlowForge.
- **Calendar**: Excluded from MVP navigation and MVP release (deferred to Post-MVP).
- **Task activity history**: **P0 (MVP required)** — important events (task creation, updates, assignment/unassignment, status change, due-date change, comment activity) are recorded transactionally in `Activity`.
- **Soft deletion & archiving**:
  - **Tasks**: Use soft deletion via a `deletedAt` timestamp (`Task.deletedAt`) rather than hard deletes, preserving activity/audit integrity and excluding soft-deleted tasks from active lists, Kanban boards, and progress calculations.
  - **Projects**: Support archiving (`Project.archivedAt`) as the default behavior on `DELETE /api/v1/projects/:projectId`. **Permanent project deletion is excluded from the MVP.**
  - **Comments**: Soft deletion via `deletedAt` where retention/moderation matters.
- **Workspace project access policy**:
  - `OWNER` and `ADMIN` can view all projects within their workspace.
  - Standard `MEMBER` users require explicit `ProjectMember` membership to access a project.
  - Workspace `MEMBER` users **can create projects by default** (configurable via centralized policy).
  - The project creator is automatically added as a `ProjectMember` in the creation transaction.
- **Last-owner protection**:
  - The last `OWNER` of a workspace cannot be removed or demoted.
  - Ownership transfer must be an explicit, validated, transactional operation (`POST /api/v1/workspaces/:workspaceId/transfer-ownership`).
- **My Tasks (`GET /api/v1/users/me/tasks`)**:
  - Defaults to tasks assigned to the authenticated user within the **active workspace**, with an optional `workspaceId` query filter.
- **Task assignment**:
  - Multiple assignees per task are supported; every assignee must be a member of the task's project (and parent workspace).
- **Project progress calculation**:
  - `Math.round((completedActiveTasks / totalActiveTasks) * 100)`, returning `0` when `totalActiveTasks === 0` (excluding soft-deleted tasks).
- **Kanban ordering strategy**:
  - Server-managed numeric `position` scoped by `(projectId, status)` using stable neighbor insertion references (`beforeTaskId` / `afterTaskId`) inside a transaction, with deterministic tie-breakers (`createdAt`, `id`).

---

## 3. Authentication & Session Strategy

- **Access token**: Short-lived JWT held in memory on the client (never `localStorage`).
- **Refresh token**: Cryptographically random token stored only as a hash in `RefreshSession`, delivered via a `Secure`, `HttpOnly`, `SameSite` cookie, with rotation on refresh and revocation on logout/reuse detection.
- **Phase 0 schema boundary**: Only a minimal `User` model (`id` UUID, unique `email`, `createdAt`, `updatedAt`) exists in Phase 0; `passwordHash`, `RefreshSession`, and auth logic are deferred to Phase 2.

---

## 4. Confirmed API Surface Additions & Clarifications

In addition to the baseline endpoints in `tech.md` §8 and `prd.md` §10, the API plan includes:

| Method   | Endpoint                                             | Purpose                        | Notes                                                            |
| -------- | ---------------------------------------------------- | ------------------------------ | ---------------------------------------------------------------- |
| `GET`    | `/api/v1/workspaces/:workspaceId/invitations`        | List workspace invitations     | Needed for pending invitation management UI                      |
| `DELETE` | `/api/v1/invitations/:invitationId`                  | Revoke a pending invitation    | Transitions invitation to `REVOKED`                              |
| `POST`   | `/api/v1/workspaces/:workspaceId/transfer-ownership` | Transfer workspace ownership   | Explicit transactional operation preserving at least one `OWNER` |
| `DELETE` | `/api/v1/projects/:projectId/members/:userId`        | Remove a member from a project | Complements `GET`/`POST` project member endpoints                |
| `GET`    | `/api/v1/tasks/:taskId/activity`                     | Fetch task activity timeline   | Supports P0 task activity history                                |

### Project Archiving vs. Permanent Deletion

- `DELETE /api/v1/projects/:projectId` **archives** the project (`archivedAt` timestamp) and does **not** permanently destroy records.
- Permanent project deletion is **excluded from the MVP** and reserved for a future administrative retention workflow.

---

## 5. Infrastructure & Deployment Decisions

| Area                  | Local Development                                                                               | Production (Proposed / TBD)                              |
| --------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **PostgreSQL**        | Docker Compose (`postgres:16-alpine`) via `docker-compose.yml`                                  | Managed PostgreSQL provider to be selected at deployment |
| **Frontend hosting**  | Vite dev server (`http://localhost:5173`)                                                       | Vercel (proposed)                                        |
| **Backend hosting**   | Express dev server (`http://localhost:4000`)                                                    | Render (proposed)                                        |
| **Invitation emails** | Safe local-dev flow: generate token and log invitation link without requiring an email provider | Production email provider to be selected at deployment   |
