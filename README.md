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
- Supabase for auth
- React Router
- Framer Motion for animations
- Lucide React for icons

## How to Run

### Prerequisites

- Node.js installed
- MongoDB running (or use Docker Compose)

### Using Docker Compose

1. Clone the repository
2. Configure environment variables in backend/.env and frontend/.env
3. Run docker compose up

### Backend

1. Navigate to backend/
2. Install dependencies: npm install
3. Configure .env file
4. Run development server: npm run dev
5. Run tests: npm test

### Frontend

1. Navigate to frontend/
2. Install dependencies: npm install
3. Configure .env file
4. Run development server: npm run dev
5. Run lint: npm run lint
6. Build for production: npm run build

## Conclusion

Task Flow is a full-stack multi-tenant task management system built with Node.js, Express, TypeScript, MongoDB on the backend and React, TypeScript, Vite, Tailwind CSS on the frontend. It provides role-based access control for workspaces, projects, boards, and tasks, making it suitable for teams that need organized collaboration across multiple tenants.
