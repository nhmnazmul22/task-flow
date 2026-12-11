# Phase 6: Invitations Feature Documentation

## Overview

Phase 6 adds the invitation flow to the Task Flow backend. A workspace owner or admin can invite one or many email addresses to join a workspace. The invited person receives an email with a link. When they open the link while signed in with the same email address, they become a member of the workspace.

## Why It Is Needed

- Adding members by user id only works when the admin already knows the account.
- People often need to be invited before they have an account.
- Invitations make the entry point controlled: only an owner or admin can invite, the link is unguessable, and the link expires.

## Data Model

The Invitations collection already existed. This phase uses it and adds the flow around it.

| Field      | Type     | Notes                                          |
| ---------- | -------- | ---------------------------------------------- |
| tenant     | ObjectId | Tenant that owns the invitation                |
| workspace  | ObjectId | Workspace the person is invited to             |
| email      | string   | Lowercased email of the invited person         |
| role       | string   | member or admin. Defaults to member            |
| token      | string   | Random token used in the invitation link       |
| invitedBy  | ObjectId | User who sent the invitation                   |
| expiresAt  | Date     | Set to seven days after sending                |
| acceptedAt | Date     | Null until the invitation is accepted          |

An index on `tenant`, `workspace`, and `email` makes it easy to find the invitations of one workspace. A MongoDB TTL index on `expiresAt` removes old rows.

## Implemented Features

### 1. Send Invitations

**Endpoint:** `POST /workspaces/:id/invitations`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner or admin of the workspace.
- **Request Body:**
  - `emails` (required): one to fifty email addresses
  - `role` (optional): member or admin, defaults to member
- **Response:** `201 Created` with three fields:
  - `created`: how many invitations were made
  - `skipped`: emails that already had a live invitation
  - `invitations`: the new invitation records
- **Email Handling:** Each email is lowercased and duplicates are removed before the invitations are created.
- **Repeat Guard:** An email that already has an invitation that is not accepted and not expired is skipped, not sent twice.

### 2. List Invitations

**Endpoint:** `GET /workspaces/:id/invitations`

- **Authentication:** Requires the authToken cookie.
- **Authorization:** Owner or admin of the workspace.
- **Response:** `200 OK` with the invitations of the workspace, newest first.

### 3. Accept Invitation

**Endpoint:** `POST /workspaces/invitations/accept`

- **Authentication:** Requires the authToken cookie. The signed-in account must match the invited email.
- **Request Body:** `token`
- **Response:** `200 OK` with the invitation and the new workspace member.
- **Checks:**
  - `404 Not Found` when the token is unknown.
  - `409 Conflict` when the invitation was already accepted.
  - `400 Bad Request` when the invitation expired.
  - `403 Forbidden` when the signed-in email is not the invited email.
  - `409 Conflict` when the person is already a member of the workspace.
- **Side Effects:** A workspace member is created with the tenant of the invitation and `acceptedAt` is set on the invitation.

## How It Is Implemented

| Layer      | File                                    |
| ---------- | --------------------------------------- |
| Types      | `src/types/invitation.ts`               |
| Model      | `src/models/invitationModel.ts`         |
| Validation | `src/validations/invitation.validation.ts` |
| Repository | `src/repositories/invitation.repo.ts`   |
| Service    | `src/services/invitation.service.ts`    |
| Controller | `src/controllers/invitation.controller.ts` |
| Route      | `src/routes/invitation.route.ts`        |
| Email      | `src/templates/emails/invitation.ts`    |

The invitation router is mounted under `/workspaces`:

- `POST /workspaces/:id/invitations`
- `GET /workspaces/:id/invitations`
- `POST /workspaces/invitations/accept`

### Request Flow For Sending

1. `authMiddleware` reads the JWT and sets `req.authInfo`.
2. `tenantMiddleware` opens the tenant context.
3. `workspaceOwnerOrAdminMiddleware` confirms the requester is owner or admin.
4. `validationMiddleware` checks the email list and the role.
5. The service loads the workspace, removes duplicate and already pending emails, and creates one invitation per remaining email.
6. An invitation email is sent to each new invitation with the token inside the link.
7. The controller returns the counts and records.

### Request Flow For Accepting

1. `authMiddleware` reads the JWT and sets `req.authInfo`.
2. `validationMiddleware` checks the token.
3. The service finds the invitation by token across tenants. The token is the authority here, because the invited person may belong to another tenant.
4. The service checks that the invitation exists, was not accepted, did not expire, and belongs to the signed-in email.
5. The service switches into the tenant of the invitation.
6. The service confirms the person is not already a member, creates the member, and marks the invitation as accepted.

### Tenant Handling

Sending uses the tenant of the request, so an owner can only invite into their own workspace.

Accepting works across tenants on purpose. The invited person may not yet belong to the workspace tenant. The unguessable token identifies the invitation. The lookup is therefore done on the raw collection, and the rest of the work runs inside the tenant of the invitation.

## Routes

| Method | Route                                  | Description        | Allowed Roles      |
| ------ | -------------------------------------- | ------------------ | ------------------ |
| POST   | `/workspaces/:id/invitations`          | Send invitations   | Owner, Admin       |
| GET    | `/workspaces/:id/invitations`          | List invitations   | Owner, Admin       |
| POST   | `/workspaces/invitations/accept`       | Accept invitation  | Any signed-in user |

## Tests

Tests live in `src/tests/feature/invitations/invitation.test.ts`.

### Sending

- Sends invitations to more than one email.
- Rejects an invalid email address.
- Rejects an empty email list.
- Skips an email that already has a pending invitation.
- Lists the invitations of a workspace.
- Rejects a plain workspace member from sending invitations.

### Accepting

- Accepts an invitation, creates the member, and marks the invitation as accepted.
- Rejects a second accept of the same token.
- Rejects a token that was sent to another email.
- Rejects an unknown token.
- Rejects an expired invitation.
- Rejects accepting when the person is already a member.

## Rules To Remember

- Only an owner or admin can send or list invitations.
- An email can only have one live invitation per workspace at a time.
- An invitation is valid for seven days.
- The signed-in email must match the invited email.
- Accepting an invitation never changes the role of an existing member.
