# Tenant System (Multi-Tenancy)

## Overview

The tenant system provides complete data isolation between different organizations/workspaces using a multi-tenant architecture with AsyncLocalStorage for request context management.

## Architecture

### Core Components

1. **Tenant Model** (`tenants.model.ts`)
   - `name`: Tenant organization name
   - `ownerId`: User who owns the tenant
   - `timestamps`: Created/updated dates

2. **AsyncLocalStorage Context** (`lib/asyncStore.ts`)
   - `tenantContext`: Stores `{tenantId, userId}` per request
   - `getTenantId()`: Retrieves current tenantId, throws if missing

3. **Mongoose Plugin** (`plugin/tenantQueryPlugin.ts`)
   - Auto-injects `tenant` on document save
   - Auto-filters all queries by `tenantId`
   - Applies to: `find`, `findOne`, `findOneAndUpdate`, `findOneAndDelete`

4. **Tenant Middleware** (`middlewares/tenant.middleware.ts`)
   - Runs after auth middleware
   - Extracts `tenantId` and `userId` from `req.authInfo`
   - Runs request handler within `tenantContext.run()`

### Request Flow

```
Request → authMiddleware → tenantMiddleware → Route Handler
                ↓                    ↓
          Decodes JWT         Sets AsyncLocalStorage
          Sets req.authInfo   {tenantId, userId}
```

## Tenant Creation

### Automatic (User Registration)

When a user registers:

1. User created with `isVerified: false`
2. `TenantService.createNewTenant({userId, userName})` called
3. Tenant document created with `ownerId = userId`
4. User's `tenantId` updated to new tenant
5. All within a MongoDB transaction

### Tenant Service (`services/tenant.service.ts`)

```typescript
export const createNewTenant = async (data, session?) => {
  const tenant = await TenantRepo.createTenant(
    {
      name: data.userName + "'s Tenant",
      ownerId: data.userId,
    },
    session,
  );
  return tenant;
};
```

## Data Isolation

### Model Requirements

All tenant-aware models must:

1. Include `tenant` field (ObjectId ref to Tenant)
2. Apply `tenantQueryPlugin`
3. Use `getTenantId()` for explicit tenant assignment

### Example Model

```typescript
const WorkspaceSchema = new Schema({
  tenant: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
  name: String,
  // ...
});
WorkspaceSchema.plugin(tenantQueryPlugin);
```

### Query Behavior

```typescript
// These automatically filter by tenantId from context
WorkspaceModel.find()                    // → WHERE tenant = currentTenantId
WorkspaceModel.findOne({name: 'foo'})    // → WHERE tenant = currentTenantId AND name = 'foo'
WorkspaceModel.findByIdAndUpdate(...)    // → WHERE tenant = currentTenantId AND _id = id

// Save auto-assigns tenant
const ws = new WorkspaceModel({name: 'bar'});
await ws.save();  // → tenant = currentTenantId
```

## Tenant Context in Services

### Getting Tenant ID

```typescript
import { getTenantId } from "@/lib/asyncStore.js";

const tenantId = getTenantId(); // Throws if not set
```

### Using in Transactions

```typescript
const session = await mongoose.startSession();
const tenantId = getTenantId(); // Get BEFORE session

const workspace = await WorkspaceRepo.createWorkspace(
  {
    name: "My Workspace",
    tenant: tenantId, // Pass explicitly
    owner: userId,
  },
  session,
);
```

## API Endpoints

### Create Tenant

**POST /tenants** (if exposed)

- Body: `{name}`
- Creates tenant, returns tenant document

### Get Current Tenant

Derived from JWT `tenantId` in auth cookie

## Error Handling

- `401 Unauthorized` - No auth info / tenant context missing
- `500 Internal Server Error` - Tenant creation failed

## Testing

- Unit tests use `tenantContext.run()` to simulate context
- Integration tests create users → auto-creates tenants
- Factory functions handle tenant context setup

## File Structure

```
src/
├── models/tenants.model.ts
├── services/tenant.service.ts
├── repositories/tenant.repo.ts
├── plugin/tenantQueryPlugin.ts
├── middlewares/tenant.middleware.ts
├── lib/asyncStore.ts
└── types/tenant.ts
```

## Best Practices

1. **Always** use `getTenantId()` instead of `req.authInfo?.tenantId` in services
2. **Never** bypass the plugin with raw MongoDB queries
3. Get tenantId **before** starting mongoose sessions
4. Pass tenant explicitly when creating documents in sessions
5. All models must have `tenant` field + plugin
