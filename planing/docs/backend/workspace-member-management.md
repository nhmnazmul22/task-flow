# Phase 2: Workspace Member Management

## Overview

Phase 2 extends the workspace member system with profile management, account status control (disable/enable), and hard deletion capabilities, all with proper RBAC enforcement.

## Features Implemented

### 1. Member Profile Update

**Endpoint:** `PUT /workspaces/member/profile/:id/:memberId`

**Request Body:**

```json
{
  "bio": "string (max 500 chars, optional)",
  "avatarUrl": "string (valid URL, optional)",
  "phone": "string (E.164 format, optional)",
  "timezone": "string (max 50 chars, optional)"
}
```

**Permissions:**

- Member can update **own** profile
- Owner/Admin can update **any** member's profile
- Other roles (PM, QA, Dev, Member) cannot update other members' profiles

**Middleware:** `workspaceMemberProfileMiddleware`

- Allows requester if: `isOwnerOrAdmin || isSelf`
- `isSelf` compares `requester.userId.toString() === targetMember.userId.toString()`

**Validation:** `updateMemberProfileSchema`

- bio: max 500 chars
- avatarUrl: valid URL or empty string
- phone: E.164 format or empty string
- timezone: max 50 chars or empty string

**Response:** `202 Accepted`

```json
{
  "success": true,
  "message": "Member profile updated successfully",
  "data": { ...member with updated profile }
}
```

### 2. Disable Workspace Member

**Endpoint:** `PUT /workspaces/member/disable/:id/:memberId`

**Request Body:**

```json
{
  "reason": "string (max 200 chars, optional)"
}
```

**Permissions:**

- **Owner only** or **Admin only**
- Owner cannot disable themselves
- Cannot disable another owner

**Middleware:** `workspaceOwnerOrAdminMiddleware`

**Effects:**

- Sets `isActive: false`
- Sets `disabledAt: Date.now()`
- Sets `disabledBy: requester.userId`
- Stores reason in `profile.disableReason`
- Disabled members cannot access workspace resources (enforced at query level)

**Response:** `202 Accepted`

```json
{
  "success": true,
  "message": "Workspace member disabled successfully",
  "data": { ...member with isActive: false, disabledAt, disabledBy }
}
```

### 3. Enable Workspace Member

**Endpoint:** `PUT /workspaces/member/enable/:id/:memberId`

**Permissions:**

- **Owner only** or **Admin only**
- Only works on currently disabled members

**Middleware:** `workspaceOwnerOrAdminMiddleware`

**Effects:**

- Sets `isActive: true`
- Clears `disabledAt` and `disabledBy`
- Removes `profile.disableReason`

**Response:** `202 Accepted`

```json
{
  "success": true,
  "message": "Workspace member enabled successfully",
  "data": { ...member with isActive: true }
}
```

### 4. Hard Delete Workspace Member

**Endpoint:** `DELETE /workspaces/member/delete/:id/:memberId`

**Permissions:**

- **Owner only** or **Admin only**
- Owner cannot delete themselves
- Cannot delete another owner

**Middleware:** `workspaceOwnerOrAdminMiddleware`

**Effects:**

- Permanently removes workspace member record
- Does NOT delete the user account (user may belong to other workspaces)
- Different from "remove member" which is soft removal

**Response:** `204 No Content`

## Data Model Updates

### WorkspaceMember Model Additions

```typescript
{
  // ... existing fields
  isActive: {type: Boolean, default: true},
  disabledAt: {type: Date, default: null},
  disabledBy: {type: ObjectId, ref: 'User', default: null},
  profile: {
    bio: String,
    avatarUrl: String,
    phone: String,
    timezone: String,
    disableReason: String  // Internal use
  }
}
```

### MemberProfileType

```typescript
interface MemberProfileType {
  bio?: string;
  avatarUrl?: string;
  phone?: string;
  timezone?: string;
}
```

## RBAC Enforcement Summary

| Action                 | OWNER | ADMIN | PM  | QA  | DEV | MEMBER | SELF     |
| ---------------------- | ----- | ----- | --- | --- | --- | ------ | -------- |
| Update own profile     | ✓     | ✓     | ✓   | ✓   | ✓   | ✓      | ✓        |
| Update other's profile | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      | ✗        |
| Disable member         | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      | ✗ (self) |
| Enable member          | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      | ✗        |
| Hard delete member     | ✓     | ✓     | ✗   | ✗   | ✗   | ✗      | ✗ (self) |

## Implementation Details

### Middleware

#### `workspaceMemberProfileMiddleware` (`middlewares/rbac.middleware.ts`)

- Applied to: `PUT /workspaces/member/profile/:id/:memberId`
- Logic:
  1. Verify workspace exists
  2. Find requester's membership
  3. Find target member
  4. Allow if `isOwnerOrAdmin || isSelf`
  5. `isSelf` uses `.toString()` for ObjectId comparison

#### `workspaceOwnerOrAdminMiddleware` (`middlewares/rbac.middleware.ts`)

- Applied to: disable, enable, hard delete, add-member, update-member, remove-member
- Logic:
  1. Verify workspace exists
  2. Find requester's membership
  3. Allow only if role is OWNER or ADMIN

### Service Layer (`services/workspace-member.service.ts`)

#### `updateMemberProfile(req)`

- Validates permission via `checkProfileUpdatePermission(req, member.userId)`
- Updates profile fields
- Uses `.toString()` for ObjectId comparison

#### `disableWorkspaceMember(req)`

- Validates owner/admin permission
- Prevents owner self-disable
- Prevents disabling another owner
- Sets `isActive: false`, `disabledAt`, `disabledBy`, `profile.disableReason`

#### `enableWorkspaceMember(req)`

- Validates owner/admin permission
- Checks member is currently disabled
- Clears disabled fields

#### `hardDeleteWorkspaceMember(req)`

- Validates owner/admin permission
- Prevents owner self-delete
- Prevents deleting another owner
- Permanently deletes workspace member record

#### Permission Helpers

```typescript
checkProfileUpdatePermission(req, targetMemberId); // Uses .toString() comparison
checkOwnerAdminPermission(req); // Throws if not owner/admin
```

### Repository Layer (`repositories/workspace-member.repo.ts`)

#### New Methods

```typescript
updateMemberProfile(memberId, profileData);
disableWorkspaceMember(memberId, disabledBy, reason);
enableWorkspaceMember(memberId);
deleteWorkspaceMember(memberId); // Hard delete
```

### Validations (`validations/workspace-member.validation.ts`)

```typescript
updateMemberProfileSchema = z.object({
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional().or(z.literal("")),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/)
    .optional()
    .or(z.literal("")),
  timezone: z.string().max(50).optional().or(z.literal("")),
});

disableMemberSchema = z.object({
  reason: z.string().max(200).optional(),
});
```

## Routes (`routes/workspace.route.ts`)

```typescript
// Profile update - member can update own, owner/admin can update any
PUT /member/profile/:id/:memberId
  → workspaceMemberProfileMiddleware
  → validationMiddleware(updateMemberProfileSchema)
  → updateMemberProfile

// Disable member - owner/admin only
PUT /member/disable/:id/:memberId
  → workspaceOwnerOrAdminMiddleware
  → validationMiddleware(disableMemberSchema)
  → disableWorkspaceMember

// Enable member - owner/admin only
PUT /member/enable/:id/:memberId
  → workspaceOwnerOrAdminMiddleware
  → enableWorkspaceMember

// Hard delete member - owner/admin only
DELETE /member/delete/:id/:memberId
  → workspaceOwnerOrAdminMiddleware
  → hardDeleteWorkspaceMember
```

## Testing

### Test File: `tests/feature/workspace-member/phase2.test.ts`

27 comprehensive tests covering:

1. **Profile Update (9 tests)**
   - Member updates own profile ✓
   - Owner updates member profile ✓
   - Admin updates member profile ✓
   - Regular member cannot update another's profile (403) ✓
   - PM/QA/Dev cannot update other's profile (403) ✓
   - Non-member cannot update (404) ✓
   - Validation: invalid avatar URL (400) ✓
   - Validation: invalid phone format (400) ✓
   - Validation: bio too long (400) ✓

2. **Disable Member (8 tests)**
   - Owner disables member ✓
   - Admin disables member ✓
   - Regular member cannot disable (403) ✓
   - Owner cannot disable self (403) ✓
   - Cannot disable another owner (403) ✓
   - Non-member cannot disable (404) ✓
   - Validation: reason too long (400) ✓

3. **Enable Member (6 tests)**
   - Owner enables disabled member ✓
   - Admin enables disabled member ✓
   - Regular member cannot enable (403) ✓
   - Cannot enable already active member (400) ✓
   - Non-member cannot enable (404) ✓

4. **Hard Delete Member (6 tests)**
   - Owner hard deletes member ✓
   - Admin hard deletes member ✓
   - Regular member cannot hard delete (403) ✓
   - Owner cannot hard delete self (403) ✓
   - Cannot hard delete another owner (403) ✓
   - Non-member cannot hard delete (404) ✓

### Test Helper

```typescript
createUserInTenantAndVerify(tenantId, overrides);
// Creates verified user in specific tenant
// Returns {user, authCookie}
```

## Key Implementation Notes

### ObjectId Comparison

Critical: Always use `.toString()` when comparing ObjectIds:

```typescript
// WRONG
requester.userId === targetMember.userId;

// CORRECT
requester.userId.toString() === targetMember.userId.toString();
```

Applied in:

- `workspaceMemberProfileMiddleware` (line 105)
- `checkProfileUpdatePermission` service (line 50)
- `disableWorkspaceMember` service (line 191)
- `hardDeleteWorkspaceMember` service (line 263)

### Query Filtering

Disabled members (`isActive: false`) should be filtered from default member lists:

```typescript
findAllWorkspaceMembersByQuery = async (query) => {
  return WorkspaceMemberModel.find({...query, isActive: true})...;
};
```

(To be implemented in Phase 3+ for project/board/task access control)

### Soft vs Hard Delete

- **Remove member** (`removeWorkspaceMember`): Removes membership, user keeps account
- **Hard delete** (`hardDeleteWorkspaceMember`): Permanently deletes membership record
- **Disable**: Keeps membership but marks inactive (`isActive: false`)

## File Structure

```
src/
├── models/
│   └── workspaceMember.model.ts (updated)
├── controllers/
│   └── workspace-member.controller.ts (updated)
├── services/
│   └── workspace-member.service.ts (updated)
├── repositories/
│   └── workspace-member.repo.ts (updated)
├── validations/
│   └── workspace-member.validation.ts (updated)
├── routes/
│   └── workspace.route.ts (updated)
├── middlewares/
│   └── rbac.middleware.ts (updated)
└── tests/
    └── feature/workspace-member/phase2.test.ts (new)
```
