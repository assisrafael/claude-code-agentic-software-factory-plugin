---
approved: 2026-11-28 by Sam Example
max_retries: 3
---

# Plan: Upgrade Node in CI to 24

## Summary
Change the Node version in infra-scripts' CI workflows and `.nvmrc` to 24, and fix anything that breaks.
The repository is cloned to `worktrees/T000002`; its default branch is `main` and its test command is `npm test`.

## Scope
- In: `.github/workflows/*.yml`, `.nvmrc`, `package.json` engines.
- Out: script code, unless a test fails on Node 24.

## Deliverable
A merged pull request on example/infra-scripts.

## Acceptance criteria
- [ ] CI runs on Node 24.
- [ ] All checks pass.

## Verification
None beyond the repository's `test` command.

## Allowed actions
- Clone example/infra-scripts into `worktrees/T000002`.
- Push branch `asf/T000002-upgrade-node-ci` to example/infra-scripts.
- Open a pull request against `main`.

## Monitoring
None: the pull request's checks are the test.
