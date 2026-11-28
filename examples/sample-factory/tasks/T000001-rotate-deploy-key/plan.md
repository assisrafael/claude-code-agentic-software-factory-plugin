---
approved: 2026-11-18 by Sam Example
max_retries: 3
---

# Plan: Rotate the deploy key

## Summary
Generate a new deploy key, add it to both repositories, and point their `DEPLOY_KEY` CI secret at it.

## Scope
- In: the deploy keys and the `DEPLOY_KEY` secret of example/web-app and example/api.
- Out: removing the old key, any other secret.

## Deliverable
A report in log.md.

## Acceptance criteria
- [ ] Both repositories have the new deploy key, and `DEPLOY_KEY` holds its private half.
- [ ] The deploy workflow succeeds in both repositories with it.

## Verification
None beyond the repository's `test` command.

## Allowed actions
- Generate an ed25519 key `deploy-2026-11` with ssh-keygen, kept only in a temporary file deleted afterwards.
- Add its public half with `gh repo deploy-key add --allow-write` to example/web-app and example/api.
- Set `DEPLOY_KEY` to its private half with `gh secret set` in both repositories.
- Re-run the latest deploy workflow in each repository.

## Monitoring
None: the check re-runs the deploys.
