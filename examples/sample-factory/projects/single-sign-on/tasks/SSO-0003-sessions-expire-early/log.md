# Log

## 2026-11-12 08:45 · new · draft
- asf: 0.2.0 · actor: human
Task written.

## 2026-11-12 09:20 · reproduce · reproduced
- asf: 0.2.0 · actor: factory · duration: 28m · tokens: 120k · cost: $1.02
Added a failing test: a session used every 10 minutes is rejected after 60 minutes.

## 2026-11-12 09:41 · diagnose · diagnosed
- asf: 0.2.0 · actor: factory · duration: 17m · tokens: 95k · cost: $0.81
Root cause: session.go:112 sets the cookie's expiry from the identity provider's token lifetime
(1 hour) and never extends it on activity. Introduced by SSO-0001 (example/api#41).

## 2026-11-12 09:58 · plan · planned
- asf: 0.2.0 · actor: factory · duration: 8m · tokens: 52k · cost: $0.44
Wrote plan.md.

## 2026-11-12 13:10 · approve · approved
- asf: 0.2.0 · actor: human
Approved by Sam Example.

## 2026-11-12 13:31 · fix · blocked
- asf: 0.2.0 · actor: factory · duration: 15m · tokens: 98k · cost: $0.83 · attempt: 1/3 · kind: scope
Extending sessions on activity needs the identity provider's refresh tokens, which means
requesting the `offline_access` scope in `internal/auth/oidc.go`'s provider configuration.
The plan's scope covers only `internal/auth/session.go`. Decide whether to widen the scope,
or to keep sessions independent of the provider's tokens.
