---
approved: 
budget: 
---

# Plan: Dark mode

## Summary
Add a dark theme driven by CSS custom properties. The theme follows `prefers-color-scheme`
by default, and a new setting lets users pick light, dark or system. The choice is stored in `localStorage`.

## Scope
- In: `src/styles/theme.css`, `src/settings/`, `src/app/ThemeProvider.tsx` (new), their tests,
  `e2e/theme.spec.ts` (new), and `@axe-core/playwright` as a dev dependency with its lockfile entry.
- Out: component redesigns, colors of third-party embeds, server-side rendering.

## Deliverable
A merged pull request on example/web-app.

## Acceptance criteria
- [ ] With no saved choice, the app uses the dark theme when the OS prefers dark, and light otherwise.
- [ ] The settings page offers Light, Dark and System; the choice applies immediately and survives a reload.
- [ ] Text and background colors in the dark theme meet WCAG AA contrast, checked by an axe scan
      (`@axe-core/playwright`, rule `color-contrast`) of the home and settings pages in the Playwright test.
- [ ] Tests cover the default, each choice, and persistence, including a Playwright test of each choice.

## Verification
- `npm run lint`

## Allowed actions
- Push branch `asf/THEME-0001-dark-mode` to example/web-app.
- Open a pull request from it against `main`.

## Monitoring
Nothing to monitor beyond the pull request's checks: the change is client-side
and has no deployment metrics. The task is done once the pull request is merged.

## Checklist
- human intent-1: light, dark and system, following the OS by default, as the task asks; nothing added.
- [x] intent-2: no open questions.
- [x] scope-1: Scope In lists the new e2e test and `@axe-core/playwright` with its lockfile entry.
- [x] scope-2: Scope Out names component redesigns, third-party embeds and SSR.
- [x] scope-3: Conventional Commits in Deliverable; web-app-1 is met by `e2e/theme.spec.ts`.
- [x] accept-1: each criterion names its check; contrast is the axe `color-contrast` rule.
- human accept-2: the criteria are what a reviewer would try: the OS default, each choice, a reload, contrast.
- n/a accept-3: not a bug fix.
- [x] feas-1: `node --version` → v22.11.0 and `npm --version` → 10.9.0, matching `engines` in package.json.
- [x] feas-2: `npx playwright --version` → 1.48.2; Chromium is installed (`npx playwright install --dry-run` lists nothing to download).
- [x] feas-3: `@axe-core/playwright` 4.10 supports Playwright 1.48 (its peerDependencies: `playwright-core >=1.0.0`).
- [x] actions-1: push of `asf/THEME-0001-dark-mode` and one pull request against `main` on example/web-app.
- human actions-2: no privileged actions, no force-push.
- [x] actions-3: `gh auth status` shows push access to example/web-app.
- n/a deps-1: no `depends_on`.
- [x] deps-2: THEME-0002 (high contrast, draft, depends on this task) will extend `theme.css` after this lands; no other open task edits these files.
- [x] deps-3: no retros on web-app yet.
- [x] size-1: about 6 files; one sitting.
- [x] size-2: no budget: a small client-side change.
- [x] mon-1: nothing to monitor beyond the pull request's checks (see Monitoring).
- [x] web-app-1: `e2e/theme.spec.ts` covers each choice.
