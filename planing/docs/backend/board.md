# Phase 4: Boards Feature Documentation

## Overview

Phase 4 adds boards and board columns to the Task Flow backend. A board is a place inside a workspace where work is grouped into columns such as backlog, task, in progress, QA, and completed.

Boards make the work of a workspace visible in one place. Columns give that work an order and a stage. Every board belongs to one workspace, and every column belongs to one board.

## Why It Is Needed

- A workspace alone is too broad to show what is being worked on right now.
- Teams need named stages to move work through, instead of a flat list of items.
- Later phases (tasks) need a column to live in and a board to belong to.

## Data Model

Boards and columns are stored in two separate collections. Columns are not embedded inside a board, so a column can be read, moved, or deleted on its own without rewriting the whole board.

### Board

| Field       | Type     | Notes                                        |
| ----------- | -------- | -------------------------------------------- |
| tenant      | ObjectId | Set automatically from the request context   |
| workspaceId | ObjectId | Workspace that owns the board                |
| name        | string   | Must be unique inside the workspace          |
| isActive    | boolean  | Defaults to true                             |
| createdAt / updatedAt | Date | Added by timestamps                        |

A unique index on `tenant`, `workspaceId`, and `name` stops two boards with the same name in one workspace.

### Board Column

| Field    | Type     | Notes                                                   |
| -------- | -------- | ------------------------------------------------------- |
| tenant   | ObjectId | Set automatically from the request context              |
| boardId  | ObjectId | Board that owns the column                              |
| title    | string   | Display name                                            |
| status   | string   | One of backlog, task, inProgress, QA, completed         |
| cards    | string[] | Ids of the tasks currently in this column               |
| position | number   | Order of the column on the board                        |

A unique index on `tenant`, `boardId`, and `status` stops two columns with the same status on one board.

## Implemented Features

### 1. Create Board

**Endpoint:** `POST /workspaces/:id/boards`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Request Body:** `name`
- **Response:** `201 Created` with the board and its default columns.
- **Defaults:** Five columns are created in this order: backlog, task, inProgress, QA, completed.
- **Conflict:** `409 Conflict` when the workspace already has a board with the same name.

### 2. List Boards

**Endpoint:** `GET /workspaces/:id/boards`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Any member of the workspace.
- **Response:** `200 OK` with the boards of the workspace.

### 3. Get One Board

**Endpoint:** `GET /workspaces/:id/boards/:boardId`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Any member of the workspace.
- **Response:** `200 OK` with the board and its columns.
- **Not Found:** `404 Not Found` when the board does not belong to the workspace.

### 4. Update Board

**Endpoint:** `PUT /workspaces/:id/boards/:boardId`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Request Body:** `name` and/or `isActive`.
- **Response:** `200 OK` with the updated board.

### 5. Delete Board

**Endpoint:** `DELETE /workspaces/:id/boards/:boardId`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Response:** `204 No Content`.
- **Protection:** `409 Conflict` when any column of the board still holds cards.
- **Side Effect:** The columns of the board are deleted with it.

### 6. List Columns

**Endpoint:** `GET /workspaces/:id/boards/:boardId/columns`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Any member of the workspace.
- **Response:** `200 OK` with the columns ordered by position.

### 7. Create Column

**Endpoint:** `POST /workspaces/:id/boards/:boardId/columns`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Request Body:** `title`, `status`
- **Response:** `201 Created` with the new column.
- **Position:** Placed after the current last column.
- **Conflict:** `409 Conflict` when the board already has a column with that status.

### 8. Update Column

**Endpoint:** `PUT /workspaces/:id/boards/:boardId/columns/:columnId`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Request Body:** `title` and/or `status`
- **Response:** `200 OK` with the updated column.
- **Conflict:** `409 Conflict` when the new status is already used on the board.

### 9. Reorder Columns

**Endpoint:** `PUT /workspaces/:id/boards/:boardId/columns/reorder`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Request Body:** `columnIds` in the wanted order.
- **Response:** `200 OK` with the columns in their new order.
- **Validation:** `400 Bad Request` when the list is not exactly the set of columns of the board, or when an id appears twice.

### 10. Delete Column

**Endpoint:** `DELETE /workspaces/:id/boards/:boardId/columns/:columnId`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Response:** `204 No Content`.
- **Protection:** `409 Conflict` when the column still holds cards.

## How It Is Implemented

The feature follows the CSR layout used by the rest of the backend.

| Layer      | Board file                            | Column file                            |
| ---------- | ------------------------------------- | -------------------------------------- |
| Types      | `src/types/board.ts`                  | `src/types/board.ts`                   |
| Model      | `src/models/board.model.ts`           | `src/models/board-column.model.ts`     |
| Validation | `src/validations/board.validation.ts` | `src/validations/board.validation.ts`  |
| Repository | `src/repositories/board.repo.ts`      | `src/repositories/board-column.repo.ts`|
| Service    | `src/services/board.service.ts`       | `src/services/board-column.service.ts` |
| Controller | `src/controllers/board.controller.ts` | `src/controllers/board-column.controller.ts` |
| Route      | `src/routes/board.route.ts`           | `src/routes/board-column.route.ts`     |

### Request Flow

1. The request reaches the `boardRouter` mounted under `/workspaces`.
2. `authMiddleware` reads the JWT from the cookie and sets `req.authInfo`.
3. `tenantMiddleware` opens the tenant context used by the data layer.
4. The board middleware confirms the requester is a member, or has a board role.
5. `validationMiddleware` checks the body with the Zod schema.
6. The controller calls the service and writes the response.
7. The service loads the workspace or board, checks rules, and calls the repository.
8. The repository talks to Mongoose. The tenant plugin adds the tenant filter.

### Tenant Separation

Both models use `tenantQueryPlugin`. Every read, update, and delete is filtered by the tenant of the request, and every new document gets the tenant of the request. The code still passes an explicit tenant to `deleteMany` and `bulkWrite`, because those calls do not run the query hooks.

### Column Order

Each column stores its own `position`. Reordering writes the new position of every column in one `bulkWrite`, so a partial order is never saved.

## Routes

| Method | Route                                                     | Description      | Allowed Roles                          |
| ------ | --------------------------------------------------------- | ---------------- | -------------------------------------- |
| POST   | `/workspaces/:id/boards`                                  | Create board     | Owner, Admin, PM, QA                   |
| GET    | `/workspaces/:id/boards`                                  | List boards      | Any workspace member                   |
| GET    | `/workspaces/:id/boards/:boardId`                         | Get board        | Any workspace member                   |
| PUT    | `/workspaces/:id/boards/:boardId`                         | Update board     | Owner, Admin, PM, QA                   |
| DELETE | `/workspaces/:id/boards/:boardId`                         | Delete board     | Owner, Admin, PM, QA                   |
| GET    | `/workspaces/:id/boards/:boardId/columns`                 | List columns     | Any workspace member                   |
| POST   | `/workspaces/:id/boards/:boardId/columns`                 | Create column    | Owner, Admin, PM, QA                   |
| PUT    | `/workspaces/:id/boards/:boardId/columns/reorder`         | Reorder columns  | Owner, Admin, PM, QA                   |
| PUT    | `/workspaces/:id/boards/:boardId/columns/:columnId`       | Update column    | Owner, Admin, PM, QA                   |
| DELETE | `/workspaces/:id/boards/:boardId/columns/:columnId`       | Delete column    | Owner, Admin, PM, QA                   |

## Tests

Tests live in `src/tests/feature/board/board.test.ts` and `src/tests/feature/board/board-column.test.ts`.

### Board Tests

- Creates a board and the five default columns in the right order.
- Rejects a duplicate board name in the same workspace.
- Rejects a board without a name.
- Lists the boards of a workspace.
- Gets one board with its columns.
- Updates a board.
- Deletes an empty board and its columns.
- Rejects deleting a board whose columns hold cards.
- Rejects a plain member from creating a board.
- Allows a project manager and a QA member to create a board.
- Rejects a user who is not a member of the workspace.

### Column Tests

- Lists the default columns with positions 0 to 4.
- Rejects creating a column with a status that already exists.
- Creates a column again after that status was removed.
- Updates a column title.
- Reorders all columns.
- Rejects a reorder that does not include every column.
- Rejects deleting a column that holds cards.
- Deletes an empty column.

## Rules To Remember

- A board always belongs to exactly one workspace.
- A column always belongs to exactly one board.
- Deleting a board does not remove work silently. Cards must be removed first.
- A column status is unique per board, so a board can never have two "inProgress" columns.
- Read routes are open to every workspace member. Write routes need a board management role.
