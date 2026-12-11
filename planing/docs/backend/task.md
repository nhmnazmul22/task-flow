# Phase 5: Tasks Feature Documentation

## Overview

Phase 5 adds tasks to the Task Flow backend. A task is a single piece of work that lives in a column of a board. The board shows where the work sits in the flow, and the task records what the work is.

Each task belongs to one workspace, one board, and one column. The column decides the stage of the task, so moving a task means moving it to another column.

## Why It Is Needed

- A board only shows empty columns until real work is placed in them.
- A task carries the details that a column cannot: title, description, priority, assignee, and due date.
- Columns keep `cards`, which is the list of task ids in that column. Task create, move, and delete keep that list in step.

## Data Model

### Task

| Field       | Type     | Notes                                               |
| ----------- | -------- | --------------------------------------------------- |
| tenant      | ObjectId | Set automatically from the request context          |
| workspaceId | ObjectId | Workspace that owns the board                        |
| boardId     | ObjectId | Board the task is shown on                          |
| columnId    | ObjectId | Column the task currently sits in                   |
| title       | string   | Required                                            |
| description | string   | Optional                                            |
| status      | string   | Copied from the column status                       |
| priority    | string   | low, medium, high, urgent. Defaults to medium        |
| assignee    | ObjectId | Optional user id                                    |
| dueDate     | Date     | Optional                                            |
| createdBy   | ObjectId | User who created the task                           |
| position    | number   | Order inside the column                             |

An index on `tenant`, `boardId`, `columnId`, and `position` supports listing the tasks of a column in order.

## Implemented Features

### 1. Create Task

**Endpoint:** `POST /workspaces/:id/boards/:boardId/tasks`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Request Body:**
  - `title` (required)
  - `columnId` (required)
  - `description` (optional)
  - `priority` (optional)
  - `assignee` (optional)
  - `dueDate` (optional)
- **Response:** `201 Created` with the task.
- **Side Effect:** The task id is added to the `cards` of its column.
- **Rules:** The column must belong to the board in the path. Otherwise the response is `404 Not Found`.

### 2. List Tasks

**Endpoint:** `GET /workspaces/:id/boards/:boardId/tasks`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Query:** `columnId` is optional and filters the list to one column.
- **Response:** `200 OK` with tasks ordered by position.

### 3. Get Task

**Endpoint:** `GET /workspaces/:id/boards/:boardId/tasks/:taskId`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Response:** `200 OK` with the task.
- **Not Found:** `404 Not Found` when the task is not on this board.

### 4. Update Task

**Endpoint:** `PUT /workspaces/:id/boards/:boardId/tasks/:taskId`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Request Body:** Any of `title`, `description`, `columnId`, `priority`, `assignee`, `dueDate`.
- **Response:** `200 OK` with the updated task.
- **Move:** When `columnId` changes, the task is taken out of the old column, added to the new column, and its `status` and `position` follow the new column.

### 5. Delete Task

**Endpoint:** `DELETE /workspaces/:id/boards/:boardId/tasks/:taskId`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner, admin, project manager, or QA.
- **Response:** `204 No Content`.
- **Side Effect:** The task id is removed from the `cards` of its column.

## How It Is Implemented

| Layer      | File                                |
| ---------- | ----------------------------------- |
| Types      | `src/types/task.ts`                 |
| Model      | `src/models/task.model.ts`          |
| Validation | `src/validations/task.validation.ts`|
| Repository | `src/repositories/task.repo.ts`     |
| Service    | `src/services/task.service.ts`      |
| Controller | `src/controllers/task.controller.ts`|
| Route      | `src/routes/task.route.ts`          |

The task router is nested under the board router:

```
/workspaces/:id/boards/:boardId/tasks
```

It uses `Router({mergeParams: true})` so the workspace and board ids from the parent path are still available inside the task routes.

### Request Flow

1. `authMiddleware` reads the JWT from the cookie and sets `req.authInfo`.
2. `tenantMiddleware` opens the tenant context.
3. `workspaceBoardManagerMiddleware` confirms the requester is owner, admin, project manager, or QA.
4. `validationMiddleware` checks the body with the Zod schema.
5. The controller calls the service and writes the response.
6. The service loads the board, checks that it belongs to the workspace, loads the column, and checks that it belongs to the board.
7. The repository stores the task with the tenant of the request.

### Keeping Columns In Step

A column stores the ids of its tasks in `cards`. Two repository helpers do the work:

- `addCardToColumn` adds a task id to a column.
- `removeCardFromColumn` removes a task id from a column.

Whenever a task is created, moved, or deleted, the service calls the matching helper. This keeps the board view and the task records consistent.

### Tenant Separation

`TaskModel` uses `tenantQueryPlugin`. All reads and updates are filtered by the tenant of the request. New tasks get the tenant from `getTenantId()`.

## Routes

| Method | Route                                                | Description  |
| ------ | ---------------------------------------------------- | ------------ |
| GET    | `/workspaces/:id/boards/:boardId/tasks`              | List tasks   |
| POST   | `/workspaces/:id/boards/:boardId/tasks`              | Create task  |
| GET    | `/workspaces/:id/boards/:boardId/tasks/:taskId`      | Get task     |
| PUT    | `/workspaces/:id/boards/:boardId/tasks/:taskId`      | Update task  |
| DELETE | `/workspaces/:id/boards/:boardId/tasks/:taskId`      | Delete task  |

All routes need a board management role: owner, admin, project manager, or QA.

## Tests

Tests live in `src/tests/feature/task/task.test.ts`.

- Creates a task and adds it to the cards of its column.
- Rejects a task without a title.
- Rejects a task that points at a column of another board.
- Lists all tasks of a board and filters by column.
- Gets a single task.
- Updates a task title and priority.
- Moves a task between columns and keeps both columns in step.
- Deletes a task and removes it from the cards of its column.
- Rejects a plain member from creating a task.
- Allows a QA member and a project manager to create a task.

## Rules To Remember

- A task always belongs to one board and one column.
- The column status is copied onto the task, so the task always matches its column.
- The `cards` list of a column and the tasks of that column must always agree.
- A board cannot be deleted while its columns hold tasks, so work is never lost by accident.
