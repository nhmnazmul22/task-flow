# Workspace System

## Overview

Workspaces are the top-level containers within a tenant. Each tenant can have multiple workspaces, and users can be members of multiple workspaces with different roles.

## Data Model

### Workspace (`workspace.model.ts`)

```typescript
{
  tenant: ObjectId (ref: Tenant, required),
  name: String (required),
  slug: String (required, unique per tenant, lowercase alphanumeric with hyphens),
  owner: ObjectId (ref: User, required),
  timestamps: true
}
```

- Index: `{tenant: 1, slug: 1}` unique
- Auto-populates: `tenant.name`, `owner.fullName/email`

### Workspace Member (`workspaceMember.model.ts`)

```typescript
{
  tenant: ObjectId (ref: Tenant, required),
  workspaceId: ObjectId (ref: Workspace, required),
  userId: ObjectId (ref: User, required),
  role: Enum [owner, admin, project_manager, quality_assurance, developer, member],
  timestamps: true
}
```

- Index: `{workspaceId: 1, userId: 1}` unique
- Auto-populates: `userId.fullName/email`

### Roles Hierarchy

```
OWNER (highest)
  └── Can: everything including delete workspace, manage all members
ADMIN
  └── Can: manage members (add/update/remove), update workspace
PROJECT_MANAGER
  └── Can: manage projects, boards, tasks
QUALITY_ASSURANCE
  └── Can: manage boards, tasks
DEVELOPER
  └── Can: view/manage assigned tasks
MEMBER (lowest)
  └── Can: view workspace, view assigned tasks
```

## API Endpoints

### Workspace CRUD

All require: Authentication + Tenant Context

| Method | Endpoint                 | Description                    | Auth          |
| ------ | ------------------------ | ------------------------------ | ------------- |
| GET    | `/workspaces`            | List all workspaces for tenant | Owner/Member  |
| POST   | `/workspaces/create`     | Create new workspace           | Authenticated |
| PUT    | `/workspaces/update/:id` | Update workspace               | Owner/Admin   |
| DELETE | `/workspaces/delete/:id` | Delete workspace               | Owner         |

### Workspace Members

| Method | Endpoint                                  | Description        | Auth                 |
| ------ | ----------------------------------------- | ------------------ | -------------------- |
| GET    | `/workspaces/members/:id`                 | List all members   | Member               |
| GET    | `/workspaces/member/:id/:memberId`        | Get single member  | Member               |
| POST   | `/workspaces/add-member`                  | Add member         | **Owner/Admin only** |
| PUT    | `/workspaces/update-member/:id/:memberId` | Update member role | **Owner/Admin only** |
| DELETE | `/workspaces/remove-member/:id/:memberId` | Remove member      | **Owner/Admin only** |

## Workspace Creation Flow

### POST /workspaces/create

```json
{
  "name": "My Workspace",
  "slug": "my-workspace" // optional, auto-generated from name
}
```

**Service Flow:**

1. Get `tenantId` from AsyncLocalStorage
2. Generate slug if not provided
3. Create workspace with: `{name, slug, tenant: tenantId, owner: userId}`
4. Create workspace member: `{tenant: tenantId, workspaceId, userId: owner, role: OWNER}`
5. Both in MongoDB transaction

**Response:** `201 Created` with workspace document

## Role-Based Access Control (RBAC)

### Middleware: `workspaceOwnerOrAdminMiddleware`

Applied to: `add-member`, `update-member`, `remove-member`

**Logic:**

1. Extract `workspaceId` from `req.params.id` or `req.body.workspaceId`
2. Verify workspace exists (404 if not)
3. Find requester's membership in workspace
4. If not a member → 403 "User is not a member of this workspace"
5. If role not OWNER or ADMIN → 403 "Only workspace owner or admin can perform this action"
6. Attach `req.workspaceMember` for downstream use

### Permission Matrix

| Action             | Owner | Admin | PM  | QA  | Dev | Member |
| ------------------ | ----- | ----- | --- | --- | --- | ------ |
| Create workspace   | ✓     | ✓\*   | ✗   | ✗   | ✗   | ✗      |
| Update workspace   | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |
| Delete workspace   | ✓     | ✗     | ✗   | ✗   | ✗   | ✗      |
| List members       | ✓     | ✓     | ✓   | ✓   | ✓   | ✓      |
| Add member         | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |
| Update member role | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |
| Remove member      | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |

\*Via tenant ownership

## Service Layer

### WorkspaceService (`services/workspace.service.ts`)

- `getAllWorkspaces()` - Returns all workspaces for tenant
- `createWorkspace(req)` - Creates workspace + owner member
- `updateWorkspace(id, payload)` - Updates name/slug
- `deleteWorkspace(id)` - Deletes workspace

### WorkspaceMemberService (`services/workspace-member.service.ts`)

- `getAllWorkspaceMembers(req)` - Lists members with user populate
- `getWorkspaceMember(req)` - Gets single member
- `addWorkspaceMember(req)` - Adds member (validates no duplicate)
- `updateWorkspaceMember(req)` - Updates role
- `removeWorkspaceMember(req)` - Removes member

## Validation

### Workspace (`validations/workspace.validation.ts`)

```typescript
createWorkspaceSchema: {
  name: string (required, trimmed),
  slug: string (optional, regex: ^[a-z0-9]+(?:-[a-z0-9]+)*$)
}

updateWorkspaceSchema: {
  name: string (optional),
  slug: string (optional, same regex)
}
```

### Workspace Member (`validations/workspace-member.validation.ts`)

```typescript
addWorkspaceMemberSchema: {
  workspaceId: string (required),
  userId: string (required),
  role: enum (optional, defaults to MEMBER)
}

updateWorkspaceMemberSchema: {
  role: enum (required)
}
```

## Routes (`routes/workspace.route.ts`)

```
GET    /workspaces                          → getAllWorkspaces
POST   /workspaces/create                   → createWorkspace
PUT    /workspaces/update/:id               → updateWorkspace
DELETE /workspaces/delete/:id               → deleteWorkspace

GET    /workspaces/members/:id              → getAllWorkspaceMembers
GET    /workspaces/member/:id/:memberId     → getWorkspaceMember
POST   /workspaces/add-member               → addWorkspaceMember (RBAC)
PUT    /workspaces/update-member/:id/:memberId → updateWorkspaceMember (RBAC)
DELETE /workspaces/remove-member/:id/:memberId → removeWorkspaceMember (RBAC)
```

## Error Responses

- `400` - Validation error / Missing workspaceId
- `401` - Unauthorized (no/invalid token)
- `403` - Forbidden (not member / not owner/admin)
- `404` - Workspace/Member not found
- `409` - Conflict (duplicate member / slug)
- `500` - Server error

## Testing

- Unit tests: Model validation, unique constraints
- Integration tests: All CRUD + RBAC scenarios
- Factory: `createNewWorkspace()` auto-creates owner member
- RBAC tests cover all role combinations

## File Structure

```
src/
├── models/
│   ├── workspace.model.ts
│   └── workspaceMember.model.ts
├── controllers/
│   ├── workspace.controller.ts
│   └── workspace-member.controller.ts
├── services/
│   ├── workspace.service.ts
│   └── workspace-member.service.ts
├── repositories/
│   ├── workspace.repo.ts
│   └── workspace-member.repo.ts
├── validations/
│   ├── workspace.validation.ts
│   └── workspace-member.validation.ts
├── routes/
│   └── workspace.route.ts
├── middlewares/
│   └── rbac.middleware.ts
├── types/
│   └── workspace.ts
└── tests/
    ├── feature/workspace/
    └── feature/workspace-member/
```

## Key Implementation Details

### Auto-Create Owner Member

When workspace created, owner automatically becomes member with OWNER role:

```typescript
await createWorkspaceMember(
  {
    tenant: tenantId,
    userId: workspace.owner,
    workspaceId: workspace._id.toString(),
    role: WorkspaceMemberRoleEnum.OWNER,
  },
  session,
);
```

### Slug Generation

```typescript
generateSlug(name) {
  return name.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
```

### Tenant Context in Sessions

Critical: Get tenantId **before** starting session:

```typescript
const tenantId = getTenantId();  // Before session
const session = await mongoose.startSession();
await WorkspaceRepo.createWorkspace({tenant: tenantId, ...}, session);
```

### Member Query Helpers

```typescript
findWorkspaceOrThrow(workspaceId);
findMemberInWorkspaceOrThrow(workspaceId, memberId);
```
