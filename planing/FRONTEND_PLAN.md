# Frontend Plan

## Goal

Build the Task Flow frontend on top of the completed backend. The frontend should let a person sign in, manage workspaces, members, projects, boards, columns, tasks, and invitations, using the existing backend routes and rules.

This plan is based on the current frontend and the actual backend implementation in `backend/src`.

## Current Frontend State

- React 19 + Vite + TypeScript + Tailwind 4.
- React Router is already set up with a public home page, auth pages, and a protected `/admin` area.
- Auth service currently uses Supabase (`@supabase/supabase-js`) and only has a register call. This does not match the backend.
- `withAuth` uses a hard-coded `false` value, so protected pages are always redirected to login.
- UI pieces that already exist: `Button`, `Input`, `Toast`, auth layout, root layout, admin layout placeholder.

## Backend Contract The Frontend Must Follow

### API basics

- Base URL comes from `VITE_API_URL` (for example `http://localhost:5000`).
- Auth uses an httpOnly cookie named `authToken`. Every request except public auth actions must send `credentials: "include"`.
- Success response shape is usually:

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

- Error response shape is:

```json
{
  "success": false,
  "message": "...",
  "errors": {}
}
```

- `errors` appears on validation failures (Zod field errors).

### Auth endpoints

| Method | Path                             | Auth     | Body / Query                                                            | Notes                                                                              |
| ------ | -------------------------------- | -------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| POST   | `/auth/register`                 | No       | multipart form: `fullName`, `email`, `password`, optional `avatar` file | Returns user and tenant.                                                           |
| POST   | `/auth/login`                    | No       | `{ email, password }`                                                   | Sets `authToken` cookie.                                                           |
| POST   | `/auth/logout`                   | No       | none                                                                    | Current backend clears cookie name `token` (bug to fix; should clear `authToken`). |
| GET    | `/auth/me`                       | Yes      | none                                                                    | Returns current user profile.                                                      |
| POST   | `/auth/send-verification-email`  | No       | `{ email, name? }`                                                      | Sends verification email.                                                          |
| POST   | `/auth/verify-email?token=...`   | No       | token in query                                                          | Verifies email.                                                                    |
| POST   | `/auth/change-password`          | Yes      | `{ oldPassword, newPassword, confirmNewPassword }`                      |                                                                                    |
| POST   | `/auth/password-reset-mail`      | Optional | `{ email? }`                                                            | Uses logged-in email when available.                                               |
| POST   | `/auth/reset-password?token=...` | No       | `{ newPassword, confirmNewPassword }`                                   |                                                                                    |

### Workspace endpoints

| Method | Path                     | Allowed role                                                                         | Body                             |
| ------ | ------------------------ | ------------------------------------------------------------------------------------ | -------------------------------- |
| GET    | `/workspaces`            | any signed-in user                                                                   | none                             |
| POST   | `/workspaces/create`     | any signed-in user                                                                   | `{ name, slug, description? }`   |
| PUT    | `/workspaces/update/:id` | any signed-in user (service does not enforce owner/admin; add guard later if needed) | `{ name?, slug?, description? }` |
| DELETE | `/workspaces/delete/:id` | any signed-in user (service does not enforce owner/admin; add guard later if needed) | none                             |

### Member endpoints

| Method | Path                                       | Allowed role        | Body                             |
| ------ | ------------------------------------------ | ------------------- | -------------------------------- |
| GET    | `/workspaces/members/:id`                  | signed-in user      | none                             |
| GET    | `/workspaces/member/:id/:memberId`         | signed-in user      | none                             |
| POST   | `/workspaces/add-member`                   | owner/admin         | `{ workspaceId, userId, role? }` |
| PUT    | `/workspaces/update-member/:id/:memberId`  | owner/admin         | `{ role }`                       |
| DELETE | `/workspaces/remove-member/:id/:memberId`  | owner/admin         | none                             |
| PUT    | `/workspaces/member/profile/:id/:memberId` | self or owner/admin | profile fields                   |
| PUT    | `/workspaces/member/disable/:id/:memberId` | owner/admin         | `{ reason? }`                    |
| PUT    | `/workspaces/member/enable/:id/:memberId`  | owner/admin         | none                             |
| DELETE | `/workspaces/member/delete/:id/:memberId`  | owner/admin         | none                             |

### Project endpoints

| Method | Path                                                    | Allowed role                | Body                |
| ------ | ------------------------------------------------------- | --------------------------- | ------------------- |
| POST   | `/workspaces/:id/projects/create`                       | owner/admin                 | `{ name, slug }`    |
| PUT    | `/workspaces/:projectId`                                | owner/admin                 | `{ name?, slug? }`  |
| DELETE | `/workspaces/:projectId`                                | owner/admin                 | `{}` / none         |
| POST   | `/workspaces/:id/projects/:projectId/members`           | owner/admin/project manager | `{ userId, role? }` |
| DELETE | `/workspaces/:id/projects/:projectId/members/:memberId` | owner/admin/project manager | none                |

Note: project routes are a bit inconsistent (`/workspaces/:projectId` for update/delete). The frontend should use a small project API module so this is isolated in one place.

### Board and column endpoints

| Method | Path                                                | Allowed role                   | Body                   |
| ------ | --------------------------------------------------- | ------------------------------ | ---------------------- |
| POST   | `/workspaces/:id/boards`                            | owner/admin/project manager/QA | `{ name }`             |
| GET    | `/workspaces/:id/boards`                            | workspace member               | none                   |
| GET    | `/workspaces/:id/boards/:boardId`                   | workspace member               | none                   |
| PUT    | `/workspaces/:id/boards/:boardId`                   | owner/admin/project manager/QA | `{ name?, isActive? }` |
| DELETE | `/workspaces/:id/boards/:boardId`                   | owner/admin/project manager/QA | none                   |
| GET    | `/workspaces/:id/boards/:boardId/columns`           | workspace member               | none                   |
| POST   | `/workspaces/:id/boards/:boardId/columns`           | owner/admin/project manager/QA | `{ title, status }`    |
| PUT    | `/workspaces/:id/boards/:boardId/columns/reorder`   | owner/admin/project manager/QA | `{ columnIds }`        |
| PUT    | `/workspaces/:id/boards/:boardId/columns/:columnId` | owner/admin/project manager/QA | `{ title?, status? }`  |
| DELETE | `/workspaces/:id/boards/:boardId/columns/:columnId` | owner/admin/project manager/QA | none                   |

### Task endpoints

| Method | Path                                            | Allowed role                   | Body / Query                                                          |
| ------ | ----------------------------------------------- | ------------------------------ | --------------------------------------------------------------------- |
| GET    | `/workspaces/:id/boards/:boardId/tasks`         | owner/admin/project manager/QA | optional `?columnId=`                                                 |
| POST   | `/workspaces/:id/boards/:boardId/tasks`         | owner/admin/project manager/QA | `{ title, columnId, description?, priority?, assignee?, dueDate? }`   |
| GET    | `/workspaces/:id/boards/:boardId/tasks/:taskId` | owner/admin/project manager/QA | none                                                                  |
| PUT    | `/workspaces/:id/boards/:boardId/tasks/:taskId` | owner/admin/project manager/QA | `{ title?, description?, columnId?, priority?, assignee?, dueDate? }` |
| DELETE | `/workspaces/:id/boards/:boardId/tasks/:taskId` | owner/admin/project manager/QA | none                                                                  |

### Invitation endpoints

| Method | Path                             | Allowed role   | Body                          |
| ------ | -------------------------------- | -------------- | ----------------------------- |
| POST   | `/workspaces/:id/invitations`    | owner/admin    | `{ emails: string[], role? }` |
| GET    | `/workspaces/:id/invitations`    | owner/admin    | none                          |
| POST   | `/workspaces/invitations/accept` | signed-in user | `{ token }`                   |

## Frontend Architecture

Keep the structure simple and match the existing folders:

```
frontend/src/
  components/
    common/        shared layout pieces (logo, container)
    layout/        Root/Auth/App layouts
    ui/            Button, Input, Select, Modal, Badge, Toast, Table, EmptyState
    features/      small feature components (workspace card, task card, invite form)
  pages/           route-level screens
  routes/          router definition and guards
  services/        API calls grouped by feature
  hooks/           useAuth, useApi, useWorkspace, small data hooks
  lib/             fetch client, validation helpers, date helpers
  types/           API and domain types
  utils/           role checks and small pure helpers
```

Rules:

- No Supabase for app data. Use the backend.
- One `apiClient` for all requests (base URL, JSON parsing, credentials, error shape).
- Services return typed data and throw/return a single error shape.
- Pages own loading/error/empty states.
- Role checks in UI are only for hiding actions; backend remains the real guard.

## Core Frontend Foundation

### 1. API client

Create `src/lib/apiClient.ts`:

- `request<T>(path, options)` wrapper around `fetch`.
- Always set `credentials: "include"`.
- Set `Content-Type: application/json` when body is plain JSON.
- Support `FormData` (do not set JSON content type for FormData).
- Parse JSON response; on non-2xx throw an `ApiError` with `status`, `message`, `errors`.
- Handle `204 No Content` (return `null`/`undefined`).

### 2. Auth session

Create `src/hooks/useAuth.ts` and `src/providers/AuthProvider.tsx`:

- State: `user`, `status` (`loading | authenticated | anonymous`), `error`.
- On app load call `GET /auth/me`.
- Expose `login`, `register`, `logout`, `refreshUser`.
- Replace hard-coded `withAuth` with a route guard that waits for auth loading, then allows or redirects.

### 3. Types

Add types that mirror backend responses:

- `ApiResponse<T>`, `ApiError`
- `User`, `AuthUser`
- `Workspace`, `WorkspaceMember`, `MemberRole`
- `Project`
- `Board`, `BoardColumn`, `BoardColumnStatus`
- `Task`, `TaskPriority`
- `Invitation`

Keep role/status values as string unions matching backend enums.

### 4. Shared UI

Add only what the features need:

- `Select`
- `Textarea`
- `Modal` / `Drawer`
- `Badge`
- `Avatar`
- `EmptyState`
- `PageHeader`
- `ConfirmDialog`
- `Skeleton` / loading state

## Page Map

| Route                                          | Page               | Purpose                                                        |
| ---------------------------------------------- | ------------------ | -------------------------------------------------------------- |
| `/`                                            | Home               | Marketing landing (already exists).                            |
| `/login`                                       | Login              | Sign in.                                                       |
| `/signup`                                      | Signup             | Create account.                                                |
| `/verify-email`                                | Verify email       | Read token from URL and verify.                                |
| `/forgot-password`                             | Forgot password    | Request reset mail.                                            |
| `/reset-password`                              | Reset password     | Submit new password with token.                                |
| `/invitations/accept`                          | Accept invitation  | Accept invite token after login.                               |
| `/app`                                         | App redirect       | Redirect to first workspace or workspace list.                 |
| `/app/workspaces`                              | Workspaces list    | List/create workspaces.                                        |
| `/app/workspaces/:workspaceId`                 | Workspace overview | Summary, projects shortcut, boards shortcut, members shortcut. |
| `/app/workspaces/:workspaceId/members`         | Members            | List/manage members and invitations.                           |
| `/app/workspaces/:workspaceId/projects`        | Projects           | List/create projects and project members.                      |
| `/app/workspaces/:workspaceId/boards/:boardId` | Board view         | Columns and tasks.                                             |
| `/app/settings/profile`                        | Profile/settings   | Profile, change password, logout.                              |

Use `/app` as the signed-in area (instead of `/admin`) to match the product name. Keep `/admin` as a redirect during migration if needed.

## Phases

### Phase 0 - Foundation (do first)

- Replace Supabase auth service with backend auth service.
- Add `apiClient` with cookie credentials and error handling.
- Add `AuthProvider` and real route guard.
- Add `.env` value: `VITE_API_URL`.
- Fix backend logout cookie name mismatch (`token` vs `authToken`) before wiring frontend logout.
- Add basic app shell (sidebar, top bar, workspace switcher placeholder).

Done when: a user can sign up, log in, refresh the page, stay signed in, and log out.

### Phase 1 - Auth Screens

Pages:

- Login: email/password, submit to `/auth/login`, then load `/auth/me` and go to `/app`.
- Signup: full name, email, password, optional avatar upload (multipart). After signup, show "verify your email" state and offer resend.
- Verify email: read `token` from query string and call `/auth/verify-email`.
- Forgot password: call `/auth/password-reset-mail`.
- Reset password: read token and call `/auth/reset-password`.
- Change password: form inside settings.

Validation:

- Reuse Zod on the client for the same basic rules (email format, min password length, confirm password match).
- Show server field errors under inputs.

Done when: the whole auth flow works against the backend.

### Phase 2 - Workspaces

Service: `workspaceService`

- `list()`, `create(payload)`, `update(id, payload)`, `remove(id)`.

Screens:

- Workspaces list with create modal.
- Workspace card shows name, slug, description.
- Workspace overview page with links to members, projects, boards.
- Edit/delete actions in a simple menu.

Data notes:

- List currently returns all workspaces visible to the request. Show empty state when none.
- After create, navigate to the new workspace overview.

Done when: user can create, open, rename, and delete a workspace.

### Phase 3 - Members And Invitations

Services: `workspaceMemberService`, `invitationService`

Members screen sections:

- Members table: name/email, role, active status, actions.
- Add member form (owner/admin only): user id + role. Keep this as an admin utility because backend expects `userId`.
- Invite by email form (owner/admin only): one or many emails + role.
- Pending invitations list with status (pending/accepted/expired by date).
- Profile edit for own member record.
- Disable/enable/delete actions based on role.

Role UI rules:

- owner/admin: can invite, add, change role, disable, enable, delete.
- member: can view list and edit own profile.

Done when: owner/admin can manage members and send invites; invited user can accept.

### Phase 4 - Projects

Service: `projectService`

Screens:

- Projects list inside workspace.
- Create project modal (`name`, `slug`).
- Project row actions: edit, delete.
- Project members panel: add member by user id, remove member.

Notes:

- Project list endpoint is not present in backend. For the first version, keep project state local to the page after create/update, or add a backend `GET /workspaces/:id/projects` endpoint. Prefer adding the GET endpoint; it keeps the UI simple.
- Handle the route inconsistency in the service layer.

Done when: owner/admin can create/edit/delete projects; owner/admin/project manager can manage project members.

### Phase 5 - Boards And Columns

Services: `boardService`, `boardColumnService`

Screens:

- Boards list inside workspace (or workspace overview section).
- Create board modal (name only; backend creates default columns).
- Board page:
  - header with board name and actions
  - columns rendered in position order
  - add column action
  - rename/delete column actions
  - reorder columns (simple left/right controls first; drag and drop later)

States:

- Empty workspace: prompt to create a board.
- Board with no tasks: show empty column placeholders.
- Delete board/column conflict: show backend message clearly.

Done when: a user can create/open/update/delete boards and manage columns.

### Phase 6 - Tasks

Service: `taskService`

Screens/components:

- Task card in column: title, priority badge, assignee, due date.
- Create task modal (title, column, description, priority, assignee, due date).
- Task details drawer/modal with edit form.
- Move task by changing column (select first; drag and drop later).
- Delete task with confirmation.

Behavior:

- After create/update/delete/move, refresh board tasks (or update local state carefully).
- Filter by column is available in API; board view normally loads all board tasks and groups by `columnId`.

Done when: a user can create, view, edit, move, and delete tasks on a board.

### Phase 7 - Invitation Acceptance And Edge Cases

- Public route `/invitations/accept?token=...`.
- If user is not signed in, store token and redirect to login, then resume acceptance.
- Show clear states: accepted, expired, wrong account, already member.
- Add profile/settings page with change password and logout.

Done when: invite links work end to end.

### Phase 8 - Polish And Quality

- Loading skeletons for lists and board view.
- Empty states for every list.
- Toasts for success/error.
- Confirm dialogs for delete/disable.
- Handle 401 globally by clearing auth state and redirecting to login.
- Handle 403 with a "You do not have access" message.
- Mobile layout for board columns (horizontal scroll).
- Basic accessibility: labels, focus trap in modal, keyboard reachable actions.

## Suggested File Plan

Services:

- `src/lib/apiClient.ts`
- `src/services/auth.service.ts`
- `src/services/workspace.service.ts`
- `src/services/workspaceMember.service.ts`
- `src/services/project.service.ts`
- `src/services/board.service.ts`
- `src/services/boardColumn.service.ts`
- `src/services/task.service.ts`
- `src/services/invitation.service.ts`

Types:

- `src/types/api.ts`
- `src/types/auth.ts`
- `src/types/workspace.ts`
- `src/types/project.ts`
- `src/types/board.ts`
- `src/types/task.ts`
- `src/types/invitation.ts`

Pages:

- `src/pages/Auth/Login.tsx`
- `src/pages/Auth/Signup.tsx`
- `src/pages/Auth/VerifyEmail.tsx`
- `src/pages/Auth/ForgotPassword.tsx`
- `src/pages/Auth/ResetPassword.tsx`
- `src/pages/App/WorkspacesPage.tsx`
- `src/pages/App/WorkspaceOverviewPage.tsx`
- `src/pages/App/MembersPage.tsx`
- `src/pages/App/ProjectsPage.tsx`
- `src/pages/App/BoardPage.tsx`
- `src/pages/App/SettingsPage.tsx`
- `src/pages/Invitation/AcceptInvitationPage.tsx`

## Backend Gaps To Fix While Building Frontend

These are small backend mismatches found during planning:

1. `POST /auth/logout` clears cookie `token`, but login sets `authToken`. Frontend logout will appear broken until this is fixed.
2. There is no `GET /workspaces/:id/projects` endpoint. Project list UI needs it.
3. Project update/delete routes are mounted as `/workspaces/:projectId` while create is `/workspaces/:id/projects/create`. It works, but the API shape is inconsistent.
4. Board/task read routes are currently guarded by board-manager roles in task routes; board reads are member-readable. Confirm intended read access for tasks.
5. Workspace update/delete have no explicit owner/admin RBAC middleware. Confirm intended rule.
6. CORS/cookie settings must allow the Vite dev origin with credentials.

## Build Order (recommended)

1. Phase 0 foundation.
2. Phase 1 auth.
3. Phase 2 workspaces.
4. Phase 5 boards + columns (gives a visible product quickly).
5. Phase 6 tasks.
6. Phase 3 members + invitations.
7. Phase 4 projects.
8. Phase 7 and 8 polish.

This order gives a usable board app early, then adds team management.

## Definition Of Done

- Frontend uses backend APIs only (no Supabase).
- Auth session survives refresh.
- Protected routes redirect correctly.
- All implemented pages handle loading, empty, error, and success states.
- Role-limited actions are hidden/disabled in UI and enforced by backend.
- `npm run lint`, `npm run build` pass in `frontend`.
- Manual smoke test covers: signup, verify, login, create workspace, create board, add/move/delete task, invite member, accept invite, logout.
