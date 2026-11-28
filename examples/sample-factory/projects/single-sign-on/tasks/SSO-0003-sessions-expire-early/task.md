---
id: SSO-0003
type: bug
status: blocked
repo: api
created: 2026-11-12
parent: 
depends_on:
caused_by: SSO-0001
branch: asf/SSO-0003-sessions-expire-early
pr: 
---

# Sessions expire after 1 hour

Users signed in with SSO are sent back to the sign-in page after about an hour, even while
they are using the app. Sessions should last until 8 hours of inactivity.
