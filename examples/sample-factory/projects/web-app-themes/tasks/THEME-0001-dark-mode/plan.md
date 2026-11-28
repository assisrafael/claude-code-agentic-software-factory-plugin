---
approved: 
max_retries: 3
---

# Plan: Dark mode

## Summary
Add a dark theme driven by CSS custom properties. The theme follows `prefers-color-scheme`
by default, and a new setting lets users pick light, dark or system. The choice is stored in `localStorage`.

## Scope
- In: `src/styles/theme.css`, `src/settings/`, `src/app/ThemeProvider.tsx` (new), their tests.
- Out: component redesigns, colors of third-party embeds, server-side rendering.

## Deliverable
A merged pull request on example/web-app.

## Acceptance criteria
- [ ] With no saved choice, the app uses the dark theme when the OS prefers dark, and light otherwise.
- [ ] The settings page offers Light, Dark and System; the choice applies immediately and survives a reload.
- [ ] Text and background colors in the dark theme meet WCAG AA contrast.
- [ ] Tests cover the default, each choice, and persistence.

## Verification
- `npm run lint`

## Allowed actions
- Push branch `asf/THEME-0001-dark-mode` to example/web-app.
- Open a pull request from it against `main`.

## Monitoring
Nothing to monitor beyond the pull request's checks: the change is client-side
and has no deployment metrics. The task is done once the pull request is merged.
