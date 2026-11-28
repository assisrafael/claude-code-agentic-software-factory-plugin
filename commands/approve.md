---
description: Approve a job's package so the factory takes over
argument-hint: "<job id>"
---

Load the `asf:factory` skill first.

Approve job `$ARGUMENTS`:

1. The job must be `packaged`. If it is not, say what its status is and stop.
2. Show the package's Summary, Scope, Deliverable, Acceptance criteria and Allowed actions, and ask the user to confirm the approval. This confirmation is the human step: never approve without it.
3. On confirmation, set `approved:` in `package.md` to today's date and the approver (from `git config user.name`), set `status: approved` in `job.md`, and append a log entry `· approve · approved`.

Suggest `/asf:run` to start the job.
