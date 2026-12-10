# Project Structure & Architecture

## Overview

This document describes the overall architecture, folder structure, and conventions used in the Task Flow backend.

## Architecture Pattern: CSR (Controller-Service-Repository)

```
Request → Middleware → Controller → Service → Repository → Database
              ↑           ↑           ↑           ↑
         Cross-cutting  HTTP       Business    Data Access
         concerns      Handling    Logic       Layer
```

### Layer Responsibilities

| Layer          | File Suffix      | Responsibilities                                           |
| -------------- | ---------------- | ---------------------------------------------------------- |
| **Middleware** | `.middleware.ts` | Auth, validation, RBAC, tenant context, error handling     |
| **Controller** | `.controller.ts` | HTTP request/response, status codes, calling services      |
| **Service**    | `.service.ts`    | Business logic, transactions, orchestration, external APIs |
| **Repository** | `.repo.ts`       | Database queries, Mongoose model operations                |
| **Model**      | `.model.ts`      | Mongoose schema, indexes, plugins, virtuals                |
| **Validation** | `.validation.ts` | Zod schemas, type inference                                |
| **Types**      | `.ts`            | TypeScript interfaces, enums                               |

## Folder Structure

```
backend/
├── src/
│   ├── app.ts                 # Express app setup
│   ├── server.ts              # Entry point
│   ├── config/                # Configuration
│   │   ├── app.ts             # App config (JWT, Resend, etc.)
│   │   └── status.ts          # HTTP status codes
│   ├── controllers/           # Request handlers
│   │   ├── auth.controller.ts
│   │   ├── workspace.controller.ts
│   │   └── workspace-member.controller.ts
│   ├── middlewares/           # Express middlewares
│   │   ├── auth.middleware.ts
│   │   ├── tenant.middleware.ts
│   │   ├── rbac.middleware.ts
│   │   ├── validation.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── tokenVerify.middleware.ts
│   │   ├── multipartParser.middleware.ts
│   │   └── optionalAuth.middleware.ts
│   ├── models/                # Mongoose models
│   │   ├── users.model.ts
│   │   ├── tenants.model.ts
│   │   ├── workspace.model.ts
│   │   ├── workspaceMember.model.ts
│   │   ├── token.model.ts
│   │   └── invitationModel.ts
│   ├── repositories/          # Data access layer
│   │   ├── user.repo.ts
│   │   ├── tenant.repo.ts
│   │   ├── workspace.repo.ts
│   │   ├── workspace-member.repo.ts
│   │   └── token.repo.ts
│   ├── services/              # Business logic
│   │   ├── auth.service.ts
│   │   ├── tenant.service.ts
│   │   ├── workspace.service.ts
│   │   └── workspace-member.service.ts
│   ├── routes/                # Route definitions
│   │   ├── index.ts
│   │   ├── auth.route.ts
│   │   └── workspace.route.ts
│   ├── validations/           # Zod schemas
│   │   ├── auth.validation.ts
│   │   ├── workspace.validation.ts
│   │   ├── workspace-member.validation.ts
│   │   └── file.validation.ts
│   ├── types/                 # TypeScript types
│   │   ├── auth.ts
│   │   ├── users.ts
│   │   ├── tenant.ts
│   │   ├── workspace.ts
│   │   ├── invitation.ts
│   │   └── express/           # Express type extensions
│   │       └── index.d.ts
│   ├── lib/                   # Utilities
│   │   ├── asyncStore.ts      # AsyncLocalStorage for tenant context
│   │   ├── jwtToken.ts        # JWT generate/verify
│   │   ├── mail.ts            # Resend email sending
│   │   ├── mongodb.ts         # MongoDB connection
│   │   └── ...
│   ├── plugin/                # Mongoose plugins
│   │   └── tenantQueryPlugin.ts
│   ├── templates/             # Email templates
│   │   └── emails/
│   ├── utils/                 # Helper functions
│   │   ├── common.ts          # slug generation
│   │   ├── cookies.ts         # Cookie helpers
│   │   ├── token.ts           # Token hash generation
│   │   └── upload.ts          # File upload
│   └── tests/                 # Test files
│       ├── helpers/
│       ├── factory/
│       ├── mocks/
│       ├── setups/
│       ├── units/
│       └── feature/
├── .env                       # Environment variables
├── .env.test                  # Test environment
├── package.json
├── tsconfig.json
├── vitest.config.js
├── Dockerfile
├── compose.yaml
└── AGENTS.md
```

## Key Conventions

### Import Paths

- Use `@/` alias for `src/`
- Always include `.js` extension in imports

```typescript
import { UserModel } from "@/models/users.model.js";
import { createWorkspace } from "@/services/workspace.service.js";
```

### File Naming

- Models: `{entity}.model.ts`
- Controllers: `{entity}.controller.ts`
- Services: `{entity}.service.ts`
- Repositories: `{entity}.repo.ts`
- Validations: `{entity}.validation.ts`
- Routes: `{entity}.route.ts`
- Middlewares: `{purpose}.middleware.ts`
- Types: `{domain}.ts`

### TypeScript

- Strict mode enabled
- No `any` types
- Zod for runtime validation + type inference
- Explicit return types for exported functions

### Error Handling

- Custom `AppError` class with `statusCode`
- Global error middleware formats responses
- Never throw raw errors in controllers/services

```typescript
// errors/appError.ts
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

// Usage
throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
```

### Response Format

```typescript
// Success
{
  success: true,
  message: "Descriptive message",
  data: {...}
}

// Error
{
  success: false,
  message: "Error description",
  errors: {...} // Validation errors
}
```

## Multi-Tenancy Implementation

### Request Context Flow

```
1. authMiddleware → Decodes JWT → req.authInfo = {userId, email, role, tenantId}
2. tenantMiddleware → tenantContext.run({tenantId, userId}, next)
3. Route handler → getTenantId() retrieves tenantId from AsyncLocalStorage
4. Mongoose plugin → Auto-filters queries by tenantId
```

### Tenant Query Plugin

Applied to all tenant-aware models:

```typescript
schema.pre("save", () => {
  if (isNew) this.tenant = getTenantId();
});
schema.pre("find", () => {
  this.where({ tenant: getTenantId() });
});
// ... findOne, findOneAndUpdate, findOneAndDelete
```

## Database: MongoDB + Mongoose

### Connection

- `lib/mongodb.ts` - Connects to `MONGODB_URI`
- Uses `mongodb-memory-server` for tests

### Transactions

```typescript
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    await repo1.create(data, session);
    await repo2.create(data, session);
  });
} finally {
  await session.endSession();
}
```

## Testing

### Tools

- **Vitest** - Test runner
- **Supertest** - HTTP assertions
- **mongodb-memory-server** - In-memory MongoDB

### Test Structure

```
tests/
├── helpers/           # Shared test utilities
├── factory/           # Test data factories
├── mocks/             # Mock implementations
├── setups/            # Global setup/teardown
├── units/             # Model/unit tests
└── feature/           # Integration tests by feature
    ├── auth/
    ├── workspace/
    └── workspace-member/
```

### Factories

```typescript
// tests/factory/workspace.factory.ts
export const createNewWorkspace = async (data?) => {
  const user = await createUser(); // Creates tenant + user
  return tenantContext.run({ tenantId, userId }, async () => {
    return WorkspaceModel.create({ ...data, tenant, owner: userId });
  });
};
```

## Docker & Deployment

### Dockerfile

- Multi-stage: builder → runner
- Uses `tsx` for development
- Production: `node --import=tsx`

### Docker Compose

- `backend` service
- `mongodb` service
- Shared network

## Environment Variables

| Variable          | Description                               | Required |
| ----------------- | ----------------------------------------- | -------- |
| `MONGODB_URI`     | MongoDB connection string                 | Yes      |
| `JWT.SECRET_KEY`  | JWT signing secret                        | Yes      |
| `RESEND_API_KEY`  | Resend API key                            | Yes      |
| `FRONTEND_DOMAIN` | Frontend URL for email links              | Yes      |
| `PORT`            | Server port (default: 3000)               | No       |
| `NODE_ENV`        | Environment (development/test/production) | No       |

## Development Workflow

### Commands

```bash
npm run dev      # Development with tsx watch
npm run start    # Production start
npm run test     # Run all tests
npm run test:watch # Watch mode
```

### Git Hooks (Recommended)

- Pre-commit: lint + typecheck
- Pre-push: test

## Extending the System

### Adding New Feature (e.g., Projects)

1. Create types: `src/types/project.ts`
2. Create model: `src/models/project.model.ts` (with tenant plugin)
3. Create validation: `src/validations/project.validation.ts`
4. Create repository: `src/repositories/project.repo.ts`
5. Create service: `src/services/project.service.ts`
6. Create controller: `src/controllers/project.controller.ts`
7. Create routes: `src/routes/project.route.ts`
8. Register routes in `src/routes/index.ts`
9. Add tests: `src/tests/feature/project/`
10. Update docs

### Adding New Middleware

1. Create `src/middlewares/{name}.middleware.ts`
2. Apply in routes or globally in `app.ts`

### Adding New Email Template

1. Create `src/templates/emails/{name}.js`
2. Add sending logic in appropriate service
3. Add validation if needed
