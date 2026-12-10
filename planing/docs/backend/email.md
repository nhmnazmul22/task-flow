# Email System

## Overview

The email system handles transactional emails for authentication flows using Resend as the email provider.

## Provider: Resend

- **Package:** `resend` (v6.18.1)
- **Configuration:** `RESEND_API_KEY` in environment
- **From Address:** Configured in `config/app.ts`

## Email Templates

### 1. Email Verification (`templates/emails/verification.js`)

**Trigger:** User registration
**Template Variables:**

- `verificationLink`: Full URL with token
- `name`: User's full name

**HTML Structure:**

- Branded header
- Welcome message
- Call-to-action button with verification link
- Expiry notice (15 minutes)
- Fallback text link

### 2. Password Reset (`templates/emails/resetPassword.js`)

**Trigger:** Password reset request
**Template Variables:**

- `resetLink`: Full URL with token
- `name`: User's full name

**HTML Structure:**

- Security notice
- Reset password button
- Expiry notice (15 minutes)
- Fallback text link
- "Didn't request this?" notice

## Email Sending Flow

### Verification Email

```typescript
// auth.service.ts - sendMailForVerify()
1. Generate token hash (crypto.randomBytes)
2. Store in Token collection: {email, tokenHash, type: EMAIL_VERIFICATION, expiresAt: +15min}
3. Build verification URL: `${FRONTEND_DOMAIN}/verify-email?token=email_verification:${tokenHash}`
4. Render template with link
5. Send via Resend: sendMail(email, "Email Verification", html)
6. Return {emailId}
```

### Password Reset Email

```typescript
// auth.service.ts - sendResetPasswordMail()
1. Generate token hash
2. Store in Token collection: {email, tokenHash, type: PASSWORD_RESET, expiresAt: +15min}
3. Build reset URL: `${FRONTEND_DOMAIN}/reset-password?token=password_reset:${tokenHash}`
4. Render template
5. Send via Resend
6. Return {emailId}
```

## Token Management

### Token Model (`models/token.model.ts`)

```typescript
{
  userId: ObjectId (optional),
  email: String (required),
  tokenHash: String (required, SHA-256),
  type: Enum [email_verification, password_reset],
  expiresAt: Date (required)
}
```

### Token Verification Middleware (`middlewares/tokenVerify.middleware.ts`)

**Endpoint:** `POST /auth/verify-email?token=email_verification:{hash}`

**Flow:**

1. Parse token from query: `type:hash`
2. Find token in DB by `tokenHash`
3. Validate exists, not expired
4. Attach to `req.tokenInfo`
5. Controller calls `verifyEmail(tokenInfo)`

### Password Reset Verification

**Endpoint:** `POST /auth/reset-password?token=password_reset:{hash}`

Same flow, calls `resetPassword(tokenInfo, {newPassword})`

## Security Features

### Token Hashing

```typescript
// utils/token.ts
export const generateHashToken = () => {
  return crypto.randomBytes(32).toString("hex");
};
```

- 32 bytes = 256 bits entropy
- Stored as hex string (64 chars)
- Compared via exact match

### Expiry

- **15 minutes** for both verification and reset
- Enforced in middleware and service

### One-Time Use

- Tokens deleted after successful verification
- Prevents replay attacks

## Configuration

### Environment Variables

```env
RESEND_API_KEY=re_xxxxxxxxx
FRONTEND_DOMAIN=https://app.example.com
```

### App Config (`config/app.ts`)

```typescript
export default {
  RESEND: {
    API_KEY: process.env.RESEND_API_KEY,
    FROM: 'Task Flow <noreply@taskflow.example.com>'
  },
  FRONTEND_DOMAIN: process.env.FRONTEND_DOMAIN,
  JWT: {...}
};
```

## Mail Utility (`lib/mail.ts`)

```typescript
import { Resend } from "resend";

const resend = new Resend(config.RESEND.API_KEY);

export const sendMail = async (to, subject, html) => {
  const result = await resend.emails.send({
    from: config.RESEND.FROM,
    to,
    subject,
    html,
  });
  return result; // {id, error?}
};
```

## Error Handling

### Send Failures

- If Resend returns error or no `id`: `AppError(500, "Mail send failed, try again")`
- Network errors caught and wrapped

### Invalid Tokens

- `400` - Malformed token format
- `400` - Token not found
- `400` - Token expired
- `404` - User not found (after valid token)

## Testing

- Integration tests verify email sending flow
- Mock Resend in unit tests
- Token validation tested in auth tests

## File Structure

```
src/
├── lib/
│   ├── mail.ts
│   └── token.ts
├── templates/
│   └── emails/
│       ├── verification.js
│       └── resetPassword.js
├── services/
│   └── auth.service.ts (sendMailForVerify, sendResetPasswordMail, verifyEmail, resetPassword)
├── middlewares/
│   └── tokenVerify.middleware.ts
├── repositories/
│   └── token.repo.ts
├── models/
│   └── token.model.ts
└── validations/
    └── auth.validation.ts (sendVerifyEmailType, passwordResetPayloadType)
```

## API Endpoints Summary

| Endpoint                    | Method | Description                 | Auth           |
| --------------------------- | ------ | --------------------------- | -------------- |
| `/auth/send-verify-email`   | POST   | Send verification email     | Public         |
| `/auth/verify-email`        | POST   | Verify email via token      | Public (token) |
| `/auth/send-reset-password` | POST   | Send reset email            | Public         |
| `/auth/reset-password`      | POST   | Reset password via token    | Public (token) |
| `/auth/change-password`     | PUT    | Change password (logged in) | Authenticated  |

## Future Enhancements

- Email queue with retries (BullMQ/Redis)
- Template localization (i18n)
- Email tracking (opens, clicks)
- Unsubscribe handling
- DKIM/SPF/DMARC configuration
