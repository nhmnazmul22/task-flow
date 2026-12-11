# Task Flow

Task Flow is a multi-tenant task management system that helps teams organize tasks, projects, boards, and workspaces with role-based access control.

## About

Task Flow enables workspace owners, admins, project managers, QA, and members to collaborate effectively across multiple tenants. It provides workspace and member management, project CRUD, board and column CRUD, task management with roles, and an invitations flow.

## Tech Stack

Backend:

- Node.js
- Express 5
- TypeScript
- MongoDB with Mongoose
- JWT with bcryptjs and cookie-parser
- Resend for email
- Zod for validation
- Vitest and Supertest for testing

Frontend:

- React 19
- TypeScript
- Vite
- Tailwind CSS v4
- React Router
- Zod for validation
- Vitest and React Testing Library for testing
- Lucide React for icons

## How to Run

### Prerequisites

- Node.js 24 or newer
- Docker with Docker Compose (default mode)
- MongoDB running locally or a MongoDB connection string (no-docker mode)

### Environment

Copy the environment templates and fill in the values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Start and stop

Default mode builds and starts backend, frontend, and MongoDB with Docker Compose:

```bash
scripts/start.sh
scripts/stop.sh
```

No-docker mode starts both dev servers on the host:

```bash
scripts/start.sh --no-docker
scripts/stop.sh --no-docker
```

Then open http://localhost:3000. The backend listens on http://localhost:5000.

### Manual backend

1. Navigate to `backend/`
2. Install dependencies: `npm install`
3. Configure `.env`
4. Run development server: `npm run dev`
5. Run tests: `npm test`

### Manual frontend

1. Navigate to `frontend/`
2. Install dependencies: `npm install`
3. Configure `.env`
4. Run development server: `npm run dev`
5. Run tests: `npm test`
6. Run lint: `npm run lint`
7. Build for production: `npm run build`


## Conclusion

Task Flow is a full-stack multi-tenant task management system built with Node.js, Express, TypeScript, MongoDB on the backend and React, TypeScript, Vite, Tailwind CSS on the frontend. It provides role-based access control for workspaces, projects, boards, and tasks, making it suitable for teams that need organized collaboration across multiple tenants.
