---
id: RATE-0001
type: feature
status: running
repo: api
created: 2026-11-25
parent: 
depends_on:
caused_by: 
branch: asf/RATE-0001-per-key-limits
pr: 
---

# Per-key rate limits

Limit each API key to 600 requests a minute by default, configurable per key.
Over the limit, answer `429 Too Many Requests` with a `Retry-After` header.
