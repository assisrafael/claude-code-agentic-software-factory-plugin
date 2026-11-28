---
approved: 2026-11-04 by Sam Example
max_retries: 3
---

# Plan: Sign-in page with SSO

## Summary
Add a company sign-in button to the sign-in page that starts the API's OIDC flow, keeping password login below it.

## Scope
- In: `src/pages/sign-in/`, its tests.
- Out: the API (done in SSO-0001), session handling.

## Deliverable
A merged pull request on example/web-app.

## Acceptance criteria
- [ ] The sign-in page shows "Sign in with your company account" above the password form.
- [ ] The button goes to the API's `/auth/oidc/start`.
- [ ] A Playwright test covers the button and the return to the app.

## Verification
- `npm run lint`

## Allowed actions
- Push branch `asf/SSO-0002-login-page` to example/web-app.
- Open a pull request against `main`.

## Monitoring
Nothing beyond the pull request's checks: the page only links to the API's flow.
