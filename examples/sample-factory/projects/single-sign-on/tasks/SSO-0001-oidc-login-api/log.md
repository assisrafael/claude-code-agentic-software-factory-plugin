# Log

## 2026-11-02 09:10 · new · draft
- asf: 0.2.0 · actor: human
Task written.

## 2026-11-02 09:24 · plan · planned
- asf: 0.2.0 · actor: factory · duration: 9m · tokens: 61k · cost: $0.52
Wrote plan.md. Sessions are stored server-side, keyed by an opaque cookie.

## 2026-11-02 11:40 · approve · approved
- asf: 0.2.0 · actor: human
Approved by Sam Example.

## 2026-11-02 12:18 · implement · done
- asf: 0.2.0 · actor: factory · duration: 31m · tokens: 210k · cost: $1.84 · round: 1
Added the /auth/oidc/callback endpoint, the session store and their tests.

## 2026-11-02 12:23 · verify · passed
- asf: 0.2.0 · actor: factory · duration: 4m · round: 1
`go test ./...` passed.

## 2026-11-02 12:35 · review · changes
- asf: 0.2.0 · actor: factory · duration: 10m · tokens: 72k · cost: $0.61 · round: 1 · findings: 1 · cause: implementation 1
1. session.go:88: the state parameter is not checked against the one sent, so the callback accepts any login.
The plan requires it (criterion 2): implementation.

## 2026-11-02 12:51 · implement · done
- asf: 0.2.0 · actor: factory · duration: 12m · tokens: 84k · cost: $0.70 · round: 2
Checked the state parameter; added a test for a mismatched state.

## 2026-11-02 12:56 · verify · passed
- asf: 0.2.0 · actor: factory · duration: 4m · round: 2
`go test ./...` passed.

## 2026-11-02 13:04 · review · approved
- asf: 0.2.0 · actor: factory · duration: 7m · tokens: 55k · cost: $0.47 · round: 2 · findings: 0
All four acceptance criteria met.

## 2026-11-02 13:07 · deliver · waiting
- asf: 0.2.0 · actor: factory · duration: 2m
Opened https://github.com/example/api/pull/41.

## 2026-11-03 10:30 · follow up · changes
- asf: 0.2.0 · actor: human · round: 2 · findings: 2 · cause: plan 1, implementation 1
Review asked to log failed logins, and to rename `sid` to `session_id` in the cookie.
Logging failed logins is not in the plan: plan. The cookie name is in criterion 3: implementation.

## 2026-11-03 10:52 · implement · done
- asf: 0.2.0 · actor: factory · duration: 14m · tokens: 90k · cost: $0.76 · round: 3
Logged failed logins at warning level; renamed the cookie.

## 2026-11-03 10:57 · verify · passed
- asf: 0.2.0 · actor: factory · duration: 4m · round: 3
`go test ./...` passed.

## 2026-11-03 11:05 · review · approved
- asf: 0.2.0 · actor: factory · duration: 6m · tokens: 41k · cost: $0.35 · round: 3 · findings: 0
Change requests addressed.

## 2026-11-03 11:06 · follow up · waiting
- asf: 0.2.0 · actor: factory · duration: 1m
Pushed; asked for another review.

## 2026-11-04 09:15 · follow up · merged
- asf: 0.2.0 · actor: human
Merged by Sam Example.

## 2026-11-05 09:15 · monitor · passed
- asf: 0.2.0 · actor: factory · duration: 3m
24 hours after deploy: 1,204 logins, no errors from the callback.

## 2026-11-05 09:16 · retro · done
- asf: 0.2.0 · actor: factory · rounds: 3 · rework: 2 · cause: plan 1, implementation 2 · tokens: 613k · cost: $5.25 · time: 1h47m
Plan gap: the plan did not ask for failed logins to be logged, and the human review did.
Plans touching authentication on the API should state what is logged on failure.
