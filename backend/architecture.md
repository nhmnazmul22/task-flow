# Backend Architecture

The backend follows the CSR (Controller, Service, Repository) pattern. Every feature has the same file layout, so a feature can be read from types down to routes.

A request moves like this:

```
Request -> Middleware -> Controller -> Service -> Repository -> Database
```

- **Middleware** handles auth, tenant context, role checks, validation, and errors.
- **Controller** handles HTTP input and output only.
- **Service** holds the business rules.
- **Repository** holds the database queries.
- **Model** holds the Mongoose schema, indexes, and the tenant plugin.

Every tenant-aware model uses `tenantQueryPlugin`, and every query runs inside the tenant context set by `tenantMiddleware`. Detailed notes live in `planing/docs/backend/architecture.md`.

## Folder Structure

```
backend/
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   ├── app.ts
│   │   ├── database.ts
│   │   ├── mail.ts
│   │   └── status.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── board.controller.ts
│   │   ├── board-column.controller.ts
│   │   ├── invitation.controller.ts
│   │   ├── project.controller.ts
│   │   ├── task.controller.ts
│   │   ├── workspace.controller.ts
│   │   └── workspace-member.controller.ts
│   ├── errors/
│   │   └── appError.ts
│   ├── lib/
│   │   ├── asyncStore.ts
│   │   ├── jwtToken.ts
│   │   ├── mail.ts
│   │   └── mongodb.ts
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── multipartParser.middleware.ts
│   │   ├── optionalAuth.middleware.ts
│   │   ├── rbac.middleware.ts
│   │   ├── tenant.middleware.ts
│   │   ├── tokenVerify.middleware.ts
│   │   └── validation.middleware.ts
│   ├── models/
│   │   ├── board.model.ts
│   │   ├── board-column.model.ts
│   │   ├── invitationModel.ts
│   │   ├── project.model.ts
│   │   ├── task.model.ts
│   │   ├── tenants.model.ts
│   │   ├── token.model.ts
│   │   ├── users.model.ts
│   │   ├── workspace.model.ts
│   │   └── workspaceMember.model.ts
│   ├── plugin/
│   │   └── tenantQueryPlugin.ts
│   ├── repositories/
│   │   ├── board.repo.ts
│   │   ├── board-column.repo.ts
│   │   ├── invitation.repo.ts
│   │   ├── project.repo.ts
│   │   ├── task.repo.ts
│   │   ├── tenant.repo.ts
│   │   ├── token.repo.ts
│   │   ├── user.repo.ts
│   │   ├── workspace.repo.ts
│   │   └── workspace-member.repo.ts
│   ├── routes/
│   │   ├── auth.route.ts
│   │   ├── board.route.ts
│   │   ├── board-column.route.ts
│   │   ├── index.ts
│   │   ├── invitation.route.ts
│   │   ├── project.route.ts
│   │   ├── task.route.ts
│   │   └── workspace.route.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── board.service.ts
│   │   ├── board-column.service.ts
│   │   ├── invitation.service.ts
│   │   ├── project.service.ts
│   │   ├── task.service.ts
│   │   ├── tenant.service.ts
│   │   ├── workspace.service.ts
│   │   └── workspace-member.service.ts
│   ├── templates/
│   │   └── emails/
│   │       ├── invitation.ts
│   │       ├── resetPassword.ts
│   │       └── verification.ts
│   ├── tests/
│   │   ├── factory/
│   │   │   ├── auth.factory.ts
│   │   │   ├── tenant.factory.ts
│   │   │   ├── workspace.factory.ts
│   │   │   └── workspaceMember.factory.ts
│   │   ├── feature/
│   │   │   ├── auth/
│   │   │   ├── board/
│   │   │   ├── invitations/
│   │   │   ├── task/
│   │   │   ├── workspace/
│   │   │   ├── workspace-member/
│   │   │   └── project.test.ts
│   │   ├── helpers/
│   │   │   ├── auth.ts
│   │   │   ├── database.ts
│   │   │   └── request.ts
│   │   ├── mocks/
│   │   ├── setups/
│   │   ├── types/
│   │   └── units/
│   ├── types/
│   │   ├── express/index.d.ts
│   │   ├── auth.ts
│   │   ├── board.ts
│   │   ├── invitation.ts
│   │   ├── project.ts
│   │   ├── task.ts
│   │   ├── tenant.ts
│   │   ├── users.ts
│   │   └── workspace.ts
│   ├── utils/
│   │   ├── common.ts
│   │   ├── cookies.ts
│   │   ├── index.ts
│   │   ├── token.ts
│   │   └── upload.ts
│   └── validations/
│       ├── auth.validation.ts
│       ├── board.validation.ts
│       ├── file.validation.ts
│       ├── invitation.validation.ts
│       ├── project.validation.ts
│       ├── task.validation.ts
│       ├── workspace.validation.ts
│       └── workspace-member.validation.ts
├── .env
├── .env.test
├── Dockerfile
├── AGENTS.md
├── architecture.md
├── eslint.config.js
├── package.json
├── tsconfig.json
└── vitest.config.js
```

## Scripts

| Command       | Purpose                          |
| ------------- | -------------------------------- |
| `npm run dev` | Start the server with tsx watch  |
| `npm start`   | Start the server with tsx        |
| `npm test`    | Run the Vitest suite             |
| `npm run type`| Type check with tsc              |
| `npm run lint`| Lint with ESLint                 |
