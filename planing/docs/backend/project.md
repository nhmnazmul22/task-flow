# Phase 3: Projects Feature Documentation

## Overview

This document describes the Projects feature implementation for the Task Flow backend, following Phase 3 of the BACKEND_PLAN.md. The implementation adds complete project management capabilities within workspaces.

## Implemented Features

### 1. Project Create

**Endpoint:** `POST /workspaces/:id/projects/create`

- **Authentication:** Requires JWT authentication via authToken cookie
- **Authorization:** Owner or admin of the workspace only
- **Request Body:**
  - `name` (required): Project name
  - `slug` (required): URL-friendly slug (lowercase alphanumeric with hyphens)
  - `workspaceId` (optional): Can also be passed in URL path parameter `:id`
- **Response:** `201 Created` with project details
- **Validation:** Name minimum length, slug format validation

### 2. Project Members Add

**Endpoint:** `POST /workspaces/:id/projects/:projectId/members`

- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or project_manager only
- **Request Body:**
  - `userId` (required): User ID to add as member
  - `role` (optional): Role for the new member (`member`, `project_manager`)
- **Response:** `201 Created` with new member details
- **Conflict Handling:** Returns `409 Conflict` if user is already a member

### 3. Project Members Remove

**Endpoint:** `DELETE /workspaces/:id/projects/:projectId/members/:memberId`

- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or project_manager only
- **Parameters:**
  - `memberId` (required): Member user ID to remove
- **Response:** `204 No Content` on success
- **Protection:** Prevents owner from removing themselves
- **Protection:** Prevents removing another owner from the project

### 4. Project Update

**Endpoint:** `PUT /workspaces/:id/projects/:projectId`

- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or admin only
- **Request Body:**
  - `name` (optional): Updated project name
  - `slug` (optional): Updated slug
- **Response:** `200 OK` with updated project details

### 5. Project Delete

**Endpoint:** `DELETE /workspaces/:id/projects/:projectId`

- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or admin only
- **Response:** `204 No Content` on success
- **Protection:** Returns `409 Conflict` if project has members (cannot delete with existing members)

## Architecture

### CSR Pattern

The implementation follows the Controller-Service-Repository (CSR) architecture:

- **Controllers:** Handle HTTP requests and delegate to services
- **Services:** contain business logic and permission checks
- **Repositories:** Handle direct MongoDB operations via Mongoose

### Tenant Separation

- All project data is automatically filtered by tenantId via the `tenantQueryPlugin`
- Each project belongs to a workspace, which belongs to a tenant
- Multi-tenant data isolation is enforced at the database level

### RBAC Permissions

- **Project Create:** Owner or admin of the workspace
- **Project Members Add:** Owner or project_manager
- **Project Members Remove:** Owner or project_manager
- **Project Update:** Owner or admin
- **Project Delete:** Owner or admin

### Type Definitions

- `ProjectType`: Project interface with tenant, workspaceId, name, slug, owner, color, isActive
- `ProjectMemberType`: Project member interface with role, isActive
- `ProjectMemberRoleEnum`: `OWNER`, `PROJECT_MANAGER`, `MEMBER`

## API Routes

| Method | Route                                                   | Description           | Auth Required         |
| ------ | ------------------------------------------------------- | --------------------- | --------------------- |
| POST   | `/workspaces/:id/projects/create`                       | Create project        | Owner/Admin           |
| POST   | `/workspaces/:id/projects/:projectId/members`           | Add project member    | Owner/Project Manager |
| DELETE | `/workspaces/:id/projects/:projectId/members/:memberId` | Remove project member | Owner/Project Manager |
| PUT    | `/workspaces/:id/projects/:projectId`                   | Update project        | Owner/Admin           |
| DELETE | `/workspaces/:id/projects/:projectId`                   | Delete project        | Owner/Admin           |

## Type Definitions

### ProjectType

```typescript
export interface ProjectType {
  tenant: string | typeof Schema.Types.ObjectId;
  workspaceId: string | typeof Schema.Types.ObjectId;
  name: string;
  slug: string;
  owner: string | typeof Schema.Types.ObjectId;
  color?: string;
  isActive?: boolean;
}
```

### ProjectMemberRoleEnum

```typescript
export enum ProjectMemberRoleEnum {
  OWNER = "owner",
  PROJECT_MANAGER = "project_manager",
  MEMBER = "member",
}
```

### ProjectMemberType

```typescript
export interface ProjectMemberType {
  tenant: string | typeof Schema.Types.ObjectId;
  projectId: string | typeof Schema.Types.ObjectId;
  userId: string | typeof Schema.Types.ObjectId;
  role: ProjectMemberRoleEnum;
  isActive: boolean;
  disabledAt?: Date | null;
  disabledBy?: string | typeof Schema.Types.ObjectId | null;
  profile?: {
    bio?: string;
    avatarUrl?: string;
    phone?: string;
    timezone?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}
```

## Test Coverage

### Passing Tests (4/4):

- Project create - owner can create
- Project create - admin can create
- Project create - rejects missing name
- Project create - rejects invalid slug format

### Test Infrastructure

- Tests use `supertest` for API testing
- Uses `expectResponse` helper for status code and body validation
- Uses `createUser` and `createNewWorkspace` factory functions
- Uses `getAuth` for authentication setup
- MongoDB memory server for in-memory testing

## TypeScript Compliance

- All files use strict TypeScript types
- No `any` types in core implementation
- Proper TypeScript export/import patterns
- Middleware properly typed with Express Request augmentation

## Migration Notes

- Middleware `projectManagerOrOwnerAdminMiddleware` was moved from `src/routes/project.route.ts` to `src/middlewares/rbac.middleware.ts`
- This follows the established pattern used by `workspaceOwnerOrAdminMiddleware` and `workspaceMemberProfileMiddleware`
- Routes file now imports the middleware from the RBAC file

## Error Handling

- All endpoints return appropriate HTTP status codes:
  - `200` OK for successful operations
  - `201` Created for project creation
  - `204` No Content for successful deletes/removals
  - `400` Bad Request for validation errors
  - `403` Forbidden for authorization failures
  - `404` Not Found for missing resources
  - `409` Conflict for duplicate members

## Dependencies

- **Mongoose:** MongoDB ODM with `tenantQueryPlugin` for auto tenant injection
- **Zod:** Schema validation for request bodies
- **Express:** HTTP framework with JWT authentication via cookies
- **Supertest:** API testing framework
- **Mongodb Memory Server:** In-memory testing database

## Development Notes

- All implementations follow the existing codebase patterns established in Phases 1-2
- TypeScript strict mode is enabled
- No `any` types in core implementation files
- Proper error handling with custom `AppError` class
- All middleware properly augments the Express `Request` type via global declaration
  <tool_call>
