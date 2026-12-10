# Authentication System

## Overview

The authentication system provides secure user registration, login, logout, and session management using JWT tokens stored in HTTP-only cookies.

## Features

### 1. User Registration

**Endpoint:** `POST /auth/register`

**Request Body:**

```json
{
  "fullName": "string (required)",
  "email": "string (required, unique)",
  "password": "string (required, min 8 chars)",
  "avatar": "file (optional)"
}
```

**Flow:**

1. Validate input using Zod schema
2. Check if email already exists
3. Hash password with bcrypt (10 rounds)
4. Create user with `isVerified: false`
5. Create tenant for the user (multi-tenant isolation)
6. Generate email verification token
7. Send verification email via Resend
8. Return user and tenant info

**Response:** `201 Created`

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": { "user": {...}, "tenant": {...} }
}
```

### 2. User Login

**Endpoint:** `POST /auth/login`

**Request Body:**

```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Flow:**

1. Find user by email
2. Verify user exists and is verified (`isVerified: true`)
3. Compare password with bcrypt
4. Generate JWT token with payload: `{userId, email, role, tenantId}`
5. Set token in HTTP-only cookie (`authToken`)
6. Return token

**Response:** `200 OK`

```json
{
  "success": true,
  "message": "Login successful",
  "data": { "token": "..." }
}
```

### 3. User Logout

**Endpoint:** `POST /auth/logout`

**Flow:**

1. Clear `authToken` cookie
2. Return success

**Response:** `200 OK`

### 4. Get Current User Profile

**Endpoint:** `GET /auth/profile`

**Requirements:** Authenticated (JWT cookie)

**Flow:**

1. Extract `userId` from JWT
2. Fetch user from database
3. Return user profile

**Response:** `200 OK`

### 5. Email Verification

**Send Verification Email:** `POST /auth/send-verify-email`

- Body: `{email, name?}`
- Generates token, stores in Token collection, sends email

**Verify Email:** `POST /auth/verify-email?token=email_verification:{hash}`

- Validates token hash and expiry
- Updates user: `isVerified: true, verifiedAt: now`
- Deletes token

### 6. Change Password (Authenticated)

**Endpoint:** `PUT /auth/change-password`

**Body:** `{oldPassword, newPassword}`

**Flow:**

1. Verify old password matches
2. Hash new password
3. Update user

### 7. Password Reset

**Send Reset Email:** `POST /auth/send-reset-password`

- Body: `{email}`
- Creates password reset token, sends email

**Reset Password:** `POST /auth/reset-password?token=password_reset:{hash}`

- Body: `{newPassword}`
- Validates token, hashes password, updates user

## Token Management

### JWT Token

- **Algorithm:** HS256
- **Secret:** `JWT.SECRET_KEY` from config
- **Expiry:** 7 days (configurable)
- **Payload:** `TokenPayloadType = {userId, email, role, tenantId}`
- **Storage:** HTTP-only cookie (`authToken`)

### Verification/Reset Tokens

- **Storage:** MongoDB `Token` collection
- **Hash:** SHA-256 of random token
- **Expiry:** 15 minutes
- **Types:** `email_verification`, `password_reset`
- **Format:** `{type}:{hash}` in URL

## Security Features

- Passwords hashed with bcrypt (10 rounds)
- JWT in HTTP-only, secure, same-site cookies
- Email verification required before login
- Rate limiting ready (to be implemented)
- Multi-tenant isolation via `tenantId` in token

## Error Responses

- `400` - Validation error (Zod)
- `401` - Invalid credentials / Unauthorized
- `403` - Email not verified / Forbidden
- `409` - Email already registered
- `422` - Unprocessable entity
- `500` - Server error

## Multi-Tenant Context

- On registration, a `Tenant` is auto-created with user as owner
- `tenantId` embedded in JWT for request context
- `tenantMiddleware` sets `AsyncLocalStorage` per request
- All queries auto-filtered by `tenantId` via `tenantQueryPlugin`

## File Structure

```
src/
├── controllers/auth.controller.ts
├── services/auth.service.ts
├── repositories/user.repo.ts
├── repositories/token.repo.ts
├── validations/auth.validation.ts
├── middlewares/auth.middleware.ts
├── middlewares/tokenVerify.middleware.ts
├── lib/jwtToken.ts
├── lib/mail.ts
├── templates/emails/
└── models/users.model.ts
```
