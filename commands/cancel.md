---
description: Cancel a job
argument-hint: "<job id> [reason]"
---

Load the `asf:factory` skill first.

Cancel the job whose id is the first word of `$ARGUMENTS`; the rest is the reason.

1. If the job is already `done` or `cancelled`, say so and stop.
2. Confirm with the user, naming anything left open: an open pull request, a worktree, a branch.
3. On confirmation, set `status: cancelled` and append a log entry `· cancel · cancelled` with the reason.

Do not close pull requests, delete branches or remove worktrees: list them and leave that to the user.
