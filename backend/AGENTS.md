# Task Flow - Backend

## Overview

This is the Express.js backend for the Task Flow multi-tenant task management system. It communicates with MongoDB database and must be well tested with integration and unit test cases.

## Technical Decisions

- This is the express and node js applications.
- We are using MongoDB and Mongoose for database.
- For authentication we are using JWT (json web token) by http cookies.
- For mail sending we are using Resend.
- Type validation by ZOD and typescript strict type (don't take help of any type).
- For testing we are using vitest and mongodb-memory-server.

## Tenant Separation

- Multi-tenant application where all data is separated by Tenant id
- Tenant context is managed using AsyncLocalStorage from node:async_hooks
- tenantContext stores tenantId and userId per async request context
- getTenantId() retrieves the current tenantId from the async store
- tenantMiddleware sets the tenant context from req.authInfo before each request
- tenantQueryPlugin is a Mongoose plugin that auto-injects tenant id on save and filters queries by tenant
- Plugin runs on pre save to set this.tenant = tenantId for new documents
- Plugin runs on pre find, findOne, findOneAndUpdate, findOneAndDelete to add where {tenant: tenantId}
- All tenant-aware models must use the tenantQueryPlugin
- Tenant model stores ownerId and name with timestamps
- Tenant is created via tenant service and tenant repository
- Every request must have authInfo with tenantId and userId, otherwise 401 Unauthorized

## Important Rules

- Don't introduce any new architecture, use existing architecture and file/folder structure.
- Application is already Dockerized, check @Dockerfile.
- Application is multi-tenant, make sure all data layer is separated by Tenant id.
- We are following CSR (controller, Service, Repository) architecture. You should follow this architecture.
- We also make separate route files for each features; check @routes.
- For error handling we make a custom error handler, use this everywhere you need to throw an error; check @errors
- Use path alias @/\* for imports (non-relative).
- Import file extensions use .js ending.
- Strict TypeScript mode enabled.
- MongoDB is required for backend.
- Vitest is the test runner for backend.
- Never use emojis in code or in print statements or logging.
- Follow the tenant separation rules.

## For Planing you need to look to the planing directory that place one level up of backend folder.

@../planing/BACKEND_PLAN.md
