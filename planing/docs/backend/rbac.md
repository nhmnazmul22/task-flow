# Role-Based Access Control (RBAC)

## Overview

The RBAC system enforces permissions based on user roles within workspace context. It uses middleware to intercept requests and verify authorization before reaching route handlers.

## Role Hierarchy

### Workspace Roles (High to Low)

```
OWNER > ADMIN > PROJECT_MANAGER > QUALITY_ASSURANCE > DEVELOPER > MEMBER
```

### System Roles (User level)

```
SUPER_ADMIN (if exists) > USER
```

## Implementation

### Core Middleware: `rbac.middleware.ts`

```typescript
const allowedRoles = [
  WorkspaceMemberRoleEnum.OWNER,
  WorkspaceMemberRoleEnum.ADMIN,
];

// Shared helper: validates the workspace and the requester's membership,
// then attaches the membership to the request.
const loadWorkspaceMember = async (req: Request) => {
  const workspaceId = req.params.id ?? req.body?.workspaceId;
  if (!workspaceId) throw new AppError(400, "Workspace id is required");

  const userId = req.authInfo?.userId;
  if (!userId) throw new AppError(401, "User not authenticated");

  const workspace = await WorkspaceRepo.findWorkspaceByQuery({
    _id: workspaceId,
  });
  if (!workspace) throw new AppError(404, "Workspace not found");

  const member = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
    workspaceId,
    userId,
  });
  if (!member)
    throw new AppError(403, "User is not a member of this workspace");

  req.workspaceMember = member;
  return member;
};

export const workspaceOwnerOrAdminMiddleware = async (req, res, next) => {
  const member = await loadWorkspaceMember(req);

  if (!allowedRoles.includes(member.role)) {
    throw new AppError(
      403,
      "Only workspace owner or admin can perform this action",
    );
  }

  next();
};
```

### Board Middlewares

Two additional middlewares reuse the same membership check:

| Middleware                        | Allowed Roles                                    | Used By                        |
| --------------------------------- | ------------------------------------------------ | ------------------------------ |
| `workspaceMemberOnlyMiddleware`   | Any workspace member                             | Board and column reads         |
| `workspaceBoardManagerMiddleware` | OWNER, ADMIN, PROJECT_MANAGER, QUALITY_ASSURANCE | Board, column, and task writes |

### Request Flow with RBAC

```
Request
  → authMiddleware (validates JWT, sets req.authInfo)
  → tenantMiddleware (sets AsyncLocalStorage context)
  → rbacMiddleware (validates workspace membership + role)
  → validationMiddleware (validates body)
  → controller
```

## Applied Routes

| Route                                     | Method | Middleware                        |
| ----------------------------------------- | ------ | --------------------------------- |
| `/workspaces/add-member`                  | POST   | `workspaceOwnerOrAdminMiddleware` |
| `/workspaces/update-member/:id/:memberId` | PUT    | `workspaceOwnerOrAdminMiddleware` |
| `/workspaces/remove-member/:id/:memberId` | DELETE | `workspaceOwnerOrAdminMiddleware` |
| `/workspaces/:id/invitations`             | POST   | `workspaceOwnerOrAdminMiddleware` |
| `/workspaces/:id/invitations`             | GET    | `workspaceOwnerOrAdminMiddleware` |
| `/workspaces/:id/boards`                  | GET    | `workspaceMemberOnlyMiddleware`   |
| `/workspaces/:id/boards`                  | POST   | `workspaceBoardManagerMiddleware` |
| `/workspaces/:id/boards/:boardId`         | GET    | `workspaceMemberOnlyMiddleware`   |
| `/workspaces/:id/boards/:boardId`         | PUT    | `workspaceBoardManagerMiddleware` |
| `/workspaces/:id/boards/:boardId`         | DELETE | `workspaceBoardManagerMiddleware` |
| `/workspaces/:id/boards/:boardId/columns` | GET    | `workspaceMemberOnlyMiddleware`   |
| `/workspaces/:id/boards/:boardId/columns` | POST   | `workspaceBoardManagerMiddleware` |
| `/workspaces/:id/boards/:boardId/tasks`   | \*     | `workspaceBoardManagerMiddleware` |

## Permission Matrix

### Workspace Management

| Action           | OWNER | ADMIN | PM  | QA  | DEV | MEMBER |
| ---------------- | ----- | ----- | --- | --- | --- | ------ |
| Create workspace | ✓     | ✓\*   | ✗   | ✗   | ✗   | ✗      |
| Update workspace | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |
| Delete workspace | ✓     | ✗     | ✗   | ✗   | ✗   | ✗      |
| List workspaces  | ✓     | ✓     | ✓   | ✓   | ✓   | ✓      |

\*Via tenant ownership (tenant owner can create workspaces)

### Member Management

| Action                 | OWNER | ADMIN | PM  | QA  | DEV | MEMBER |
| ---------------------- | ----- | ----- | --- | --- | --- | ------ |
| List members           | ✓     | ✓     | ✓   | ✓   | ✓   | ✓      |
| View member            | ✓     | ✓     | ✓   | ✓   | ✓   | ✓      |
| **Add member**         | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |
| **Update member role** | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |
| **Remove member**      | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |

### Project Management (Phase 3)

| Action                | OWNER | ADMIN | PM  | QA  | DEV | MEMBER |
| --------------------- | ----- | ----- | --- | --- | --- | ------ |
| Create project        | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |
| Add project member    | ✓     | ✓     | ✓   | ✗   | ✗   | ✗      |
| Remove project member | ✓     | ✓     | ✓   | ✗   | ✗   | ✗      |

### Board Management (Phase 4)

| Action                  | OWNER | ADMIN | PM  | QA  | DEV | MEMBER |
| ----------------------- | ----- | ----- | --- | --- | --- | ------ |
| Read boards and columns | ✓     | ✓     | ✓   | ✓   | ✓   | ✓      |
| CRUD boards and columns | ✓     | ✓     | ✓   | ✓   | ✗   | ✗      |

### Task Management (Phase 5)

| Action     | OWNER | ADMIN | PM  | QA  | DEV | MEMBER |
| ---------- | ----- | ----- | --- | --- | --- | ------ |
| CRUD Tasks | ✓     | ✓     | ✓   | ✓   | ✗   | ✗      |

### Invitations (Phase 6)

| Action            | OWNER | ADMIN | PM  | QA  | DEV | MEMBER |
| ----------------- | ----- | ----- | --- | --- | --- | ------ |
| Send invitations  | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      |
| Accept invitation | ✓     | ✓     | ✓   | ✓   | ✓   | ✓      |

## Error Responses

| Code | Message                                                 | Cause                              |
| ---- | ------------------------------------------------------- | ---------------------------------- |
| 400  | "Workspace id is required"                              | Missing workspaceId in params/body |
| 401  | "User not authenticated"                                | No authInfo on request             |
| 403  | "User is not a member of this workspace"                | No membership record               |
| 403  | "Only workspace owner or admin can perform this action" | Role not OWNER/ADMIN               |
| 404  | "Workspace not found"                                   | Workspace doesn't exist            |

## Testing Strategy

### Test File: `tests/feature/workspace-member/rbac.test.ts`

Tests cover all 3 protected endpoints × 6 roles = 18 scenarios + non-member cases:

```typescript
// For each endpoint (add-member, update-member, remove-member):
// 1. Owner can ✓
// 2. Admin can ✓
// 3. Member cannot (403)
// 4. Project Manager cannot (403)
// 5. Quality Assurance cannot (403)
// 6. Developer cannot (403)
// 7. Non-member (404)
```

### Authentication in Tests

Helper creates verified users in same tenant:

```typescript
async function createUserInTenantAndVerify(tenantId, overrides) {
  // Create user with hashed password, isVerified: true
  // Login via API, return {user, authCookie}
}
```

## Extending RBAC

### Adding New Protected Routes

1. Import middleware: `import {workspaceOwnerOrAdminMiddleware} from '@/middlewares/rbac.middleware.js'`
2. Apply to route: `router.post('/endpoint', workspaceOwnerOrAdminMiddleware, validation, controller)`

### Creating New Role Middlewares

```typescript
// For project-level permissions
export const projectManagerOrOwnerMiddleware = async (req, res, next) => {
  const allowedRoles = [
    WorkspaceMemberRoleEnum.OWNER,
    WorkspaceMemberRoleEnum.ADMIN,
    WorkspaceMemberRoleEnum.PROJECT_MANAGER,
  ];
  // ... similar logic
};

// For board-level permissions
export const boardEditorMiddleware = async (req, res, next) => {
  const allowedRoles = [
    WorkspaceMemberRoleEnum.OWNER,
    WorkspaceMemberRoleEnum.ADMIN,
    WorkspaceMemberRoleEnum.PROJECT_MANAGER,
    WorkspaceMemberRoleEnum.QUALITY_ASSURANCE,
  ];
  // ... similar logic
};
```

### Using req.workspaceMember

Downstream controllers can access:

```typescript
export const addWorkspaceMember = async (req) => {
  const requester = req.workspaceMember; // {role, workspaceId, userId, _id}
  // Use for audit logging, etc.
};
```

## File Structure

```
src/
├── middlewares/
│   └── rbac.middleware.ts
├── routes/
│   └── workspace.route.ts (applies middleware)
└── tests/
    └── feature/workspace-member/rbac.test.ts
```

## Best Practices

1. **Fail fast** - Check existence before role
2. **Clear error messages** - Distinguish "not member" vs "insufficient role"
3. **Reuse middleware** - Don't duplicate role checks in controllers
4. **Test all roles** - Matrix coverage for each endpoint
5. **Document permissions** - Keep matrix updated with new features
