FlowForge --- Technical Specification
Document version: 1.0
Status: Proposed implementation baseline
Source: FlowForge Product Requirements Document (PRD), version 1.0
Product: Collaborative project management SaaS
1. Purpose and engineering principles
This document translates the FlowForge PRD into an
implementation-oriented technical plan. It defines the recommended
stack, application boundaries, data model, API conventions, security
rules, testing approach, and delivery sequence for the MVP.

The PRD remains the source of product scope. Where the PRD leaves an
implementation decision open, this document records a practical MVP
default. Those defaults should be confirmed during Phase 0 before
implementation.
1.1 Core principles
1. The database is authoritative. Client state and real-time events
   must never replace persisted server state.
2. Authorization is server-enforced. Every protected resource query
   and mutation must verify the caller's workspace and project access.
3. Feature-based organization. Keep related UI, API, validation,
   and domain logic together.
4. One owner for each kind of state. TanStack Query owns remote
   server data; Redux Toolkit owns justified cross-feature client
   state; components own temporary UI state.
5. Validate at boundaries. Validate incoming API data and important
   outgoing response shapes.
6. Deliver the MVP before optional complexity. Do not add sockets,
   custom workflows, attachments, billing, or AI to the first release
   unless the MVP scope is formally changed.
7. Accessible alternatives are required. Drag-and-drop must have
   keyboard- and touch-friendly alternatives.
2. Technology stack
  Layer                   Technology              Responsibility
  Frontend                React + TypeScript      Single-page application

  Build tooling           Vite                    Development server and
production build

  Routing                 React Router            Route definitions and
protected layouts

  Server-state management TanStack Query          API fetching, caching,
mutations, retries,
invalidation

  Client-state management Redux Toolkit           Active workspace and
cross-feature client
state where needed

  Forms                   React Hook Form + Zod   Form state and
schema-based validation

  UI styling              Tailwind CSS            Responsive design
system and utility
styling

  Icons                   Lucide                  Consistent accessible
iconography

  Drag and drop           dnd-kit                 Accessible Kanban
interactions

  Backend                 Node.js + Express +     Versioned REST API
TypeScript              

  API validation          Zod                     Request validation and
shared schema contracts

  ORM                     Prisma                  Typed database access
and migrations

  Database                PostgreSQL              Persistent relational
data

  Authentication          Short-lived access      Authenticated API
token + refresh-session access and revocable
cookie                  sessions

  Unit/component testing  Vitest + React Testing  Frontend and shared
Library                 logic tests

  API testing             Vitest + Supertest      HTTP integration tests

  End-to-end testing      Playwright              Critical user journeys

  Code quality            ESLint + Prettier       Linting and formatting

  API documentation       OpenAPI                 Contract documentation
Deployment              Static frontend host +  Production runtime
Node-compatible API
host + managed
PostgreSQL
Version policy: Use current stable, mutually compatible releases
when the repository is initialized. Pin package versions in the
lockfile. Avoid mixing major versions during a milestone.
2.1 Recommended repository strategy
Use a single repository with separate client and server applications.
This keeps local setup straightforward while allowing independent
frontend and API deployment.
flowforge/
├── apps/
│   ├── web/                    # React + Vite frontend
│   └── api/                    # Express REST API
├── packages/
│   └── contracts/              # Shared Zod schemas and API types, if needed
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── docs/
│   ├── architecture.md
│   ├── database.md
│   └── api.md
├── .env.example
├── .gitignore
├── package.json
├── pnpm-workspace.yaml
└── README.md
Use pnpm workspaces for dependency management. Keep server-only code and
secrets out of the frontend package. If a shared contracts package is
introduced, it must contain environment-independent schemas and types
only.
3. System architecture
3.1 High-level request flow
Browser
  |
  | HTTPS
  v
React SPA (Vite build)
  |
  | /api/v1 requests
  v
Express API
  |
  +--> Authentication middleware
  |
  +--> Request validation
  |
  +--> Authorization / access-scope checks
  |
  +--> Controller
  |
  +--> Service (business rules + transactions)
  |
  +--> Prisma
          |
          v
      PostgreSQL
The frontend may be hosted separately from the API. Configure the
frontend API base URL per environment. In production, prefer a same-site
deployment arrangement for the frontend and API where practical, so
secure refresh cookies can be configured reliably.
3.2 Backend request lifecycle
For every protected request:
1. Parse and validate the request.
2. Authenticate the caller from the access credential.
3. Load the resource using an authorization-scoped query.
4. Verify the required workspace role and/or project membership.
5. Execute business rules in a service.
6. Use a database transaction for related multi-record writes.
7. Return a consistent response.
8. Pass unexpected errors to centralized error middleware.
Do not fetch a record by ID and assume that possession of the ID grants
access. Avoid IDOR vulnerabilities by including the caller's access
scope in the query or by performing an explicit authorization check
before returning or mutating the record.
3.3 Frontend request lifecycle
1. A route-level page requests data through a feature API module.
2. TanStack Query manages loading, caching, refetching, and mutation
   state.
3. The UI renders loading, empty, error, permission-denied, and success
   states.
4. Mutations invalidate or update the relevant query cache.
5. Forms display server validation errors beside the relevant fields.
6. The UI never treats hidden controls as a substitute for backend
   authorization.
4. Frontend technical design
4.1 Suggested frontend structure
apps/web/src/
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   ├── providers.tsx
│   └── store.ts
├── components/
│   ├── ui/                     # Button, Input, Dialog, Select, etc.
│   ├── layout/                 # AppShell, Sidebar, Header
│   └── feedback/               # Spinner, EmptyState, ErrorState
├── features/
│   ├── auth/
│   │   ├── api/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── schemas/
│   ├── workspace/
│   ├── projects/
│   ├── tasks/
│   ├── kanban/
│   ├── comments/
│   ├── notifications/
│   ├── dashboard/
│   ├── analytics/
│   └── settings/
├── hooks/
├── lib/
│   ├── api-client.ts
│   ├── query-client.ts
│   └── utils.ts
├── routes/
├── store/
├── styles/
├── types/
└── main.tsx
Feature folders should own their API functions, query hooks, forms,
schemas, and feature-specific components. Promote a component to
components/ui only when it is genuinely reusable and independent of
one feature's business rules.
4.2 Routing
Suggested route map:
/auth/login
/auth/register
/invitations/:token

/app
/app/dashboard
/app/my-tasks
/app/projects
/app/projects/:projectId
/app/projects/:projectId/board
/app/projects/:projectId/tasks/:taskId
/app/team
/app/notifications
/app/analytics
/app/settings
Use: - Public route layouts for login and registration. - An
authenticated route layout for /app/*. - A workspace context/provider
for the currently selected workspace. - Route-level lazy loading for
larger pages. - A not-found page for unknown routes. - Permission-aware
UI for navigation and actions, while still enforcing permissions in the
API.

The selected workspace can be represented in the URL or persisted as a
non-sensitive client preference. The API must still validate membership
on every request.
4.3 State ownership
  State                               Owner
  User session display state          Auth feature / small Redux slice if
needed

  Active workspace selection          Redux Toolkit

  Project and task records            TanStack Query

  Dashboard and analytics responses   TanStack Query

  Form values and validation          React Hook Form

  Open modal, dropdown, temporary     Local component state
selection                           

  Search filters, sort order, page    URL search parameters where
number                              shareable

  Kanban drag interaction before save Local component state
Persisted Kanban order              API/database, mirrored by TanStack
Query
Do not store copies of projects, tasks, comments, or notifications in
Redux when TanStack Query already owns them.
4.4 API client
Create one configured API client that: - Uses a base URL from
VITE_API_URL. - Adds the access token to protected requests using the
chosen access-token storage strategy. - Sends credentials when required
for refresh-cookie requests. - Normalizes API errors. - Handles one
refresh attempt after an eligible authentication expiry. - Prevents
multiple simultaneous refresh calls by sharing a single in-flight
refresh promise. - Clears local authenticated state and redirects to
login if refresh fails.

Do not put refresh tokens in localStorage or expose them to
JavaScript. The refresh token belongs in a Secure, HttpOnly, SameSite
cookie. Keep the access token short-lived and in memory where feasible.
On a full page reload, the app can call the refresh endpoint to
establish a new access session.
4.5 Forms and validation
Use React Hook Form for form state and Zod for validation. Validate on
the client for fast feedback, but repeat all validation on the server.
Client validation is a usability feature, not a security boundary.

Important forms: - Registration and login - Profile update - Workspace
creation and settings - Member invitation and role update - Project
create/edit - Task create/edit - Comment create/edit
4.6 Kanban implementation
Use dnd-kit for pointer, touch, and keyboard interaction. A task card
should also expose a status menu so a user can move a task without
dragging.

Recommended behavior: 1. Read board columns and ordered tasks from the
API. 2. Keep a snapshot of the last confirmed board state. 3. Apply an
optimistic local/cache update after a drop. 4. Send the task ID,
destination status, and ordering information to the API. 5. On success,
reconcile with the canonical server response. 6. On failure, restore the
snapshot and show an actionable error. 7. Prevent duplicate or
conflicting submissions while a move is pending.

The server is authoritative for the final order. The client must not
invent a permanent order independently of the server.
5. Backend technical design
5.1 Suggested API structure
apps/api/src/
├── app.ts
├── server.ts
├── config/
│   ├── env.ts
│   └── cors.ts
├── middleware/
│   ├── authenticate.ts
│   ├── authorize-workspace.ts
│   ├── validate-request.ts
│   ├── rate-limit.ts
│   ├── not-found.ts
│   └── error-handler.ts
├── modules/
│   ├── auth/
│   ├── users/
│   ├── workspaces/
│   ├── invitations/
│   ├── projects/
│   ├── tasks/
│   ├── kanban/
│   ├── comments/
│   ├── activity/
│   ├── notifications/
│   └── dashboard/
├── shared/
│   ├── errors/
│   ├── validation/
│   ├── pagination/
│   └── permissions/
└── lib/
    └── prisma.ts
Each module should follow this pattern where useful:
module/
├── module.routes.ts
├── module.controller.ts
├── module.service.ts
├── module.schema.ts
└── module.types.ts
- Routes: HTTP paths and middleware composition.
- Controllers: Translate HTTP input into service calls and shape
  HTTP responses.
- Services: Business rules, permission-sensitive operations, and
  transactions.
- Schemas: Zod validation for params, query strings, and request
  bodies.
- Prisma: Database access through a shared Prisma client.
Keep business logic out of route handlers and controllers. Controllers
should remain thin.
5.2 API conventions
- Prefix all endpoints with /api/v1.
- Use JSON request and response bodies.
- Use plural resource names where appropriate.
- Use GET for reads, POST for creation/actions, PATCH for
  partial updates, and DELETE for deletion.
- Use ISO 8601 UTC timestamps in API responses.
- Use consistent pagination and filtering parameters.
- Return appropriate HTTP status codes.
- Never return password hashes, refresh-token hashes, invitation token
  hashes, or internal secrets.
Example list request:
GET /api/v1/projects/:projectId/tasks?status=IN_PROGRESS&priority=HIGH&page=1&limit=20&sortBy=dueDate&sortOrder=asc
Suggested success envelope:
{
  "data": {},
  "meta": {
    "requestId": "request-id"
  }
}
Suggested paginated response:
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0,
    "requestId": "request-id"
  }
}
Suggested error response:
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the submitted fields.",
    "details": [
      {
        "field": "title",
        "message": "Title is required."
      }
    ],
    "requestId": "request-id"
  }
}
Do not expose stack traces or database error details in production
responses.
5.3 HTTP status conventions
  Status   Use
  200    Successful read or update
201    Resource created
204    Successful delete with no response body
400    Malformed request or invalid query syntax
401    Missing, invalid, or expired authentication
403    Authenticated user lacks permission
404    Resource does not exist or is not visible to caller
409    Conflict, duplicate operation, or stale update
422    Semantically invalid input, if used consistently
429    Rate limit exceeded
500    Unexpected server error

For sensitive resources, returning 404 rather than 403 can avoid
confirming that an inaccessible resource exists. Apply this
consistently.
5.4 Service and transaction rules
Use Prisma transactions for operations that update multiple related
records, including: - Creating a workspace and its owner membership. -
Accepting an invitation and creating/updating membership. - Creating a
project and adding its initial members. - Updating a task and recording
activity. - Changing task status/order and recording activity. -
Creating notifications as part of a task assignment operation.

Use database constraints for uniqueness and referential integrity. Catch
known Prisma constraint errors and convert them into stable API error
codes.
6. Authentication and authorization
6.1 Session model
Recommended MVP session flow:
1. Registration creates a user after server-side validation and
   password hashing.
2. Login verifies the password and creates a refresh-session record.
3. The API returns a short-lived access token.
4. The refresh token is sent only as a Secure, HttpOnly, SameSite
   cookie.
5. The database stores a hash of the refresh token, not the raw token.
6. Refresh rotates the token and revokes or replaces the previous
   session token.
7. Logout revokes the refresh session and clears the cookie.
8. Expired, revoked, or reused refresh tokens are rejected.
Use Argon2id for password hashing where deployment support allows;
bcrypt is an acceptable alternative with a suitable work factor. Never
log passwords or raw tokens.

If refresh cookies are used for state-changing requests, configure CSRF
protection (for example, an appropriate CSRF token strategy) and
validate Origin/`Referer` as an additional defense. Configure CORS
with an explicit allowlist; do not use wildcard origins with
credentials.
6.2 Role model
Workspace roles:
- OWNER: Full workspace control.
- ADMIN: Workspace administration within the policy defined by the
  application.
- MEMBER: Standard collaboration access within projects they are
  allowed to access.
Recommended MVP policy defaults:
  Action                        Owner              Admin             Member
  View workspace                  Yes                Yes                Yes

  Edit workspace                  Yes                Yes                 No
settings                                               

  Invite members                  Yes                Yes                 No

  Change member                   Yes         Restricted                 No
roles                                                  

  Remove members                  Yes         Restricted                 No

  Create projects                 Yes                Yes      Configurable;
default yes

  Edit project                    Yes                Yes Project permission
details                                                

  Archive/delete                  Yes         Restricted                 No
project                                                

  View project          All workspace      All workspace   Explicit project
projects           projects         membership

  Create/edit                     Yes                Yes       In permitted
tasks                                                            projects

  Assign tasks                    Yes                Yes  Permitted project
members

  Comment                         Yes                Yes  Permitted project
members
View workspace                  Yes                Yes Own-work / limited
analytics
The exact restricted Admin policy should be implemented centrally, not
scattered across route handlers.
6.3 Authorization rules
- A workspace-scoped endpoint must verify WorkspaceMember
  membership.
- Owner/Admin access to workspace projects follows the role policy
  above.
- A standard Member must have a ProjectMember record to access a
  project.
- A task must be accessed through its parent project and workspace
  scope.
- Task assignees must be eligible members of the project.
- Comment authors must have access to the task's project.
- Notification recipients may open a linked resource only if they
  still have permission.
- The last workspace Owner cannot be removed or demoted.
- Ownership transfer must be an explicit transaction that validates
  the new Owner before changing roles.
- Never trust a userId, workspaceId, role, or projectId
  supplied by the browser without checking it against authenticated
  server state.
Create reusable permission functions such as:
canViewWorkspace(userId, workspaceId)
canManageWorkspace(userId, workspaceId)
canManageMembers(userId, workspaceId)
canViewProject(userId, projectId)
canManageProject(userId, projectId)
canEditTask(userId, taskId)
canAssignTask(userId, projectId, assigneeIds)
canComment(userId, taskId)
These functions should be unit-tested and called by services or
authorization middleware.
7. Database design
Use PostgreSQL with Prisma migrations committed to version control. Use
UUID primary keys. Store timestamps in UTC (timestamptz in
PostgreSQL). Use explicit enums for stable status and role values.
7.1 Core entities
  Entity                  Important fields        Relationships
  User                    id, name, email,        Workspace memberships,
passwordHash,           sessions, comments
avatarUrl, createdAt,
updatedAt               

  Workspace               id, name, description,  Owner, members,
createdAt, updatedAt    projects, invitations

  WorkspaceMember         id, workspaceId,        Workspace + User
userId, role, joinedAt  

  Invitation              id, workspaceId, email, Workspace + inviter
role, tokenHash,
status, expiresAt,
invitedById             

  Project                 id, workspaceId, name,  Workspace, members,
description, startDate, tasks
dueDate, archivedAt     

  ProjectMember           id, projectId, userId,  Project + User
addedAt                 

  Task                    id, projectId, title,   Project, assignees,
description, status,    comments, activity
priority, dueDate,
position, createdById   

  TaskAssignee            id, taskId, userId,     Task + User
assignedAt              

  Comment                 id, taskId, authorId,   Task + User
body, createdAt,
updatedAt, deletedAt    

  Activity                id, workspaceId,        Relevant resource +
projectId, taskId,      actor
actorId, type, payload,
createdAt               

  Notification            id, recipientId,        Recipient + optional
actorId, type,          actor
resourceType,
resourceId, readAt,
createdAt               
RefreshSession          id, userId, tokenHash,  User
expiresAt, revokedAt,
createdAt, lastUsedAt
7.2 Relationship rules
User 1---N WorkspaceMember N---1 Workspace
Workspace 1---N Invitation
Workspace 1---N Project
Project 1---N ProjectMember N---1 User
Project 1---N Task
Task 1---N TaskAssignee N---1 User
Task 1---N Comment
Task 1---N Activity
User 1---N Notification
User 1---N RefreshSession
A project belongs to exactly one workspace. A task belongs to exactly
one project. A project member must also be a member of the parent
workspace. A task assignee must be a member of the project.
7.3 Proposed enums
enum WorkspaceRole {
  OWNER
  ADMIN
  MEMBER
}

enum InvitationStatus {
  PENDING
  ACCEPTED
  EXPIRED
  REVOKED
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  IN_REVIEW
  COMPLETED
}

enum TaskPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

enum ActivityType {
  TASK_CREATED
  TASK_UPDATED
  TASK_ASSIGNED
  TASK_UNASSIGNED
  TASK_STATUS_CHANGED
  TASK_DUE_DATE_CHANGED
  COMMENT_ADDED
  COMMENT_UPDATED
  COMMENT_DELETED
  PROJECT_CREATED
  PROJECT_UPDATED
  MEMBER_ADDED
  MEMBER_REMOVED
}

enum NotificationType {
  TASK_ASSIGNED
  COMMENT_MENTION
}
Use stable enum values in the API. Human-readable labels such as "To Do"
belong in the UI.
7.4 Constraints and indexes
At minimum, add: - Unique User.email (store normalized lowercase
email). - Unique (workspaceId, userId) on WorkspaceMember. - Unique
(projectId, userId) on ProjectMember. - Unique (taskId, userId) on
TaskAssignee. - Indexes on Project.workspaceId, Task.projectId,
Task.status, Task.dueDate, Task.position, Comment.taskId,
Activity.taskId, and Notification.recipientId/readAt. - Unique or
carefully constrained refresh-session token hashes. - Indexes on
invitation token hash and invitation status/expiry. - Foreign keys for
all required parent relationships.

Define deletion behavior deliberately. Prefer archive/soft-delete for
projects and comments where history matters. Do not cascade-delete a
workspace's entire history without an explicit product and retention
decision.
7.5 Kanban ordering strategy
MVP default: Store a numeric position on each Task, scoped to its
project and status column. Lower values appear first.

When moving a task: 1. Validate destination status and project access.
2. Validate that the task belongs to the target project. 3. Calculate
the new position from neighboring tasks. 4. Update status and position
in a transaction. 5. Rebalance positions in the destination column if
gaps become too small or ordering becomes ambiguous. 6. Record a
status/order activity event when appropriate.

The API should accept a destination status and a stable insertion
reference (for example, beforeTaskId or afterTaskId) rather than
trusting an arbitrary client-generated position. This reduces collisions
when multiple users reorder tasks.

For concurrent moves, use a transaction and a deterministic tie-breaker
(such as createdAt then id) during reads. A later scale-up can
introduce fractional indexing or a dedicated ordering strategy if
needed.
7.6 Project progress calculation
MVP default proposal:
completed task count / total non-deleted task count * 100, rounded to
the nearest whole number. If a project has no tasks, progress is 0%.

Use the same calculation in project cards, dashboard totals, and
analytics. Document it in the API response and test it. Do not persist a
separately editable progress percentage.
7.7 Activity and notifications
Activity is an audit-style history of important user-visible changes.
Store a typed event and a small structured payload containing only the
data needed to render the event. Avoid copying sensitive content into
activity payloads.

Create in-app notifications for MVP events: - A user is assigned to a
task. - A user is mentioned in a comment when mention support is
implemented.

Create the notification in the same transaction as the triggering
operation where practical. Notification reads should be scoped to the
authenticated recipient. A notification link must be checked against
current permissions when opened.
8. API endpoint plan
All endpoints are under /api/v1. This list follows the PRD and is the
implementation baseline; exact request and response schemas should be
maintained in OpenAPI.
8.1 Authentication and profile
  Method                  Endpoint                Purpose
  POST                    /auth/register        Register user

  POST                    /auth/login           Authenticate user

  POST                    /auth/logout          Revoke current session

  POST                    /auth/refresh         Rotate refresh session
and issue access token

  GET                     /users/me             Get current profile
PATCH                   /users/me             Update current profile
P1 endpoints: /auth/forgot-password, /auth/reset-password, and email
verification.
8.2 Workspaces and invitations
  Method                  Endpoint                                     Purpose
  GET                     /workspaces                                List user's workspaces

  POST                    /workspaces                                Create workspace and
owner membership

  GET                     /workspaces/:workspaceId                   Get workspace

  PATCH                   /workspaces/:workspaceId                   Update workspace

  GET                     /workspaces/:workspaceId/members           List members

  POST                    /workspaces/:workspaceId/invitations       Create invitation

  POST                    /invitations/:token/accept                 Accept invitation

  PATCH                   /workspaces/:workspaceId/members/:userId   Update member role
DELETE                  /workspaces/:workspaceId/members/:userId   Remove member
8.3 Projects
  Method                  Endpoint                                 Purpose
  GET                     /workspaces/:workspaceId/projects      List accessible
projects

  POST                    /workspaces/:workspaceId/projects      Create project

  GET                     /projects/:projectId                   Get project

  PATCH                   /projects/:projectId                   Update project

  DELETE                  /projects/:projectId                   Archive project by
default

  GET                     /projects/:projectId/members           List project members

  POST                    /projects/:projectId/members           Add project member
DELETE                  /projects/:projectId/members/:userId   Remove project member
8.4 Tasks and Kanban
  Method                  Endpoint                       Purpose
  GET                     /projects/:projectId/tasks   List project tasks

  POST                    /projects/:projectId/tasks   Create task

  GET                     /tasks/:taskId               Get task detail

  PATCH                   /tasks/:taskId               Update task

  DELETE                  /tasks/:taskId               Delete/archive task
according to retention
policy

  PATCH                   /tasks/:taskId/position      Move/reorder task
GET                     /users/me/tasks              List tasks assigned to
current user
Task list query parameters should support status, priority,
assigneeId, dueBefore, dueAfter, sortBy, sortOrder, page,
and limit.
8.5 Comments, activity, and notifications
  Method   Endpoint                             Purpose
  GET      /tasks/:taskId/comments            List comments
POST     /tasks/:taskId/comments            Add comment
PATCH    /comments/:commentId               Edit own comment or moderate
DELETE   /comments/:commentId               Delete own comment or moderate
GET      /tasks/:taskId/activity            Read task activity
GET      /users/me/notifications            List current user's notifications
PATCH    /notifications/:notificationId     Mark read/unread
PATCH    /users/me/notifications/read-all   Mark all as read
8.6 Dashboard and analytics
  Method                  Endpoint                               Purpose
  GET                     /workspaces/:workspaceId/dashboard   Workspace dashboard
summary
GET                     /projects/:projectId/analytics       Project metrics
Keep dashboard totals derived from persisted tasks. Apply the same
authorization scope and status definitions used by task queries.
9. Security requirements
Security must be included in every milestone, not postponed until
deployment.
9.1 Authentication and secrets
- Hash passwords with Argon2id or bcrypt.
- Store only refresh-token hashes in the database.
- Use Secure, HttpOnly, SameSite cookies for refresh tokens.
- Rotate refresh tokens and revoke sessions on logout.
- Keep access credentials short-lived.
- Never store secrets in frontend source or VITE_* variables.
- Keep .env files out of Git; commit only .env.example.
- Use HTTPS in production.
- Redact tokens, passwords, and sensitive payloads from logs.
9.2 API and data protection
- Validate all params, query strings, and request bodies.
- Enforce authorization in services or dedicated middleware for every
  protected operation.
- Scope every query by workspace/project membership.
- Apply rate limits to login, registration, refresh, and invitation
  endpoints.
- Configure explicit CORS origins.
- Apply CSRF defenses when cookie authentication is used.
- Set secure HTTP headers (for example, with Helmet).
- Limit JSON body sizes.
- Avoid leaking whether private records exist.
- Use database constraints and transactions to protect data integrity.
9.3 Invitations
- Generate cryptographically secure random invitation tokens.
- Store only a hash of the token.
- Give each invitation an expiry.
- Support pending, accepted, expired, and revoked states.
- Ensure the invited email and authenticated account satisfy the
  invitation policy.
- Make acceptance single-use and transactional.
- Do not allow an invitation to grant a role higher than the inviter
  is permitted to grant.
9.4 File uploads
File attachments are post-MVP. If introduced: - Use a dedicated
object-storage provider. - Restrict size and MIME type. - Verify file
content server-side rather than trusting the extension. - Use private
storage and time-limited signed URLs where appropriate. - Check project
access before issuing download access. - Never expose storage
credentials in the browser.
10. Validation and business rules
Implement shared, named validation schemas for the main entities.
  Area                                Rules
  User                                Valid email, normalized email,
required name, password policy

  Workspace                           Required trimmed name, bounded
description

  Invitation                          Valid email, allowed role, expiry,
inviter authorization

  Project                             Required trimmed name, valid date
range, workspace scope

  Task                                Required title, allowed
status/priority, valid due date,
eligible assignees

  Comment                             Non-empty trimmed body, maximum
length, task access

  Pagination                          Positive page, bounded limit,
allowlisted sort fields
Kanban                              Valid destination status,
task/project consistency, valid
insertion reference
Additional rules: - Project start date must not be after its due date
when both are supplied. - A task assignee must be a project member and
workspace member. - An invitation must not create duplicate active
membership. - The last workspace Owner cannot be demoted or removed. -
Completed status is represented by the COMPLETED enum, not a separate
boolean. - All date comparisons use UTC instants or clearly defined
date-only semantics. - Normalize emails before uniqueness checks. -
Validate all user-controlled sort fields against an allowlist to prevent
unsafe query construction.
11. Testing strategy
11.1 Unit tests
Use Vitest for: - Permission functions and role policies. - Zod
schemas. - Project progress calculation. - Task filtering and sorting
helpers. - Kanban ordering calculations. - Invitation expiry and state
transitions. - Session rotation/revocation rules. - API error mapping.
11.2 Frontend component tests
Use React Testing Library for: - Login and registration forms. - Project
and task forms. - Task cards and Kanban columns. - Status menu
alternative to drag-and-drop. - Filters and sorting controls. -
Confirmation dialogs. - Loading, empty, error, and permission-denied
states. - Notification read/unread interactions.
11.3 API integration tests
Use Supertest against a test database for: - Registration, login,
refresh, and logout. - Workspace creation and membership. - Invitation
lifecycle and expiry. - Role enforcement and last-owner protection. -
Project and task CRUD. - Project membership checks. - Assignee
eligibility. - Comment authorization and moderation. - Notification
recipient isolation. - Cross-workspace IDOR prevention. - Kanban
position persistence and rollback behavior.
11.4 End-to-end tests
Use Playwright for the PRD's critical journeys:
1. Register, create a workspace, and create a project.
2. Invite a second user and accept the invitation.
3. Create a task and assign it to a project member.
4. Move a task across Kanban columns, reload, and verify persisted
   order.
5. Add a comment and verify it is visible to an authorized member.
6. Confirm a user cannot access another workspace's private data.
Use isolated test users and deterministic seed data. Do not run
destructive E2E tests against production data.
11.5 Quality gates
A pull request should pass: - TypeScript type checking. - ESLint. - Unit
and component tests. - Relevant API integration tests. - Production
build. - Critical E2E tests before release.

No release candidate should ship with a known authorization bypass,
broken core CRUD workflow, silent board data loss, exposed secret, or
failing critical journey test.
12. Performance and reliability
12.1 Performance practices
- Lazy-load route-level frontend bundles.
- Paginate task, comment, activity, and notification lists.
- Apply filtering and sorting on the server for large collections.
- Add indexes based on actual query patterns.
- Select only required database fields.
- Avoid N+1 queries; use suitable Prisma includes/selects.
- Cache remote data through TanStack Query and invalidate after
  mutations.
- Avoid unnecessary React re-renders.
- Optimize images and static assets.
- Use loading indicators for local actions rather than blocking the
  whole application.
Target good Core Web Vitals when real-user measurement is available: LCP
<= 2.5s, INP <= 200ms, CLS <= 0.1 at the 75th percentile. Treat these
as targets, not guarantees, until hosting and measurement conditions are
defined.
12.2 Reliability
- Use transactions for related writes.
- Enforce uniqueness and foreign keys in PostgreSQL.
- Make invitation acceptance and session rotation safe against
  duplicate submissions.
- Use deterministic Kanban ordering.
- Roll back failed optimistic UI updates.
- Use consistent UTC storage and locale-aware display.
- Add structured logs with request IDs.
- Add health endpoints for service and database readiness.
- Define database backup and restore procedures before production
  launch.
13. Environment configuration
Example variables (names may be adjusted during implementation):
API .env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://postgres:password@localhost:5432/flowforge
CLIENT_URL=http://localhost:5173
JWT_ACCESS_SECRET=replace-with-a-long-random-secret
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL_DAYS=30
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
Frontend .env
VITE_API_URL=http://localhost:4000/api/v1
Rules: - .env.example contains placeholders only. - Never commit real
credentials. - Only non-secret values may use the VITE_ prefix. -
Validate required environment variables at API startup and fail fast
with a clear configuration error. - Use separate credentials and
databases for development, test, and production.
14. Local development workflow
Recommended setup sequence:
1. Install the supported Node.js LTS release and pnpm.
2. Clone the repository and install dependencies.
3. Create local API and frontend environment files from .env.example.
4. Start PostgreSQL locally or use a development database.
5. Run Prisma migrations.
6. Seed a development workspace and sample users/projects/tasks.
7. Start the API and Vite development server.
8. Run lint, type-check, and tests before opening a pull request.
Suggested root scripts:
{
  "scripts": {
    "dev": "pnpm --parallel --filter web --filter api dev",
    "build": "pnpm -r build",
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r typecheck",
    "test": "pnpm -r test",
    "db:migrate": "pnpm --filter api prisma migrate dev",
    "db:generate": "pnpm --filter api prisma generate",
    "db:seed": "pnpm --filter api db:seed"
  }
}
Adjust script names to the actual package setup. Do not run production
migrations automatically during application startup unless the
deployment process explicitly controls and audits that behavior.
15. Deployment plan
15.1 Environments
Maintain separate: - Local development - Automated test - Production

A preview/staging environment is recommended for validating release
candidates.
15.2 Production components
- Frontend: static hosting with HTTPS and SPA fallback routing.
- API: Node-compatible hosting with HTTPS and health checks.
- Database: managed PostgreSQL with automated backups.
- Secrets: host-managed secret/environment configuration.
- Logs: structured server logs with request IDs.
15.3 Deployment checklist
- Set production environment variables.
- Configure allowed frontend origin and cookie domain/security
  attributes.
- Enable HTTPS.
- Run reviewed Prisma migrations.
- Verify database connectivity and health checks.
- Build and deploy the frontend.
- Deploy the API.
- Verify login, refresh, logout, and invitation flows.
- Verify workspace/project authorization.
- Run smoke tests for task CRUD and Kanban persistence.
- Confirm backups and recovery instructions.
- Publish the live demo URL and safe demo credentials/instructions.
16. Implementation milestones
Follow the PRD's milestone order. A milestone is complete only when
functionality, validation, authorization, UI states, tests, responsive
review, and documentation are complete.
  Phase                   Technical deliverables        Exit checks
  0 --- Foundation        Monorepo, package scripts,    Clean install, API
TypeScript configs,           starts, DB connects,
lint/format, PostgreSQL,      first migration
Prisma baseline, architecture succeeds
docs                          

  1 --- UI foundation     Design tokens, app shell,     Responsive shell, route
responsive navigation, shared handling, reusable UI
UI, routing, query/store      states
providers                     

  2 --- Authentication    User model, password hashing, Auth integration tests
login/register/logout,        and refresh/revocation
refresh sessions, protected   behavior pass
routes, profile               

  3 --- Workspace         Workspace/member/invitation   Membership isolation,
models, roles, invitation     role checks, last-owner
acceptance, authorization     protection pass
policies                      

  4 --- Projects and      Project/task models,          CRUD, assignee
tasks                   membership, CRUD, assignment, validation, progress
filters, My Tasks             calculation pass

  5 --- Kanban            Board query, drag-and-drop,   Move/reorder persists
status menu, ordering         after reload; failure
endpoint, optimistic rollback restores state

  6 --- Collaboration     Comments, activity events,    Comment permissions and
foundation              task detail                   activity history tests
pass

  7 --- Notifications and In-app notifications, read    Recipient isolation and
search                  state, accessible search and  search authorization
filters                       pass

  8 --- Dashboard and     Dashboard summaries and basic Metrics reconcile with
analytics               project/workspace metrics     persisted task records
9 --- Release readiness E2E, accessibility,           All PRD release
performance checks,           acceptance criteria
deployment, docs, demo data   pass
16.1 Definition of done for each feature
- Request and response schemas are validated.
- Authentication and authorization are enforced server-side.
- Business logic is in services, not UI components or route handlers.
- Loading, empty, error, success, and permission states are handled.
- Responsive behavior is checked.
- Relevant unit, integration, or E2E tests are added.
- API documentation and README are updated where needed.
- No secrets or real user data are committed.
- Changes are committed with a clear message.
17. MVP exclusions and extension points
Do not implement these as MVP dependencies: - Socket.IO presence, typing
indicators, or live collaboration. - Calendar month/week/day views. -
Custom Kanban columns and workflows. - Subtasks, labels, attachments,
and @mentions. - Advanced analytics, export, and date-range reporting. -
Email notifications and scheduled deadline reminders. - Guest roles and
granular custom permissions. - Theme preferences, command palette, and
extensive shortcuts. - Time tracking, automation, and AI assistant. -
Billing, subscriptions, mobile native apps, or enterprise SSO.

Keep extension points clean: - Activity and notification services can
later publish events to a queue or socket layer. - Task status and
position logic can later support configurable columns. - Storage
interfaces can later support S3-compatible or Cloudinary providers. -
Analytics queries can later support date ranges and export jobs. -
Notification delivery can later add email and scheduled jobs.

Do not add abstractions for hypothetical future features unless they
simplify the current MVP.
18. Open technical decisions to confirm in Phase 0
The following defaults are proposed, not explicitly fixed by the PRD:
  Decision                            Proposed MVP default
  Package manager                     pnpm workspaces

  Repository layout                   Monorepo with apps/web and
apps/api

  Workspace project access            Owner/Admin can view all workspace
projects; Members require explicit
project membership

  Project creation by Member          Allowed by default, configurable
through policy

  Project membership                  Required for standard Member
access; creator is added
automatically

  Task assignment                     Multiple assignees, each must be a
project member

  Project progress                    Completed tasks / total active
tasks; zero when no tasks exist

  Kanban order                        Server-managed numeric position
with stable neighbor reference

  Project deletion                    Archive by default; permanent
deletion is a separately authorized
operation

  Task deletion                       Confirm retention/soft-delete
policy before implementation

  Access token                        Short-lived, held in memory

  Refresh token                       Rotating, hashed in database,
Secure HttpOnly SameSite cookie

  Invitation delivery                 Email provider to be selected;
local development may expose a safe
invitation link
Deployment provider                 Select frontend/API hosting and
managed PostgreSQL during Phase 0
Record the final decisions in the repository's architecture
documentation before the related feature is implemented.
19. Portfolio engineering deliverables
The final repository should include:
1. Public live application URL.
2. GitHub repository with meaningful commit history.
3. README with product overview, features, stack, local setup,
   environment variables, and screenshots.
4. High-level architecture diagram.
5. Database ER diagram.
6. OpenAPI/API documentation.
7. Test instructions and known limitations.
8. Seeded demo workspace with sample users, projects, and tasks.
9. A 2--3 minute demonstration video.
10. Deployment and backup notes.
Use safe demo accounts and synthetic data. Never commit real user
records, credentials, API keys, access tokens, or production secrets.