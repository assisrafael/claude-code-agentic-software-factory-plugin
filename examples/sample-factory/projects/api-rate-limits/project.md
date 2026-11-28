---
id: RATE
name: API rate limits
status: active
products: [api]
started: 2026-11-25
target: 2026-12-20
closed:
---

# API rate limits

## Outcome
Every API client is limited to a fair share of requests, gets a clear `429` with a `Retry-After`
header when over it, and partners can read their limits in the API docs.

## Context
Limits are per API key: 600 requests a minute by default, configurable per key.
