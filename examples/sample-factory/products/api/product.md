---
name: API
---

# API

## Vision
The HTTP API behind the web app and partner integrations. Its design principles are in the api
repository's docs/principles.md: stable public endpoints, explicit errors, no breaking change
without a version bump.

## Repositories

### api
- path: ../../../api
- remote: git@github.com:example/api.git
- default_branch: main
- test: go test ./...
- notes: Integration tests need Docker running (`make test-integration`).

## Conventions
- Public endpoints change only behind a new API version.
- Every error response uses the shared `problem+json` format.
