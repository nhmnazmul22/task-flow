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

### Tenant

- Create a tenant (auto-created on user registration)

### Email

- Email verification email
- Password reset email

## Features Left to Complete

### Phase 1: Role-Based Access Control

- Role-based access middleware for workspace routes
- Restrict workspace member add to owner or admin only
- Enforce API access based on user role and permission

### Phase 2: Workspace Member Management

- Workspace member profile update
- Disable/enable workspace member account (owner or admin only)
- Delete workspace member (owner or admin only)

### Phase 3: Projects

- Project create against one workspace (owner or admin only)
- Project members adding (owner or project manager only)
- Project members remove (owner or project manager only)

### Phase 4: Boards

- Board CRUD
- Board columns CRUD (backlogs, task, inProgress, QA, completed)
- Board and columns managed by owner, project manager, and QA

### Phase 5: Tasks

- Task management accessible by owner, admin, project manager, and QA

### Phase 6: Invitations Flow

- Workspace admin or owner send invitations to one or multiple emails
- Role check (owner or admin) before sending invitations
- Validate emails and record invitations in Invitations collection
- Accept invitation route: add acceptance time and create workspace member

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

- Create Board model, types, validation
- Create Board controller, service, repository
- Create Board routes (CRUD)
- Create Board Column model, types, validation
- Create Board Column controller, service, repository
- Create Board Column routes (CRUD, default 5 columns)
- Add tests for board features

### Phase 5 - Tasks

- Create Task model, types, validation
- Create Task controller, service, repository
- Create Task routes
- Add tests for task features

### Phase 6 - Invitations Flow

- Create Invitation controller, service, repository (model already exists)
- Create Invitation routes (send invitations, accept invitation)
- Add role check middleware for owner/admin
- Add tests for invitation flow
