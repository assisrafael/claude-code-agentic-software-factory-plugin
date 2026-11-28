# Log

## 2026-11-25 10:00 · new · draft
- asf: 0.2.0 · actor: human
Task written.

## 2026-11-25 10:14 · plan · planned
- asf: 0.2.0 · actor: factory · duration: 10m · tokens: 66k · cost: $0.56
Wrote plan.md. A token bucket per key, held in the existing Redis.

## 2026-11-26 09:05 · approve · approved
- asf: 0.2.0 · actor: human
Approved by Sam Example.

## 2026-11-26 09:44 · implement · done
- asf: 0.2.0 · actor: factory · duration: 35m · tokens: 240k · cost: $2.05 · round: 1
Added the rate-limit middleware, per-key configuration and tests.

## 2026-11-26 09:52 · verify · failed
- asf: 0.2.0 · actor: factory · duration: 6m · round: 1 · cause: implementation 1
`go test ./...`: TestBurstAtBoundary fails: 601 requests pass in the first minute. Back to implement.

## 2026-11-26 10:20 · implement · done
- asf: 0.2.0 · actor: factory · duration: 21m · tokens: 130k · cost: $1.10 · round: 2
Fixed the off-by-one when the bucket refills at the window boundary.

## 2026-11-26 10:26 · verify · passed
- asf: 0.2.0 · actor: factory · duration: 5m · round: 2
`go test ./...` passed.
