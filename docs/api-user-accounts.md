# Muse History API: User Accounts

Nov 29, 2026 · Morning Star

## Basics

The app signs in with a bearer token. All endpoints below are under `/api` and take and return JSON.

| Action | Request | Token needed | Success |
| --- | --- | --- | --- |
| Register | `POST /api/register` | No | 201 + token |
| Log in | `POST /api/tokens` | No | 201 + token |
| Forgot password | `POST /api/forgot-password` | No | 200 + message |
| Current user | `GET /api/user` | Yes | 200 + user |
| Update profile | `PATCH /api/user` | Yes | 200 + user |
| Change password | `PUT /api/user/password` | Yes | 204 |
| Resend verification email | `POST /api/email/verification-notification` | Yes | 202 or 204 |
| Log out | `DELETE /api/tokens/current` | Yes | 204 |
| Delete account | `DELETE /api/user` | Yes | 204 |

**Base URL:** to be confirmed. Local development uses `http://localhost:8000`.

**Test account (local development only):** email `test@test.com`, password `test123456`.

**Headers:** send `Accept: application/json` on every request and `Content-Type: application/json` with a body. Signed-in requests add `Authorization: Bearer <token>`.

**Token:** store it in Keychain or Keystore. It does not expire and there is no refresh endpoint. On a 401, discard it and show the login screen.

## Register

`POST /api/register` creates the account and signs the device in.

| Field | Rules |
| --- | --- |
| `name` | Required, up to 255 characters |
| `email` | Required, valid, up to 255 characters, not already registered. Saved in lowercase |
| `password` | Required, see password rules below |
| `password_confirmation` | Must match `password` |
| `device_name` | Required, up to 255 characters. Labels the token |

```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "<password>",
  "password_confirmation": "<password>",
  "device_name": "iPhone"
}
```

Response `201`:

```json
{ "token": "23|gAGG..." }
```

- **Password rules in production:** at least 12 characters, upper and lower case, a number, a symbol, and not found in known data breaches. Local development only requires 8 characters.
- `device_name` is checked first. If it is missing, the error lists only that field.
- The response has no user object. Call `GET /api/user` next.
- A verification email is sent. Unverified users can still use these endpoints. The email link opens the website, where the user must sign in to finish verifying.

## Log in, current user, log out

### Log in: `POST /api/tokens`

```json
{
  "email": "test@example.com",
  "password": "<password>",
  "device_name": "iPhone",
  "code": "123456"
}
```

Response `201`: `{ "token": "..." }`. A wrong email or password returns `422` under `errors.email`.

`code` is only for accounts with two-factor authentication. Without a valid code they get `422` under `errors.code`. Show a code field, then resend all fields with the 6-digit authenticator code. Recovery codes are not accepted.

### Current user: `GET /api/user`

```json
{
  "id": 28,
  "name": "Test User",
  "email": "test@example.com",
  "email_verified_at": null,
  "two_factor_confirmed_at": null,
  "created_at": "2026-11-29T17:21:20.000000Z",
  "updated_at": "2026-11-29T17:21:20.000000Z"
}
```

`email_verified_at: null` means the email is not verified yet.

### Log out: `DELETE /api/tokens/current`

No body. Returns `204` and revokes this device's token only.

## Manage the account

All four need the token.

| Request | Body | Result |
| --- | --- | --- |
| `PATCH /api/user` | `name`, `email` (both required) | `200` + user |
| `PUT /api/user/password` | `current_password`, `password`, `password_confirmation` | `204`, other devices are signed out |
| `POST /api/email/verification-notification` | None | `202` email sent, `204` already verified |
| `DELETE /api/user` | `password` | `204`, account deleted |

- Changing the email marks it unverified but sends no email. Call the resend endpoint right after.
- `DELETE /api/user` takes a JSON body. Some HTTP clients need that switched on.
- The only administrator cannot delete their account (`422` under `errors.password`).

## Forgot and reset password

The app only asks for the email. The user chooses the new password on the website, and there is no reset endpoint in the API.

`POST /api/forgot-password`

```json
{ "email": "test@example.com" }
```

Response `200`:

```json
{ "message": "Изпратихме ви имейл с връзка за смяна на паролата." }
```

1. The app sends the email address and shows the returned message.
2. The user receives an email with a link to the website, valid for 60 minutes.
3. The user sets a new password in the browser.
4. All of the user's tokens are revoked. They sign in again in the app.

It returns `422` under `errors.email` when no account has that email, or when a link was already requested in the last 60 seconds.

## Errors, rate limits and what is not available yet

Validation errors share one shape. Show the messages from `errors.<field>` next to that field.

```json
{
  "message": "Грешен имейл или парола.",
  "errors": { "email": ["Грешен имейл или парола."] }
}
```

Validation messages come back in Bulgarian. The `401` (`Unauthenticated.`) and `429` (`Too Many Attempts.`) messages are in English.

| Status | Meaning | App should |
| --- | --- | --- |
| `401` | Token missing or revoked | Show the login screen |
| `422` | Validation failed | Show errors by field |
| `429` | Too many requests | Wait the seconds in the `Retry-After` header |

| Endpoint | Limit per minute |
| --- | --- |
| Log in | 5 per email and IP address |
| Register | 6 per IP address |
| Forgot password | 6 per IP address |
| Change password and delete account | 6 combined, per user |
| Resend verification email | 6 per user |

**Not in the API:** password reset inside the app, social login (Google, Apple), passkeys, and turning two-factor authentication on or off.
