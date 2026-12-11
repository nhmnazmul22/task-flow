# Task Flow - Frontend

## Overview

This is the React frontend for the Task Flow multi-tenant task management system. It communicates with the backend APIs.

## Technical Decisions

- React 19 with TypeScript
- Vite as build tool and dev server
- Tailwind CSS v4 for styling
- React Router for client-side routing
- Framer Motion for animations
- Lucide React for icons
- Zod for form validation
- Testing will done React testing library and Vitest. Each component need test case and all feature must be end to end test case covered.
- For authentications we will look the backend apis not on the supabase. Because we don't want to use supabase for authentication. We have already a JWT authentication that will send cookies by secure Http. So, don't introduce supabase code for authentication instead use our normal backend authentication flow.

## Important Rules

- Don't introduce any new architecture, use existing architecture and file/folder structure.
- Application is already Dockerized, check @Dockerfile.
- Use path alias @/\* for imports (non-relative).
- Strict TypeScript type don't use any type.
- Do not modify unrelated code.
- Remove all Supabase for authentication, implement custom auth based on backend apis.
- Use React Router for all client-side routing.
- Use Tailwind CSS v4 for all styling and use global theme colors.
- Use Zod for form data validation.
- Follow the existing component structure and naming conventions.

## For Planing you need to look to the planing directory that place one level up of backend folder

@../planing/FRONTEND_PLAN.md
