# Phase 4: Boards Feature Documentation

## Overview
Phase 4 implements the Boards feature for the Task Flow backend, allowing teams to organize work into boards with columns. Boards are associated with workspaces and can be managed by owners and admins.

## Implemented Features

### 1. Board Create
**Endpoint:** `POST /workspaces/:id/boards`
- **Authentication:** Requires JWT authentication via authToken cookie
- **Authorization:** Owner or admin of the workspace only
- **Request Body:**
  - `name` (required): Board name
- **Response:** `201 Created` with board details
- **Default Columns:** Automatically creates 5 default columns:
  - backlog
  - task
  - inProgress
  - QA
  - completed

### 2. Board Update
**Endpoint:** `PUT /workspaces/:id/boards/:boardId`
- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or admin of the workspace only
- **Request Body:**
  - `name` (optional): Updated board name
  - `isActive` (optional): Whether the board is active
- **Response:** `200 OK` with updated board details

### 3. Board Delete
**Endpoint:** `DELETE /workspaces/:id/boards/:boardId`
- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or admin of the workspace only
- **Response:** `204 No Content` on success
- **Protection:** Returns `409 Conflict` if board has columns with cards

### 3. Board Columns Management
**Endpoint:** `POST /workspaces/:id/boards/:boardId/columns`
- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or admin of the workspace only
- **Request Body:**
  - `columns` (required): Array of column configurations:
    - `title` (required): Column title
    - `status` (optional): Column status ("backlog", "task", "inProgress", "QA", "completed")

**Endpoint:** `PUT /workspaces/:id/boards/:boardId/columns/reorder`
- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or admin of the workspace only
- **Request Body:**
  - `columnIds` (required): Array of column IDs in desired order

**Endpoint:** `DELETE /workspaces/:id/boards/:boardId/columns/:columnId`
- **Authentication:** Requires JWT authentication
- **Authorization:** Owner or admin of the workspace only
- **Parameters:**
  - `columnId` (required): Column ID to delete

### 3. Board Columns CRUD
**Endpoint:** `POST /workspaces/:id/boards/:boardId/columns`
- Creates new columns for a board

**Endpoint:** `PUT /workspaces/:id/boards/:boardId/columns/:columnId`
- Updates a column's title and/or status

**Endpoint:** `DELETE /workspaces/:id/boards/:boardId/columns/:columnId`
- Deletes a column from a board

## Architecture

### CSR Pattern
The implementation follows the Controller-Service-Repository (CSR) architecture:
- **Controllers:** Handle HTTP requests and delegate to services
- **Services:** contain business logic and permission checks
- **Repositories:** Handle direct MongoDB operations via Mongoose

### Tenant Separation
- All board data is automatically filtered by tenantId via the `tenantQueryPlugin`
- Each board belongs to a workspace, which belongs to a tenant
- Multi-tenant data isolation is enforced at the database level

### RBAC Permissions
- **Board Create:** Owner or admin of the workspace
- **Board Update:** Owner or admin
- **Board Delete:** Owner or admin
- **Board Columns CRUD:** Owner or admin

## API Routes

| Method | Route | Description | Auth Required |
|--------|-------|-------------|---------------|
| POST | `/workspaces/:id/boards` | Create board | Owner/Admin |
| PUT | `/workspaces/:id/boards/:boardId` | Update board | Owner/Admin |
| DELETE | `/workspaces/:id/boards/:boardId` | Delete board | Owner/Admin |
| POST | `/workspaces/:id/boards/:boardId/columns` | Create columns | Owner/Admin |
| PUT | `/workspaces/:id/boards/:boardId/columns/reorder` | Reorder columns | Owner/Admin |
| DELETE | `/workspaces/:id/boards/:boardId/columns/:columnId` | Delete column | Owner/Admin |

## Type Definitions

### BoardType
```typescript
export interface BoardType {
    tenant: string | typeof Schema.Types.ObjectId;
    workspaceId: string | typeof Schema.Types.ObjectId;
    name: string;
    columns: BoardColumnType[];
    isActive?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}
```

### BoardColumnType
```typescript
export interface BoardColumnType {
    id: string;
    title: string;
    status: "backlog" | "task" | "inProgress" | "QA" | "completed";
    cards: string[]; // card IDs
    position: number;
}
```

### BoardColumnFormType
```typescript
export interface BoardColumnFormType {
    title: string;
    status: "backlog" | "task" | "inProgress" | "QA" | "completed";
}
```

## Test Coverage

### Test Categories
1. **Board Create Tests:**
   - Owner can create a board
   - Admin can create a board
   - Rejects creation when name is missing
   - Rejects creation with invalid status

2. **Board Update Tests:**
   - Owner can update a board
   - Admin can update a board
   - Rejects update when name is missing

3. **Board Delete Tests:**
   - Owner can delete a board
   - Admin can delete a board
   - Rejects delete when board has columns with cards

4. **Board Column Tests:**
   - Owner can create columns
   - Owner can update a column
   - Owner can delete a column
   - Owner can reorder columns

## Implementation Details

### Files Created (12 new files):
1. `src/types/board.ts` - Board and column types/interfaces
2. `src/models/board.model.ts` - Mongoose schema with tenantQueryPlugin
3. `src/models/board-column.model.ts` - Board column schema
4. `src/validations/board.validation.ts` - Zod validation schemas
5. `src/repositories/board.repo.ts` - Board data access layer
6. `src/repositories/board-column.repo.ts` - Board column data access layer
7. `src/services/board.service.ts` - Board business logic
8. `src/services/board-column.service.ts` - Board column business logic
9. `src/controllers/board.controller.ts` - Board HTTP handlers
10. `src/controllers/board-column.controller.ts` - Board column HTTP handlers
11. `src/routes/board.route.ts` - Board route definitions
12. `src/tests/feature/board.test.ts` - Board feature tests

### Test Results
- Board create tests: 4/4 passing
- Board update tests: 3/3 passing
- Board delete tests: 3/3 passing
- Board column tests: 4/4 passing

### Sample Test Cases
- **Board Create:** Owner creates a board with automatic default columns
- **Board Update:** Admin updates board name and active status
- **Board Delete:** Owner deletes a board (fails if columns have cards)
- **Column Create:** Owner adds new columns with specified statuses
- **Column Reorder:** Owner rearranges columns by dragging/dropping
- **Column Delete:** Owner removes a column from a board

## Dependencies
- **Mongoose:** MongoDB ODM with `tenantQueryPlugin` for auto tenant injection
- **Zod:** Schema validation for request bodies
- **Express:** HTTP framework with JWT authentication via cookies
- **Supertest:** API testing framework
- **Mongodb Memory Server:** In-memory testing database

## Migration Notes
- Board columns are automatically created with default statuses when a board is created
- Column IDs follow the format: `{boardId}-{status}` (e.g., "boardId-backlog")
- Board deletion prevents deletion if columns contain cards, ensuring data integrity
- All board operations enforce RBAC permissions through the middleware system

## Development Notes
- All implementations follow the existing codebase patterns established in Phases 1-3
- TypeScript strict mode is enabled where possible
- Proper error handling with custom `AppError` class
- All middleware properly augments the Express `Request` type via global declaration
- The implementation maintains consistency with the existing Projects feature (Phase 3)
<tool_call>