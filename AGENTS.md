# Task Flow - A multi-tenant task management system

## Overview

Task Flow is a multi-tenant task management system that helps teams organize tasks, projects, boards, and workspaces. It solves the problem of coordinating work across multiple tenants with role-based access control, allowing workspace owners, admins, project managers, QA, and members to collaborate effectively.

## Technical decision

- Backend framework: Express 5
- Backend language: TypeScript
- Database: MongoDB with Mongoose
- Auth: JWT with bcryptjs and cookie-parser
- Email service: Resend
- Validation: Zod
- Testing: Vitest, Supertest, mongodb-memory-server
- Frontend framework: React 19
- Frontend build tool: Vite
- Frontend styling: Tailwind CSS v4
- Frontend auth: Supabase
- Frontend routing: React Router
- Animations: Framer Motion
- Icons: Lucide React

## Coding Standards & Best practices

- Use path alias @/\* for imports (non-relative)
- Import file extensions use .js ending
- Strict TypeScript mode enabled
- Backend runs on port 5000
- Frontend runs on port 3000
- MongoDB required for backend
- Vitest is the test runner for backend
- ESLint for frontend linting

## Important Rules

- Use path alias @/\* for imports (non-relative)
- Import file extensions use .js ending
- Backend runs on port 5000, frontend on port 3000
- MongoDB is required for backend
- Strict TypeScript mode enabled
- Vitest is the test runner for backend

## For more Information or Workflow you need check planing directory

@planing/PLAN.md
