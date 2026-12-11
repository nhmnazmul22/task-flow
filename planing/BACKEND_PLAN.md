# BACKEND PLAN

## Completed Features

### Authentication

- User registration with avatar upload
- User login with JWT httpOnly cookie
- User logout
- Get current user profile
- Email verification (send verification email, verify email)
- Change password (authenticated)
- Password reset (send reset email, reset password via token)

### Workspaces

- List all workspaces
- Create a workspace
- Update a workspace
- Delete a workspace

### Workspace Members

- List all members of a workspace
- Get a single workspace member
- Add a member to a workspace
- Update a workspace member role
- Remove a member from a workspace
- Update own member profile
- Disable and enable a member (owner or admin only)
- Delete a member (owner or admin only)

### Tenant

- Create a tenant (auto-created on user registration)

### Email

- Email verification email
- Password reset email
- Workspace invitation email

### Projects

- Project create against one workspace (owner or admin only)
- Project update and delete (owner or admin only)
- Project members adding (owner, admin, or project manager)
- Project members remove (owner, admin, or project manager)

### Boards

- Board CRUD (create with 5 default columns, list, get, update, delete)
- Board columns CRUD (list, create, update, reorder, delete)
- Boards and columns managed by owner, admin, project manager, and QA
- Board tests

### Tasks

- Task CRUD inside a board (list, create, get, update, delete)
- Move a task between columns while keeping column cards in step
- Tasks managed by owner, admin, project manager, and QA
- Task tests

### Invitations

- Owner or admin sends invitations to one or multiple emails
- Email validation, duplicate skipping, and invitation records
- Invitation email with an expiring token
- Accept invitation route that sets acceptance time and creates a workspace member
- Invitation tests

## Implementation Workflow

### Phase 1 - Role-Based Access Control

- Create role-based access middleware
- Apply middleware to workspace routes that need owner/admin restriction
- Add tests for role-based access

### Phase 2 - Workspace Member Management

- Add controller, service, repository, routes, validation for member profile update
- Add controller, service, repository, routes, validation for member disable/enable
- Add controller, service, repository, routes, validation for member delete
- Add tests for all member management features

### Phase 3 - Projects

- Create Project model, types, validation
- Create Project controller, service, repository
- Create Project routes (create, delete, update, add members, remove members)
- Add tests for project features

### Phase 4 - Boards

Completed: board and board column models, repositories, services, controllers, routes, and tests.

Documentation: `planing/docs/backend/board.md`.

### Phase 5 - Tasks

Completed: task model, types, validation, repository, service, controller, routes, and tests.

Documentation: `planing/docs/backend/task.md`.

### Phase 6 - Invitations Flow

Completed: invitation repository, validation, service, controller, routes, email template, and tests.

Documentation: `planing/docs/backend/invitation.md`.

## Feature Documentation

Each feature is documented in `planing/docs/backend`:

- `architecture.md`
- `auth.md`
- `email.md`
- `tenant.md`
- `workspace.md`
- `workspace-member-management.md`
- `rbac.md`
- `project.md`
- `board.md`
- `task.md`
- `invitation.md`
