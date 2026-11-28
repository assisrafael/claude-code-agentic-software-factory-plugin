---
approved: 2026-11-12 by Sam Example
max_retries: 3
---

# Plan: Sessions expire after 1 hour

## Summary
Extend a session's expiry on each request, up to 8 hours of inactivity, instead of fixing it at login.

## Root cause
session.go:112 sets the cookie's expiry from the identity provider's token lifetime (1 hour)
and never extends it on activity.

## Scope
- In: `internal/auth/session.go`, its tests.
- Out: the login flow, the identity provider configuration.

## Deliverable
A merged pull request on example/api.

## Acceptance criteria
- [ ] A session used at least once every 8 hours stays valid.
- [ ] A session unused for 8 hours is rejected.
- [ ] The reproduction test passes.

## Verification
None beyond the repository's `test` command.

## Allowed actions
- Push branch `asf/SSO-0003-sessions-expire-early` to example/api.
- Open a pull request against `main`.

## Monitoring
For 3 days after deploy, watch for sign-in redirects of users who were active in the last hour.
