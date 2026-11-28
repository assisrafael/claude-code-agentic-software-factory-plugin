---
approved: 2026-11-02 by Sam Example
max_retries: 3
---

# Plan: OIDC login in the API

## Summary
Add an OpenID Connect login flow to the API: redirect to the identity provider, handle its
callback, and issue a server-side session behind an opaque cookie.

## Scope
- In: `internal/auth/`, `cmd/api/routes.go`, their tests.
- Out: the web app's login page (SSO-0002), password login.

## Deliverable
A merged pull request on example/api.

## Acceptance criteria
- [ ] `GET /auth/oidc/start` redirects to the identity provider with a state parameter.
- [ ] The callback rejects a state it did not send.
- [ ] A successful callback sets a `session_id` cookie and redirects to the web app.
- [ ] Tests cover success, a mismatched state and an error from the provider.

## Verification
None beyond the repository's `test` command.

## Allowed actions
- Push branch `asf/SSO-0001-oidc-login-api` to example/api.
- Open a pull request against `main`.

## Monitoring
For 24 hours after deploy, watch the API logs for errors from `/auth/oidc/callback`.
