FlowForge --- Product Requirements Document (PRD)
Document version: 1.0
Status: Draft --- baseline for development
Product type: Collaborative project management SaaS
Target release: MVP first, followed by incremental enhancements
1. Product Overview
1.1 Product summary
FlowForge is a collaborative project management platform that helps
individuals and teams plan projects, organize work, assign tasks,
communicate progress, and understand team productivity from one
centralized workspace.

The product combines a project dashboard, task management, a Kanban
board, team collaboration, scheduling, notifications, and reporting in a
responsive web application.
1.2 Product vision
Make team work easier to organize and easier to understand by providing
a clear, dependable workspace for projects and tasks.
1.3 Problem statement
Teams often coordinate work across disconnected tools, spreadsheets,
chat messages, and personal task lists. This can make it difficult to
answer basic questions:
- What work is in progress?
- Who owns a particular task?
- Which deadlines are approaching or overdue?
- What is blocking a project?
- What has changed since a team member last checked?
FlowForge aims to bring these workflows together in a single,
understandable interface.
1.4 Product goals
1. Let users create workspaces and collaborate with other members.
2. Let teams create projects and manage tasks through clear workflows.
3. Make task ownership, priority, status, and due dates visible.
4. Keep relevant project activity and notifications easy to find.
5. Provide useful summaries of project and team progress.
6. Deliver a polished, responsive experience suitable for daily use.
7. Demonstrate production-minded frontend engineering and full-stack
   integration.
1.5 Success measures
Initial product success will be evaluated using the following measurable
indicators:
- A new user can register, create a workspace, and create a first
  project without assistance.
- A workspace owner can invite a teammate and assign an appropriate
  role.
- A project member can create, update, assign, filter, and complete a
  task.
- Moving a task on the Kanban board persists the new status and order.
- Members can identify their assigned and overdue tasks from the
  application.
- Project metrics agree with the underlying task records.
- Core workflows work at desktop, tablet, and mobile viewport sizes.
- Critical user journeys pass automated end-to-end tests.
Usage analytics can be added later; no external analytics service is
required for the MVP.
2. Target Users and Personas
2.1 Workspace owner / team lead
Needs to create a workspace, invite people, organize projects, assign
work, and understand overall progress.

Primary needs - Workspace and member management - Project creation
and ownership - Visibility into tasks and deadlines - Basic progress
reporting - Control over member permissions
2.2 Project member
Needs to understand assigned work, update task progress, discuss
details, and meet deadlines.

Primary needs - A personal task view - Clear task descriptions and
due dates - Easy status updates - Comments and activity history -
Notifications about relevant changes
2.3 Guest / limited collaborator
Needs access to explicitly shared project information without
workspace-wide administrative access.

Primary needs - Access only to permitted projects - Ability to view
relevant tasks - Limited interaction according to assigned permissions

Guest access is a post-MVP capability unless needed for the first
release.
3. Product Scope
3.1 MVP --- required for the first usable release
The MVP should establish the complete core workflow:
1. Authentication and user profile
2. Workspace creation and membership
3. Workspace invitations
4. Role-based authorization
5. Project CRUD and project membership
6. Task CRUD, assignment, priority, status, and due date
7. Kanban board with drag-and-drop
8. My Tasks view
9. Search, filtering, sorting, and pagination where appropriate
10. Task comments and activity history
11. In-app notifications for key events
12. Basic dashboard and project progress metrics
13. Responsive layouts, loading states, empty states, and error handling
14. Automated tests for critical workflows
15. Production deployment and documentation
3.2 Post-MVP enhancements
These features should be considered only after the MVP is stable:
- Real-time online presence and typing indicators
- Live collaboration updates through Socket.IO
- Calendar month/week/day views
- Custom Kanban columns and workflows
- Task subtasks, labels, attachments, and @mentions
- Advanced analytics and report export
- Email notifications and scheduled deadline reminders
- Guest roles and granular permission settings
- Dark/light theme preferences
- Command palette and extensive keyboard shortcuts
- Time tracking
- Workflow automation
- AI task assistant
3.3 Out of scope for the initial release
- Native iOS or Android applications
- Video conferencing
- Full document editing suite
- Billing, subscriptions, and payment processing
- Enterprise SSO / SAML
- Complex resource planning and budgeting
- AI features that are not necessary for the core workflow
4. Roles and Permissions
Authorization must be enforced by the backend for every protected
operation. Hiding a button in the frontend is not authorization.

  Capability                   Owner                    Admin                             Member
  View workspace                 Yes                      Yes                                Yes
Edit workspace settings        Yes        Yes, if permitted                                 No
Invite members                 Yes                      Yes                                 No
Change member roles            Yes   Limited / policy-based                                 No
Remove members                 Yes   Limited / policy-based                                 No
Create projects                Yes                      Yes                    Yes, if allowed
Edit project details           Yes                      Yes                Project permissions
Delete/archive project         Yes        Yes, if permitted                                 No
View permitted projects        Yes                      Yes                                Yes
Create and edit tasks          Yes                      Yes         Yes, in permitted projects
Assign tasks                   Yes                      Yes   According to project permissions
Comment on tasks               Yes                      Yes         Yes, in permitted projects
View workspace analytics       Yes                      Yes                 Limited / own work

Role definitions
- Owner: Owns the workspace and has full administrative control.
- Admin: Helps manage workspace members, projects, and settings.
- Member: Collaborates on projects and tasks within granted
  access.
The product must prevent removal or demotion of the last workspace
owner. Ownership transfer should be an explicit, validated operation.
5. Functional Requirements
Priority definitions:
- P0: Must-have for MVP.
- P1: Important enhancement after MVP.
- P2: Optional / future enhancement.
5.1 Authentication and account management
FR-AUTH-01 (P0): A visitor can register using name, email, and
password.

FR-AUTH-02 (P0): A registered user can log in and log out.

FR-AUTH-03 (P0): Invalid credentials produce a safe, understandable
error.

FR-AUTH-04 (P0): Protected pages and APIs require an authenticated
user.

FR-AUTH-05 (P0): A user can view and update their profile.

FR-AUTH-06 (P0): Passwords are securely hashed on the server and
never stored or logged in plain text.

FR-AUTH-07 (P1): Users can request a password reset through a
time-limited, single-use token.

FR-AUTH-08 (P1): Email verification is supported before sensitive
account actions.

FR-AUTH-09 (P0): Session expiry and refresh behavior are handled
safely. Refresh tokens must be revocable and stored using an appropriate
secure strategy.
5.2 Workspace management
FR-WS-01 (P0): An authenticated user can create a workspace.

FR-WS-02 (P0): The creator becomes the workspace owner.

FR-WS-03 (P0): A user can switch between workspaces they belong to.

FR-WS-04 (P0): Authorized users can update workspace name and
description.

FR-WS-05 (P0): Owners and authorized admins can invite users by
email.

FR-WS-06 (P0): Invitations have a secure, unique, expiring token and
a pending/accepted/expired/revoked state.

FR-WS-07 (P0): An invited user can accept an invitation after
authentication.

FR-WS-08 (P0): Authorized users can change member roles and remove
members, subject to owner-protection rules.

FR-WS-09 (P0): Users cannot access a workspace or its data unless
they are members or have explicit access.
5.3 Project management
FR-PROJ-01 (P0): Authorized users can create a project with a name
and optional description.

FR-PROJ-02 (P0): A project belongs to exactly one workspace.

FR-PROJ-03 (P0): Authorized users can edit project details.

FR-PROJ-04 (P0): Authorized users can archive a project. Permanent
deletion should require confirmation and appropriate authorization.

FR-PROJ-05 (P0): Users can view projects available to them.

FR-PROJ-06 (P0): Authorized users can add or remove project members.

FR-PROJ-07 (P0): A project can have a target start date and due
date.

FR-PROJ-08 (P0): Project progress is calculated from task data using
a documented rule.

FR-PROJ-09 (P1): Projects can have a cover image or color.
5.4 Task management
FR-TASK-01 (P0): Authorized users can create a task within a
project.

FR-TASK-02 (P0): A task has a title, optional description, status,
priority, and optional due date.

FR-TASK-03 (P0): A task can be assigned to one or more eligible
project members.

FR-TASK-04 (P0): Users with permission can edit and delete tasks.

FR-TASK-05 (P0): Users can update task status.

FR-TASK-06 (P0): Users can view tasks assigned to them in My Tasks.

FR-TASK-07 (P0): Tasks can be filtered by status, priority,
assignee, and due date.

FR-TASK-08 (P0): Task lists support predictable sorting and
pagination or incremental loading.

FR-TASK-09 (P0): A task detail view shows its fields, assignees,
comments, and activity.

FR-TASK-10 (P1): Tasks support subtasks, labels, and file
attachments.

FR-TASK-11 (P1): Users can view an activity history of important
task changes.

FR-TASK-12 (P0): The backend validates that assignees belong to the
relevant workspace and project access rules.
5.5 Kanban board
FR-KAN-01 (P0): Each project has a board with default columns: To
Do, In Progress, In Review, and Completed.

FR-KAN-02 (P0): Users can move tasks between columns using
drag-and-drop.

FR-KAN-03 (P0): Users can reorder tasks within a column.

FR-KAN-04 (P0): A successful move persists status and ordering on
the server.

FR-KAN-05 (P0): The interface responds immediately using an
optimistic update where appropriate.

FR-KAN-06 (P0): If persistence fails, the UI restores the last
confirmed state and informs the user.

FR-KAN-07 (P0): Board actions are also accessible without
drag-and-drop, such as through a task status menu.

FR-KAN-08 (P1): Authorized users can create and reorder custom
columns.
5.6 Comments and activity
FR-COM-01 (P0): Project members with task access can add comments to
a task.

FR-COM-02 (P0): Comments show author and creation time.

FR-COM-03 (P0): Users can edit or delete their own comments, subject
to moderation rules.

FR-COM-04 (P0): Authorized admins can moderate comments when
required.

FR-COM-05 (P0): Important events such as task creation, assignment,
status change, and due-date change are recorded in activity history.

FR-COM-06 (P1): Users can mention workspace members in comments.

FR-COM-07 (P1): Comments and activity can update live without a
manual refresh.
5.7 Notifications
FR-NOT-01 (P0): Users receive an in-app notification when assigned
to a task.

FR-NOT-02 (P0): Users receive an in-app notification when mentioned
in a comment, once mentions are supported.

FR-NOT-03 (P0): Users can mark a notification as read or unread.

FR-NOT-04 (P0): Notifications link to the relevant project or task
when the user has permission to access it.

FR-NOT-05 (P1): Notifications update in real time.

FR-NOT-06 (P1): Users can configure notification preferences.

FR-NOT-07 (P1): Deadline reminders are generated by a reliable
scheduled server process, not only by an open browser tab.
5.8 Search and filtering
FR-SEARCH-01 (P0): Users can search accessible projects and tasks.

FR-SEARCH-02 (P0): Search results respect workspace membership and
project permissions.

FR-SEARCH-03 (P0): Users can filter tasks by status, priority,
assignee, and due date.

FR-SEARCH-04 (P0): Users can sort tasks by due date, priority,
creation date, and title.

FR-SEARCH-05 (P1): A global command palette supports quick
navigation and search.
5.9 Dashboard and analytics
FR-DASH-01 (P0): The dashboard shows projects accessible to the
current user.

FR-DASH-02 (P0): The dashboard shows the user's assigned open tasks
and upcoming deadlines.

FR-DASH-03 (P0): Authorized users can see workspace or project
totals for open, completed, and overdue tasks.

FR-DASH-04 (P0): Project progress uses a consistent, documented
calculation.

FR-DASH-05 (P1): Analytics include completion trends and team
workload distribution.

FR-DASH-06 (P1): Users can select a date range for analytics.

FR-DASH-07 (P2): Reports can be exported as CSV or PDF.
5.10 Calendar
FR-CAL-01 (P1): Users can view tasks with due dates on a calendar.

FR-CAL-02 (P1): Users can switch between month and week views.

FR-CAL-03 (P1): Authorized users can reschedule a task from the
calendar.

FR-CAL-04 (P1): Calendar actions respect task permissions and update
the task record.
5.11 Settings and preferences
FR-SET-01 (P0): Users can update their profile details.

FR-SET-02 (P0): Workspace owners/admins can update workspace
settings according to permissions.

FR-SET-03 (P1): Users can choose light or dark appearance.

FR-SET-04 (P1): Users can manage notification preferences.
6. Key User Journeys
Journey A: New user creates a workspace and project
1. Visitor opens the application.
2. Visitor registers and verifies their account if verification is
   enabled.
3. User logs in.
4. User creates a workspace.
5. User lands on the workspace dashboard.
6. User creates a project.
7. User adds project members or invites teammates.
8. User creates the first task.
Expected outcome: The user has a usable workspace containing a
project and at least one task.
Journey B: Member completes an assigned task
1. Member logs in.
2. Member opens My Tasks.
3. Member filters tasks by due date or priority.
4. Member opens a task.
5. Member reviews the description and comments.
6. Member updates the status.
7. Member adds a comment if needed.
8. The task's activity history reflects the change.
Expected outcome: Task status and activity are saved and visible to
authorized project members.
Journey C: Team lead manages a project board
1. Team lead opens a project.
2. Team lead views the Kanban board.
3. Team lead creates or assigns a task.
4. Team lead moves a task to another status.
5. The board updates immediately.
6. The server confirms the change.
7. If the server rejects the change, the board restores the previous
   state and displays an error.
Expected outcome: Board state remains consistent with persisted task
data.
Journey D: Workspace owner invites a teammate
1. Owner opens workspace member settings.
2. Owner enters the teammate's email and selects a role.
3. Server creates an invitation with an expiry.
4. Teammate opens the invitation link and authenticates.
5. Teammate accepts the invitation.
6. Teammate becomes a workspace member with the assigned role.
Expected outcome: The new member can access only resources permitted
by their role and project membership.
7. UX and Design Requirements
7.1 Design direction
FlowForge should feel like a focused, modern SaaS productivity tool. The
interface should be clean and information-dense without feeling crowded.

Suggested visual direction:
- Primary surfaces: charcoal / dark navy, with a polished light theme
  as an enhancement.
- Accent: indigo or electric purple.
- Typography: Inter or a similar readable sans-serif.
- Icons: Lucide.
- Cards and dialogs: consistent corner radius and spacing.
- Motion: restrained transitions that communicate state changes.
- Layout: persistent desktop navigation with a compact mobile
  navigation pattern.
7.2 Main application navigation
- Dashboard
- My Tasks
- Projects
- Calendar (P1)
- Team
- Notifications
- Analytics
- Settings
7.3 Required interface states
Every data-driven screen must account for:
- Initial loading
- Background refetching where relevant
- Empty state with a useful next action
- Error state with retry where appropriate
- Success feedback
- Form validation errors
- Permission-denied state
- Not-found state
- Disabled and submitting states
- Responsive behavior
7.4 Accessibility
- Use semantic HTML and meaningful labels.
- All essential actions must be keyboard accessible.
- Provide visible focus indicators.
- Do not communicate status through color alone.
- Provide accessible names for icon-only controls.
- Respect reduced-motion preferences.
- Ensure dialogs manage focus and support keyboard dismissal where
  appropriate.
- Drag-and-drop must have a non-drag alternative.
8. Non-Functional Requirements
8.1 Security
- Hash passwords with a modern password-hashing algorithm such as
  Argon2id or bcrypt using an appropriate work factor.
- Validate and authorize every protected API request on the server.
- Use secure, HttpOnly, SameSite cookies for refresh-token/session
  handling where supported by the deployment architecture.
- Protect state-changing cookie-authenticated requests against CSRF.
- Never expose secrets in frontend environment variables or source
  control.
- Validate and normalize all input on the server.
- Apply rate limits to authentication and other sensitive endpoints.
- Restrict file types and sizes; verify uploads server-side.
- Prevent users from accessing another workspace's records by guessing
  IDs (IDOR protection).
- Use HTTPS in production.
- Avoid logging passwords, tokens, or sensitive user content.
8.2 Performance
- Lazy-load route-level code where practical.
- Avoid unnecessary component re-renders.
- Paginate large lists.
- Use server-side filtering for large datasets.
- Optimize images and uploaded assets.
- Cache appropriate server data and invalidate it after mutations.
- Keep loading feedback responsive and avoid blocking the whole
  application for local actions.
Initial performance targets for a representative production deployment:
- Main interactive screens should feel responsive on a typical
  broadband connection.
- Aim for good Core Web Vitals, including LCP at or below 2.5 seconds,
  INP at or below 200 ms, and CLS at or below 0.1 at the 75th
  percentile when sufficient real-user data exists.
- Avoid setting hard performance guarantees until hosting and test
  conditions are defined.
8.3 Reliability and data integrity
- Use database transactions for multi-record operations that must
  succeed together.
- Enforce important constraints at the database level.
- Handle duplicate submissions safely for sensitive operations.
- Make board ordering deterministic.
- Ensure failed optimistic updates roll back.
- Record timestamps consistently and display dates in the user's
  chosen/local timezone.
- Provide database backup and recovery procedures for production.
8.4 Compatibility
- Support current stable versions of Chrome, Edge, Firefox, and
  Safari.
- Support common desktop, tablet, and mobile viewport sizes.
- Core task workflows must remain usable on touch devices.
8.5 Maintainability
- Use TypeScript across frontend and backend.
- Keep UI components, feature logic, API clients, and server business
  logic separated.
- Validate request and response boundaries.
- Use consistent naming, linting, formatting, and error handling.
- Document environment variables and local setup.
- Keep database migrations in version control.
9. Technical Architecture Overview
9.1 High-level architecture
- Frontend: React + TypeScript SPA built with Vite.
- Backend: Node.js + Express REST API.
- Database: PostgreSQL.
- ORM: Prisma.
- Authentication: Short-lived access credentials with a secure
  refresh/session strategy.
- Real-time: Socket.IO in a later release; REST remains the source
  of truth for persisted data.
- File storage: Cloudinary or an S3-compatible provider when
  attachments are introduced.
- Deployment: Frontend and API deployed separately or through a
  compatible hosting setup, with managed PostgreSQL.
9.2 Frontend architecture
Organize code by feature rather than placing all application logic in
generic folders.

Suggested feature areas:
- auth
- workspace
- projects
- tasks
- kanban
- comments
- notifications
- analytics
- settings
Shared UI components should remain independent of business-specific
feature logic.

State management guidelines
- Redux Toolkit: shared client/UI state such as active workspace,
  navigation state, and cross-feature client state where justified.
- TanStack Query: remote server data, caching, mutations, refetching,
  and invalidation.
- Local component state: temporary UI state such as open dialogs and
  form input.
- URL state: shareable filters, sorting, pagination, and selected
  project context where appropriate.
Avoid storing the same server data independently in Redux and TanStack
Query.
9.3 Backend architecture
Use a layered structure:
- Routes: URL mapping and middleware composition
- Controllers: HTTP request/response handling
- Services: business rules and transactions
- Validators: request validation
- Middleware: authentication, authorization, rate limiting, and error
  handling
- Database layer: Prisma queries and transactions
- Socket layer: later real-time events
9.4 Data model --- initial entities
The initial relational model should include:

  Entity            Purpose
  User              Account and profile
Workspace         Team workspace
WorkspaceMember   User-workspace relationship and role
Invitation        Workspace invitation lifecycle
Project           Project details and workspace relationship
ProjectMember     Project access and membership
Task              Task details, status, priority, and dates
TaskAssignee      Task-user assignment relationship
Comment           Task discussion
Activity          Audit-like record of important user actions
Notification      User notification and read state
RefreshSession    Revocable user sessions

Later entities may include TaskLabel, TaskLabelAssignment, Subtask,
Attachment, CustomColumn, and TimeEntry.
9.5 Data integrity rules
- A project must belong to a workspace.
- A project member must have valid access to the parent workspace.
- A task must belong to a project.
- A task assignee must be eligible to access the task's project.
- Comments must reference an existing task and an authorized author.
- Notifications must reference a valid recipient.
- Deleting or archiving parent records must follow explicit
  cascade/retention rules.
- Workspace and project queries must always include the relevant
  authorization scope.
10. API Surface --- Initial Proposal
All endpoints are versioned under /api/v1. Exact request/response
schemas will be documented during implementation.
Authentication
- POST /auth/register
- POST /auth/login
- POST /auth/logout
- POST /auth/refresh
- POST /auth/forgot-password (P1)
- POST /auth/reset-password (P1)
- GET /users/me
- PATCH /users/me
Workspaces and members
- GET /workspaces
- POST /workspaces
- GET /workspaces/:workspaceId
- PATCH /workspaces/:workspaceId
- GET /workspaces/:workspaceId/members
- POST /workspaces/:workspaceId/invitations
- POST /invitations/:token/accept
- PATCH /workspaces/:workspaceId/members/:userId
- DELETE /workspaces/:workspaceId/members/:userId
Projects
- GET /workspaces/:workspaceId/projects
- POST /workspaces/:workspaceId/projects
- GET /projects/:projectId
- PATCH /projects/:projectId
- DELETE /projects/:projectId
- GET /projects/:projectId/members
- POST /projects/:projectId/members
Tasks
- GET /projects/:projectId/tasks
- POST /projects/:projectId/tasks
- GET /tasks/:taskId
- PATCH /tasks/:taskId
- DELETE /tasks/:taskId
- PATCH /tasks/:taskId/position
- GET /users/me/tasks
Comments and notifications
- GET /tasks/:taskId/comments
- POST /tasks/:taskId/comments
- PATCH /comments/:commentId
- DELETE /comments/:commentId
- GET /users/me/notifications
- PATCH /notifications/:notificationId
- PATCH /users/me/notifications/read-all
Dashboard and analytics
- GET /workspaces/:workspaceId/dashboard
- GET /projects/:projectId/analytics
API implementation must apply authorization, validation, pagination
limits, and consistent error responses.
11. Testing Strategy
11.1 Unit tests
Test isolated utilities, validation schemas, permission rules, data
transformations, and business logic.
11.2 Component tests
Test important UI behavior:
- Login and registration forms
- Project and task forms
- Task cards and board columns
- Filters and sorting controls
- Dialogs and confirmation flows
- Loading, empty, and error states
11.3 API integration tests
Test:
- Authentication and session behavior
- Workspace membership and permissions
- Project and task CRUD
- Task assignment validation
- Comment authorization
- Cross-workspace access prevention
- Board position persistence
11.4 End-to-end tests
Critical journeys:
1. Register, create a workspace, and create a project.
2. Invite a second user and accept the invitation.
3. Create a task and assign it to a member.
4. Move a task across Kanban columns and reload the page.
5. Add a comment and verify it is visible to an authorized member.
6. Confirm a user cannot access another workspace's private data.
11.5 Quality gates
A release candidate should not ship with:
- Failing critical journey tests
- Known authorization bypasses
- Broken core CRUD workflows
- Data loss after board movement
- Unhandled application crashes in primary flows
- Exposed secrets
- Blocking mobile usability issues
12. Delivery Roadmap
The roadmap is milestone-based. Estimates are indicative and depend on
available development time and implementation complexity.
  Phase                 Scope                                     Estimate
  0                     Requirements,                            2--3 days
repository,
architecture,
database design       

  1                     UI foundation, design                    4--5 days
system, layout,
routing               

  2                     Authentication and                       4--5 days
profile               

  3                     Workspace,                               4--5 days
invitations, members,
roles                 

  4                     Projects and task                        6--8 days
management            

  5                     Kanban board and                         4--5 days
persistence           

  6                     Comments, activity,                      4--6 days
collaboration
foundation            

  7                     Notifications and                        4--5 days
search                

  8                     Dashboard and basic                      3--4 days
analytics             
9                     Testing,                                 5--7 days
accessibility,
performance,
deployment,
documentation
Calendar, advanced analytics, real-time presence, attachments,
automation, and AI are follow-on milestones unless explicitly promoted
into the MVP.
Milestone exit criteria
A phase is complete only when:
1. Its functionality is implemented.
2. Its authorization and validation rules are enforced.
3. Loading, empty, success, and error states are handled.
4. Relevant tests pass.
5. The feature is reviewed at desktop and mobile sizes.
6. Documentation is updated where needed.
7. Changes are committed with a clear Git message.
13. Risks and Mitigations
  Risk                                Mitigation
  Scope becomes too large             Protect the MVP boundary and defer
optional features

  Frontend and backend authorization  Define permission rules centrally
drift                               and test them at API level

  Drag-and-drop data becomes          Persist stable ordering and
inconsistent                        implement rollback on failure

  Real-time events become unreliable  Treat database/API state as source
of truth; use events as updates,
not sole storage

  State is duplicated across          Define clear ownership for local,
libraries                           URL, and server state

  Poor performance with large task    Paginate and filter on the server;
lists                               measure before optimizing

  Upload security issues              Defer attachments or validate file
type, size, and access on the
server

  Deployment configuration errors     Maintain separate development and
production environment examples
Feature work delays testing         Add tests as each milestone is
completed
14. Release Acceptance Criteria
The MVP is ready for portfolio demonstration when all of the following
are true:
- A user can register, log in, and securely log out.
- A user can create a workspace and becomes its owner.
- The owner can invite another user and assign a role.
- Workspace and project access are enforced by the backend.
- Authorized users can create and manage projects.
- Authorized users can create, assign, update, filter, and complete
  tasks.
- The Kanban board supports drag-and-drop and persists order/status.
- Failed board updates recover without silently losing data.
- Members can comment on tasks and view important activity.
- In-app notifications work for the defined MVP events.
- Dashboard totals are derived from actual persisted records.
- Primary pages provide loading, empty, and error states.
- Core workflows work on desktop and mobile.
- Critical unit, integration, and end-to-end tests pass.
- The application is deployed with production configuration.
- The repository includes setup instructions, environment variable
  documentation, screenshots, and a live demo URL.
15. Portfolio and Demonstration Requirements
The project should be presented as a working product, not only a code
repository.

Deliverables:
1. Public live application URL.
2. GitHub repository with meaningful commit history.
3. README with product overview, features, stack, setup, and
   screenshots.
4. Architecture diagram.
5. Database relationship diagram.
6. API documentation.
7. Short demonstration video (approximately 2--3 minutes).
8. Demo workspace with sample users, projects, and tasks.
9. Test instructions and known limitations.
Never commit real user data, credentials, API keys, or production
secrets. Provide a safe demo account or guided demo environment.
16. Open Decisions
Resolve these before or during Phase 0:
- Product name and visual identity: FlowForge is the working name.
- Initial deployment provider and database hosting.
- Email provider for invitations and password reset.
- File storage provider if attachments are brought into MVP.
- Whether workspace creation is unrestricted or invitation-only.
- Whether project membership is required in addition to workspace
  membership.
- Exact project progress calculation.
- Task ordering strategy for Kanban columns.
- Session/cookie configuration based on deployment topology.
- Data retention and account deletion policy.
17. Product Principles
1. Clarity over clutter: show the information needed to take the
   next action.
2. Reliable state: persisted data is authoritative; the UI must
   recover from failed updates.
3. Permission by default: users only see and change resources they
   are allowed to access.
4. Responsive by design: core workflows must work across screen
   sizes.
5. Accessible interactions: keyboard and touch alternatives are
   first-class.
6. Incremental delivery: ship a coherent MVP before adding advanced
   features.
7. Maintainable engineering: prefer understandable architecture and
   tested behavior over unnecessary complexity.