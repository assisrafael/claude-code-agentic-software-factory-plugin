---
approved: 2026-11-26 by Sam Example
budget: { tokens: 1M, time: 3h }
---

# Plan: Per-key rate limits

## Summary
Add middleware that keeps a token bucket per API key in Redis, with a default of 600 requests
a minute and an optional per-key override.

## Scope
- In: `internal/ratelimit/` (new), `internal/keys/`, `cmd/api/middleware.go`, their tests.
- Out: the API docs (RATE-0002), billing tiers.

## Deliverable
A merged pull request on example/api.

## Acceptance criteria
- [ ] A key gets at most its limit of requests per minute.
- [ ] Over the limit, the API answers `429` with `Retry-After` in seconds and a `problem+json` body.
- [ ] A per-key override replaces the default.
- [ ] Tests cover the limit, the boundary, an override and Redis being unavailable (requests pass).

## Verification
- `make test-integration`

## Allowed actions
- Push branch `asf/RATE-0001-per-key-limits` to example/api.
- Open a pull request against `main`.

## Monitoring
For 7 days after deploy, watch the share of `429` responses per key; more than 1% for a key
that never hit limits before is a problem to report.
