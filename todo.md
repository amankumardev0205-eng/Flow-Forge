FlowForge --- Development Roadmap & Task Tracker
Document version: 1.0
Status: In progress --- Phase 2 (Milestone 2.2.5 complete; Phase 2.3 next)
Product: Collaborative project management SaaS
Related documents: PRD.md, tech.md
How to use this file
- Work through phases in order unless a dependency is explicitly
  independent.
- Mark a task complete only after its acceptance criteria are met.
- Keep this file updated in the same pull request as the
  implementation.
- Do not mark a phase complete just because the UI is present;
  persistence, authorization, validation, responsive behavior, and
  relevant tests must also work.
- Keep post-MVP features in the backlog. Do not let them delay a
  usable MVP.
Status legend
- [ ] Not started
- [x] Completed
- \~ In progress
- \(!\) Blocked / decision required
Project-wide definition of done
A feature is complete when:
- [ ] Its user-facing workflow works end to end.
- [ ] Request data is validated on the server.
- [ ] Authentication and authorization are enforced on the server.
- [ ] Database constraints and transactions protect important data.
- [ ] Loading, empty, error, success, and permission states are
  handled where relevant.
- [ ] Responsive behavior is checked on desktop, tablet, and mobile.
- [ ] Keyboard and touch interactions are usable.
- [ ] Relevant unit, component, API integration, and/or E2E tests
  pass.
- [ ] No secrets or real user data are committed.
- [ ] Documentation is updated.
- [ ] Changes are committed with a clear Git message.
Phase 0 --- Requirements, repository, and architecture
Goal: Establish a stable development foundation before building
product features.
0.1 Confirm product and technical decisions
- [x] Confirm FlowForge as the working product name.
- [x] Confirm MVP scope from PRD.md.
- [x] Review tech.md and approve the proposed architecture.
- [x] Confirm pnpm workspaces and monorepo structure.
- [x] Confirm workspace project-access policy:
  - [x] Owner/Admin can view workspace projects.
  - [x] Standard Members require explicit project membership.
- [x] Confirm whether Members can create projects (proposed default:
  yes).
- [x] Confirm project creator is automatically added as a project
  member.
- [x] Confirm multiple task assignees are supported.
- [x] Confirm project progress calculation: completed active tasks /
  total active tasks; zero when there are no tasks.
- [x] Confirm Kanban ordering strategy and server request contract.
- [x] Confirm archive/soft-delete behavior for projects, tasks, and
  comments.
- [x] Confirm access-token and refresh-cookie strategy.
- [x] Select local and production PostgreSQL hosting.
- [x] Select frontend and API deployment providers.
- [x] Select an email provider for invitations; define a safe
  local-development invitation flow.
- [x] Record final decisions in docs/architecture.md.
0.2 Create repository and workspace
- [x] Create the GitHub repository.
- [x] Initialize Git and the default branch.
- [x] Create the monorepo root.
- [x] Add apps/web.
- [x] Add apps/api.
- [x] Add packages/contracts only if shared schemas/types are
  needed.
- [x] Configure pnpm workspace.
- [x] Add root scripts for dev, build, lint, typecheck, test, and
  database tasks.
- [x] Add .gitignore.
- [x] Add .editorconfig.
- [x] Add .env.example.
- [x] Add an initial README with setup placeholders.
0.3 Configure TypeScript and code quality
- [x] Configure strict TypeScript for frontend.
- [x] Configure strict TypeScript for backend.
- [x] Configure ESLint.
- [x] Configure Prettier.
- [x] Add type-check scripts.
- [x] Add lint scripts.
- [x] Verify a clean install from the lockfile.
- [x] Verify frontend and backend start independently.
0.4 Database foundation
- [x] Set up local PostgreSQL.
- [x] Configure DATABASE_URL.
- [x] Install and configure Prisma in the API app.
- [x] Create the initial Prisma schema.
- [x] Configure Prisma client generation.
- [x] Create and run the initial migration.
- [x] Add a database health check.
- [x] Add a development seed script.
- [x] Document reset, migration, and seed commands.
Phase 0 acceptance criteria
- [x] A new developer can follow the README and run the project
  locally.
- [x] Frontend and API start successfully.
- [x] API connects to PostgreSQL.
- [x] Prisma client generates successfully.
- [x] Initial migration succeeds.
- [x] Lint and type-check commands run.
- [x] Architecture decisions are documented.
Phase 1 --- UI foundation and application shell
Goal: Build the responsive visual foundation and navigation before
feature screens.
1.1 Design system
- [x] Define color tokens based on charcoal/dark navy surfaces and
  indigo/electric-purple accents.
- [x] Define typography (Inter or similar).
- [x] Define spacing scale.
- [x] Define border-radius scale.
- [x] Define shadows and elevation.
- [x] Define focus, hover, active, disabled, and error states.
- [x] Configure Tailwind CSS.
- [x] Add Lucide icons.
- [x] Add reduced-motion support.
- [x] Create reusable Button component.
- [x] Create reusable Input and Textarea components.
- [x] Create reusable Select component.
- [x] Create reusable Badge component.
- [x] Create reusable Avatar component.
- [x] Create reusable Card component.
- [x] Create reusable Dialog/Modal component.
- [x] Create reusable Dropdown component.
- [x] Create reusable Tooltip component.
- [x] Create reusable Skeleton component.
- [x] Create reusable EmptyState component.
- [x] Create reusable ErrorState component.
- [x] Create reusable Spinner/Loading component.
- [x] Create toast/notification feedback component.
1.2 Application layout
- [x] Configure React Router.
- [x] Create public route layout.
- [x] Create authenticated application layout.
- [x] Build desktop sidebar.
- [x] Build application header.
- [x] Build workspace switcher UI.
- [x] Build user profile menu.
- [x] Build responsive mobile navigation.
- [x] Add page title and breadcrumb pattern.
- [x] Add not-found page.
- [x] Add generic permission-denied page.
- [x] Add route-level lazy loading.
- [x] Configure TanStack Query provider.
- [x] Configure Redux Toolkit store.
- [x] Add global error boundary.
1.3 Navigation placeholders
- [x] Add Dashboard navigation item.
- [x] Add My Tasks navigation item.
- [x] Add Projects navigation item.
- [x] Add Team navigation item.
- [x] Add Notifications navigation item.
- [x] Add Analytics navigation item.
- [x] Add Settings navigation item.
- [x] Keep Calendar out of the MVP navigation or mark it as a future
  feature.
1.4 Responsive and accessibility foundation
- [x] Verify desktop layout.
- [x] Verify tablet layout.
- [x] Verify mobile layout.
- [x] Ensure all controls have accessible names.
- [x] Ensure visible keyboard focus.
- [x] Ensure dialogs manage focus and support Escape where
  appropriate.
- [x] Ensure status is not communicated by color alone.
- [ ] Verify reduced-motion behavior.
Phase 1 acceptance criteria
- [x] App shell works at desktop, tablet, and mobile sizes.
- [x] Navigation routes resolve correctly.
- [x] Shared components have consistent visual states.
- [x] Keyboard navigation works for the shell.
- [x] No feature-specific business logic is embedded in generic UI
  components.
Phase 2 --- Authentication and user profile
Goal: Implement secure account access and session lifecycle.
2.1 Database and validation
- [x] Add User model.
- [x] Add RefreshSession model.
- [x] Add unique normalized email constraint.
- [x] Add registration Zod schema.
- [x] Add login Zod schema.
- [x] Add profile-update Zod schema.
- [x] Add password policy validation.
- [x] Add tests for validation and email normalization.
2.2 Backend authentication
- [x] Implement password hashing using Argon2id or bcrypt.
- [x] Implement POST /api/v1/auth/register.
- [x] Implement POST /api/v1/auth/login.
- [x] Implement POST /api/v1/auth/logout.
- [x] Implement POST /api/v1/auth/refresh.
- [x] Generate short-lived access credentials.
- [x] Generate cryptographically secure refresh tokens.
- [x] Store only refresh-token hashes.
- [x] Set refresh token in Secure, HttpOnly, SameSite cookie in
  production.
- [x] Implement refresh-token rotation.
- [x] Implement session revocation.
- [x] Implement authentication middleware.
- [x] Implement rate limits for register, login, and refresh.
- [x] Configure explicit CORS origins.
- [x] Configure CSRF protection for cookie-authenticated state
  changes.
- [x] Add safe authentication error responses.
- [x] Ensure passwords and tokens are never logged or returned.
2.3 Frontend authentication
- [ ] Build registration page.
- [ ] Build login page.
- [ ] Build form validation and field-level errors.
- [ ] Build submitting and disabled states.
- [ ] Build authenticated route guard.
- [ ] Build auth state initialization.
- [ ] Implement API client authentication behavior.
- [ ] Implement single in-flight refresh handling.
- [ ] Handle expired access credentials.
- [ ] Handle refresh failure and redirect to login.
- [ ] Implement logout from the profile menu.
- [ ] Prevent authenticated pages from flashing before session
  initialization.
2.4 User profile
- [x] Implement GET /api/v1/users/me.
- [ ] Implement PATCH /api/v1/users/me.
- [ ] Build profile settings page.
- [ ] Allow user to update name.
- [ ] Allow user to update supported profile fields.
- [ ] Display current account email.
- [ ] Add success and error feedback.
2.5 Tests
- [x] Test registration success and duplicate email.
- [x] Test invalid login.
- [x] Test password hash is not exposed.
- [x] Test refresh rotation.
- [x] Test revoked refresh session.
- [x] Test logout.
- [x] Test protected API without authentication.
- [x] Verify PostgreSQL auth persistence, transaction rollback,
  concurrent refresh handling, and HTTP cookie/CSRF lifecycle in
  dedicated test database (Milestone 2.2.5).
- [ ] Test profile ownership.
- [ ] Test frontend auth forms and protected routing.
Phase 2 acceptance criteria
- [ ] User can register, log in, and log out.
- [ ] Passwords are securely hashed.
- [ ] Refresh sessions are revocable and rotated.
- [ ] Protected APIs reject unauthenticated requests.
- [ ] User can view and update their profile.
- [ ] Critical authentication tests pass.
Phase 3 --- Workspace, invitations, and members
Goal: Allow users to create workspaces and securely collaborate with
teammates.
3.1 Database
- [ ] Add Workspace model.
- [ ] Add WorkspaceMember model.
- [ ] Add Invitation model.
- [ ] Add WorkspaceRole enum: OWNER, ADMIN, MEMBER.
- [ ] Add InvitationStatus enum: PENDING, ACCEPTED, EXPIRED, REVOKED.
- [ ] Add unique workspace/user membership constraint.
- [ ] Add invitation token hash and expiry fields.
- [ ] Add indexes for workspace membership and invitation lookup.
3.2 Workspace APIs
- [ ] Implement GET /api/v1/workspaces.
- [ ] Implement POST /api/v1/workspaces.
- [ ] Implement GET /api/v1/workspaces/:workspaceId.
- [ ] Implement PATCH /api/v1/workspaces/:workspaceId.
- [ ] Create workspace and Owner membership in one transaction.
- [ ] Enforce workspace membership on reads.
- [ ] Enforce Owner/Admin policy on settings updates.
3.3 Invitations
- [ ] Implement GET /api/v1/workspaces/:workspaceId/members.
- [ ] Implement POST /api/v1/workspaces/:workspaceId/invitations.
- [ ] Generate secure invitation token.
- [ ] Store only invitation token hash.
- [ ] Set invitation expiry.
- [ ] Implement pending/accepted/expired/revoked transitions.
- [ ] Implement POST /api/v1/invitations/:token/accept.
- [ ] Make invitation acceptance single-use and transactional.
- [ ] Validate authenticated account against invited email policy.
- [ ] Prevent duplicate active memberships.
- [ ] Add local-development invitation link flow.
- [ ] Integrate email delivery only after provider configuration is
  approved.
3.4 Member and role management
- [ ] Implement
  PATCH /api/v1/workspaces/:workspaceId/members/:userId.
- [ ] Implement
  DELETE /api/v1/workspaces/:workspaceId/members/:userId.
- [ ] Enforce role-change policy.
- [ ] Enforce member-removal policy.
- [ ] Prevent removal/demotion of the last Owner.
- [ ] Implement explicit ownership transfer service or defer transfer
  UI while retaining owner-protection.
- [ ] Implement workspace switcher data.
- [ ] Add active workspace state.
3.5 Frontend
- [ ] Build workspace creation flow.
- [ ] Build workspace switcher.
- [ ] Build workspace settings page.
- [ ] Build team/member list.
- [ ] Build invitation dialog.
- [ ] Build role selector.
- [ ] Build pending invitation state.
- [ ] Build invitation acceptance page.
- [ ] Build remove-member confirmation dialog.
- [ ] Display permission-aware actions.
- [ ] Handle users with no workspace.
3.6 Tests
- [ ] Test workspace creation assigns Owner role.
- [ ] Test a user cannot read another workspace.
- [ ] Test invitation creation permissions.
- [ ] Test invitation expiry.
- [ ] Test invitation acceptance and duplicate acceptance.
- [ ] Test role update permissions.
- [ ] Test last-owner protection.
- [ ] Test member removal.
- [ ] Test workspace switching.
Phase 3 acceptance criteria
- [ ] User can create a workspace and becomes its Owner.
- [ ] Owner/authorized Admin can invite a teammate.
- [ ] Invitee can authenticate and accept a valid invitation.
- [ ] Member roles are enforced by the backend.
- [ ] Cross-workspace access is prevented.
- [ ] Last workspace Owner cannot be removed or demoted.
Phase 4 --- Projects and task management
Goal: Implement the core work-management data model and CRUD
workflows.
4.1 Database and relationships
- [ ] Add Project model.
- [ ] Add ProjectMember model.
- [ ] Add Task model.
- [ ] Add TaskAssignee model.
- [ ] Add TaskStatus enum: TODO, IN_PROGRESS, IN_REVIEW, COMPLETED.
- [ ] Add TaskPriority enum: LOW, MEDIUM, HIGH, URGENT.
- [ ] Add project-to-workspace relationship.
- [ ] Add task-to-project relationship.
- [ ] Add task-to-assignee relationship.
- [ ] Add uniqueness constraints for project membership and task
  assignment.
- [ ] Add indexes for project, status, due date, priority, and task
  ordering.
- [ ] Create and apply Prisma migration.
4.2 Project backend
- [ ] Implement GET /api/v1/workspaces/:workspaceId/projects.
- [ ] Implement POST /api/v1/workspaces/:workspaceId/projects.
- [ ] Implement GET /api/v1/projects/:projectId.
- [ ] Implement PATCH /api/v1/projects/:projectId.
- [ ] Implement DELETE /api/v1/projects/:projectId as archive by
  default.
- [ ] Implement GET /api/v1/projects/:projectId/members.
- [ ] Implement POST /api/v1/projects/:projectId/members.
- [ ] Implement DELETE /api/v1/projects/:projectId/members/:userId.
- [ ] Automatically add project creator as a project member.
- [ ] Validate project membership against parent workspace membership.
- [ ] Enforce workspace role and project access policy.
- [ ] Validate project start and due date range.
- [ ] Implement project progress calculation.
4.3 Project frontend
- [ ] Build Projects list page.
- [ ] Build project card.
- [ ] Build create project dialog/page.
- [ ] Build edit project dialog/page.
- [ ] Build project overview page.
- [ ] Build project member management UI.
- [ ] Build archive confirmation.
- [ ] Display project start and due dates.
- [ ] Display project progress.
- [ ] Add loading, empty, error, and permission states.
4.4 Task backend
- [ ] Implement GET /api/v1/projects/:projectId/tasks.
- [ ] Implement POST /api/v1/projects/:projectId/tasks.
- [ ] Implement GET /api/v1/tasks/:taskId.
- [ ] Implement PATCH /api/v1/tasks/:taskId.
- [ ] Implement DELETE /api/v1/tasks/:taskId according to the
  confirmed retention policy.
- [ ] Implement GET /api/v1/users/me/tasks.
- [ ] Validate title and description.
- [ ] Validate status and priority.
- [ ] Validate due date.
- [ ] Validate all assignees belong to the project.
- [ ] Support multiple eligible assignees.
- [ ] Add server-side filters for status, priority, assignee, and due
  date.
- [ ] Add allowlisted sorting by due date, priority, creation date,
  and title.
- [ ] Add bounded pagination.
- [ ] Ensure task queries are scoped to authorized projects.
4.5 Task frontend
- [ ] Build task list/table view.
- [ ] Build task card.
- [ ] Build task creation form.
- [ ] Build task edit form.
- [ ] Build task detail view.
- [ ] Build assignee picker.
- [ ] Build priority selector.
- [ ] Build status selector.
- [ ] Build due-date picker.
- [ ] Build task filters.
- [ ] Build task sorting.
- [ ] Build pagination or incremental loading.
- [ ] Build My Tasks page.
- [ ] Add task completion interaction.
- [ ] Add confirmation for destructive actions.
- [ ] Keep filter/sort/page state in URL where appropriate.
- [ ] Add loading, empty, error, and permission states.
4.6 Tests
- [ ] Test project CRUD and archive behavior.
- [ ] Test project access for Owner/Admin.
- [ ] Test project access for Member.
- [ ] Test project membership rules.
- [ ] Test task CRUD.
- [ ] Test task assignment eligibility.
- [ ] Test task filters and sorting.
- [ ] Test pagination limits.
- [ ] Test My Tasks only returns tasks assigned to current user.
- [ ] Test project progress calculation.
- [ ] Test cross-workspace and cross-project IDOR protection.
Phase 4 acceptance criteria
- [ ] Authorized users can create and manage projects.
- [ ] Projects belong to exactly one workspace.
- [ ] Tasks can be created, assigned, edited, filtered, sorted, and
  completed.
- [ ] Only eligible project members can be assigned.
- [ ] My Tasks displays the current user's assigned tasks.
- [ ] Project progress matches persisted task data.
Phase 5 --- Kanban board and persistence
Goal: Deliver a reliable, accessible Kanban board with
server-persisted status and order.
5.1 Backend ordering
- [ ] Finalize board response structure.
- [ ] Ensure tasks have a server-managed position within their status
  column.
- [ ] Implement PATCH /api/v1/tasks/:taskId/position.
- [ ] Accept destination status and stable insertion reference.
- [ ] Validate source task and destination project scope.
- [ ] Validate destination status.
- [ ] Calculate new position on the server.
- [ ] Rebalance positions when needed.
- [ ] Use a transaction for status/order changes.
- [ ] Record status-change activity.
- [ ] Return canonical updated board/task data.
- [ ] Handle concurrent/stale move conflicts safely.
5.2 Frontend board
- [ ] Build project Kanban board page.
- [ ] Build default columns: To Do, In Progress, In Review, Completed.
- [ ] Build task cards for board columns.
- [ ] Add task counts per column.
- [ ] Integrate dnd-kit.
- [ ] Support moving tasks between columns.
- [ ] Support reordering within a column.
- [ ] Support keyboard drag interactions.
- [ ] Support touch interactions.
- [ ] Add a status-menu alternative to drag-and-drop.
- [ ] Implement optimistic board updates.
- [ ] Preserve a snapshot of last confirmed state.
- [ ] Roll back UI state if the server rejects a move.
- [ ] Display a clear error after rollback.
- [ ] Prevent conflicting duplicate move submissions.
- [ ] Reconcile client state with server response.
5.3 Tests
- [ ] Test task move between columns.
- [ ] Test reorder within a column.
- [ ] Test persisted order after reload.
- [ ] Test invalid destination status.
- [ ] Test unauthorized move.
- [ ] Test rollback after API failure.
- [ ] Test concurrent/stale move handling.
- [ ] Test keyboard status change alternative.
- [ ] Test board at mobile viewport sizes.
Phase 5 acceptance criteria
- [ ] Every project has the four default Kanban columns.
- [ ] Users can move and reorder tasks.
- [ ] Status and order persist after reload.
- [ ] Failed updates restore the last confirmed state.
- [ ] Board remains usable without drag-and-drop.
Phase 6 --- Comments and activity history
Goal: Give team members a reliable discussion and change-history
trail.
6.1 Database
- [ ] Add Comment model.
- [ ] Add Activity model.
- [ ] Add activity event enum/types.
- [ ] Add indexes for task activity and comment queries.
- [ ] Define comment deletion/retention behavior.
- [ ] Define activity payload shape and allowed fields.
6.2 Backend
- [ ] Implement GET /api/v1/tasks/:taskId/comments.
- [ ] Implement POST /api/v1/tasks/:taskId/comments.
- [ ] Implement PATCH /api/v1/comments/:commentId.
- [ ] Implement DELETE /api/v1/comments/:commentId.
- [ ] Implement GET /api/v1/tasks/:taskId/activity.
- [ ] Validate comment body and maximum length.
- [ ] Allow users to edit/delete their own comments.
- [ ] Enforce admin moderation policy.
- [ ] Record task creation activity.
- [ ] Record task update activity.
- [ ] Record assignment/unassignment activity.
- [ ] Record status-change activity.
- [ ] Record due-date-change activity.
- [ ] Record comment activity.
- [ ] Use transactions for business changes and their activity
  records.
- [ ] Ensure only authorized project members can read or write
  comments/activity.
6.3 Frontend
- [ ] Add comments section to task detail.
- [ ] Build comment composer.
- [ ] Build comment list.
- [ ] Display author and timestamp.
- [ ] Add edit-own-comment action.
- [ ] Add delete-own-comment action.
- [ ] Add admin moderation actions where allowed.
- [ ] Build activity timeline.
- [ ] Display useful activity descriptions.
- [ ] Add empty, loading, and error states.
6.4 Tests
- [ ] Test comment creation.
- [ ] Test comment editing by author.
- [ ] Test edit denial for another member.
- [ ] Test moderation permissions.
- [ ] Test comment deletion/retention behavior.
- [ ] Test activity records are created for important events.
- [ ] Test activity and comment access isolation.
Phase 6 acceptance criteria
- [ ] Authorized project members can comment on tasks.
- [ ] Comments show author and creation time.
- [ ] Users can manage their own comments according to policy.
- [ ] Important task changes appear in activity history.
- [ ] Unauthorized users cannot read or create comments.
Phase 7 --- Notifications and search
Goal: Make important changes discoverable without requiring users to
inspect every project.
7.1 Notifications backend
- [ ] Add Notification model.
- [ ] Add notification type enum.
- [ ] Add recipient and read-state fields.
- [ ] Implement GET /api/v1/users/me/notifications.
- [ ] Implement PATCH /api/v1/notifications/:notificationId.
- [ ] Implement PATCH /api/v1/users/me/notifications/read-all.
- [ ] Create notification when a user is assigned to a task.
- [ ] Add mention notification only when mention support is
  implemented.
- [ ] Create notifications transactionally with the triggering
  operation where practical.
- [ ] Ensure users can only access their own notifications.
- [ ] Ensure notification links re-check current resource permission.
- [ ] Add pagination.
7.2 Notifications frontend
- [ ] Build notification bell.
- [ ] Display unread count.
- [ ] Build notifications page or panel.
- [ ] Display notification type and timestamp.
- [ ] Add mark-as-read action.
- [ ] Add mark-as-unread action.
- [ ] Add mark-all-as-read action.
- [ ] Link notifications to relevant task/project.
- [ ] Handle deleted or inaccessible linked resources.
- [ ] Add empty, loading, and error states.
7.3 Search and filters
- [ ] Implement accessible project search.
- [ ] Implement accessible task search.
- [ ] Ensure search results respect workspace and project permissions.
- [ ] Add debounced search input.
- [ ] Add server-side search pagination.
- [ ] Add filters for status, priority, assignee, and due date.
- [ ] Add sorting by due date, priority, creation date, and title.
- [ ] Preserve shareable filter state in URL where appropriate.
7.4 Tests
- [ ] Test task assignment creates notification.
- [ ] Test notification recipient isolation.
- [ ] Test read/unread updates.
- [ ] Test read-all behavior.
- [ ] Test notification links respect permissions.
- [ ] Test search does not expose inaccessible projects/tasks.
- [ ] Test filters and sorting with combined parameters.
Phase 7 acceptance criteria
- [ ] Assigned users receive in-app notifications.
- [ ] Users can mark notifications read/unread.
- [ ] Notifications link to permitted resources.
- [ ] Search and filtering return only accessible records.
Phase 8 --- Dashboard and basic analytics
Goal: Give users an accurate summary of projects, tasks, and
deadlines.
8.1 Backend
- [ ] Implement GET /api/v1/workspaces/:workspaceId/dashboard.
- [ ] Implement GET /api/v1/projects/:projectId/analytics.
- [ ] Return projects accessible to the current user.
- [ ] Return current user's assigned open tasks.
- [ ] Return upcoming deadlines.
- [ ] Calculate open task totals.
- [ ] Calculate completed task totals.
- [ ] Calculate overdue task totals.
- [ ] Calculate project progress using the documented rule.
- [ ] Restrict workspace-wide metrics to authorized roles.
- [ ] Ensure analytics use the same status and access rules as task
  queries.
- [ ] Optimize queries and add indexes based on measured needs.
8.2 Frontend
- [ ] Build dashboard overview.
- [ ] Build project summary cards.
- [ ] Build assigned open tasks section.
- [ ] Build upcoming deadlines section.
- [ ] Build open/completed/overdue metric cards.
- [ ] Build project progress indicators.
- [ ] Build role-aware analytics view.
- [ ] Add loading, empty, error, and permission states.
- [ ] Verify dashboard on desktop, tablet, and mobile.
8.3 Tests
- [ ] Test dashboard project visibility.
- [ ] Test assigned open task totals.
- [ ] Test upcoming deadline logic.
- [ ] Test open/completed/overdue calculations.
- [ ] Test role-based analytics access.
- [ ] Reconcile dashboard metrics against seeded task records.
Phase 8 acceptance criteria
- [ ] Dashboard shows accessible projects.
- [ ] Users can see their assigned open tasks and upcoming deadlines.
- [ ] Authorized roles can view workspace/project totals.
- [ ] Dashboard metrics match the underlying database records.
Phase 9 --- Testing, accessibility, performance, deployment, and documentation
Goal: Prepare a reliable production deployment and portfolio
demonstration.
9.1 Automated testing
- [ ] Review unit-test coverage for permission rules.
- [ ] Review validation schema tests.
- [ ] Review frontend component tests.
- [ ] Review API integration tests.
- [ ] Configure Playwright.
- [ ] Add E2E: register, create workspace, create project.
- [ ] Add E2E: invite member and accept invitation.
- [ ] Add E2E: create and assign task.
- [ ] Add E2E: move task and verify persisted order after reload.
- [ ] Add E2E: add comment and verify authorized visibility.
- [ ] Add E2E: deny cross-workspace access.
- [ ] Ensure E2E uses isolated test data.
- [ ] Add CI workflow for lint, type-check, tests, and build.
9.2 Accessibility review
- [ ] Review semantic HTML.
- [ ] Review labels and accessible names.
- [ ] Review keyboard navigation.
- [ ] Review visible focus indicators.
- [ ] Review dialog focus management.
- [ ] Review status indicators that rely on color.
- [ ] Review reduced-motion behavior.
- [ ] Review Kanban keyboard and non-drag alternatives.
- [ ] Test mobile touch interactions.
- [ ] Fix critical accessibility issues.
9.3 Performance and reliability review
- [ ] Review route-level code splitting.
- [ ] Review large-list pagination.
- [ ] Review server-side filtering.
- [ ] Inspect slow database queries.
- [ ] Check for N+1 query patterns.
- [ ] Verify query-cache invalidation after mutations.
- [ ] Verify optimistic update rollback.
- [ ] Add request IDs to structured logs.
- [ ] Verify health/readiness endpoints.
- [ ] Document database backup and restore procedure.
- [ ] Measure Core Web Vitals where deployment supports it.
9.4 Production deployment
- [ ] Create production PostgreSQL database.
- [ ] Configure production API environment variables.
- [ ] Configure production frontend environment variables.
- [ ] Configure HTTPS.
- [ ] Configure explicit CORS origin.
- [ ] Configure cookie domain, Secure, HttpOnly, and SameSite
  settings.
- [ ] Configure secrets in hosting provider, not source control.
- [ ] Run reviewed Prisma migrations.
- [ ] Deploy API.
- [ ] Deploy frontend with SPA fallback routing.
- [ ] Verify health checks.
- [ ] Verify login, refresh, and logout in production.
- [ ] Verify workspace and project authorization.
- [ ] Verify task CRUD and Kanban persistence.
- [ ] Verify invitation flow.
- [ ] Run production smoke tests.
- [ ] Verify database backups.
9.5 Documentation and portfolio
- [ ] Complete README product overview.
- [ ] Document features and MVP limitations.
- [ ] Document technology stack.
- [ ] Document local setup.
- [ ] Document environment variables.
- [ ] Document migrations and seed commands.
- [ ] Add architecture diagram.
- [ ] Add database ER diagram.
- [ ] Publish OpenAPI/API documentation.
- [ ] Add screenshots of key screens.
- [ ] Create safe demo workspace and synthetic sample data.
- [ ] Prepare safe demo account or guided demo instructions.
- [ ] Record 2--3 minute demonstration video.
- [ ] Add live application URL.
- [ ] Add GitHub repository URL.
- [ ] Document known limitations and future roadmap.
Phase 9 acceptance criteria
- [ ] All critical E2E journeys pass.
- [ ] No known authorization bypass exists.
- [ ] No critical data-loss issue exists.
- [ ] Core workflows work on desktop and mobile.
- [ ] Production application is deployed over HTTPS.
- [ ] Documentation and demo materials are complete.
- [ ] No production secrets or real user data are present in Git.
Post-MVP backlog
Do not start these until the MVP acceptance criteria are met and the
core release is stable.
Collaboration and workflow
- [ ] Socket.IO live collaboration updates.
- [ ] Online presence.
- [ ] Typing indicators.
- [ ] Live comment/activity updates.
- [ ] Custom Kanban columns.
- [ ] Custom workflows.
- [ ] Task subtasks.
- [ ] Task labels.
- [ ] File attachments.
- [ ] @mentions.
- [ ] Guest roles and granular permissions.
Planning and reporting
- [ ] Calendar month view.
- [ ] Calendar week view.
- [ ] Calendar day view.
- [ ] Reschedule tasks from calendar.
- [ ] Completion trends.
- [ ] Team workload distribution.
- [ ] Date-range analytics.
- [ ] CSV/PDF report export.
- [ ] Time tracking.
Notifications and preferences
- [ ] Email notifications.
- [ ] Scheduled deadline reminders.
- [ ] Notification preferences.
- [ ] Real-time notification updates.
- [ ] Light/dark theme preferences.
Productivity enhancements
- [ ] Command palette.
- [ ] Extended keyboard shortcuts.
- [ ] Workflow automation.
- [ ] AI task assistant.
Platform enhancements
- [ ] Billing and subscriptions (only if product direction requires
  them).
- [ ] Native mobile applications.
- [ ] Enterprise SSO/SAML.
Release checklist
Use this checklist immediately before calling the MVP complete.
- [ ] Registration, login, refresh, and logout work securely.
- [ ] User can create a workspace and becomes its Owner.
- [ ] Owner can invite a teammate and assign an allowed role.
- [ ] Invitation acceptance works and is single-use.
- [ ] Workspace and project authorization are enforced by the backend.
- [ ] Authorized users can create and manage projects.
- [ ] Authorized users can create, assign, update, filter, and
  complete tasks.
- [ ] My Tasks displays the current user's assigned tasks.
- [ ] Kanban supports drag-and-drop and a non-drag alternative.
- [ ] Kanban status and order persist after reload.
- [ ] Failed board updates restore the last confirmed state.
- [ ] Members can comment on tasks.
- [ ] Important task changes appear in activity history.
- [ ] In-app assignment notifications work.
- [ ] Dashboard totals derive from persisted records.
- [ ] Primary pages handle loading, empty, and error states.
- [ ] Core workflows work on desktop, tablet, and mobile.
- [ ] Critical unit, integration, and E2E tests pass.
- [ ] Production deployment uses secure configuration.
- [ ] README, architecture, database, and API documentation are
  available.
- [ ] Demo data and portfolio materials are ready.
Progress summary
Update this section as work progresses.

  Phase                            Status        Completion date   Notes
  0 --- Foundation                 Completed     2026-12-13        All Phase 0 checks verified; GitHub remote configured
1 --- UI foundation              Completed     2026-12-14        Core Phase 1 implementation and acceptance criteria verified; reduced-motion runtime emulation remains pending.
2 --- Authentication             In progress   ---               Milestones 2.1--2.2.5 & GET /api/v1/users/me complete (91 unit + 14 PostgreSQL integration tests passing); Phase 2.3 frontend auth & 2.4 profile update pending
3 --- Workspace and members      Not started   ---
4 --- Projects and tasks         Not started   ---
5 --- Kanban                     Not started   ---
6 --- Comments and activity      Not started   ---
7 --- Notifications and search   Not started   ---
8 --- Dashboard and analytics    Not started   ---
9 --- Release readiness          Not started   ---               

End of Development Roadmap