---
approved: 
max_retries: 3
---

# Plan: Sepia theme

## Summary
Add a sepia set of theme values and a Sepia option in settings.

## Scope
- In: `src/styles/theme.css`, `src/settings/`.
- Out: the other themes.

## Deliverable
A merged pull request on example/web-app.

## Acceptance criteria
- [ ] The settings page offers Sepia.
- [ ] Sepia colors meet WCAG AA contrast.

## Verification
- `npm run lint`

## Allowed actions
- Push branch `asf/THEME-0003-sepia` to example/web-app.
- Open a pull request against `main`.

## Monitoring
Nothing beyond the pull request's checks.
