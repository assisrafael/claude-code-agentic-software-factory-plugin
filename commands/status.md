---
description: Show the factory's jobs and what each needs
argument-hint: "[job id]"
---

Load the `asf:factory` skill first.

With a job id in `$ARGUMENTS`, show that job: its title, type, status, repo, branch, pull request, and its last few log entries.

Otherwise list every job in `jobs/` as a table: id, title, type, status, and the latest log entry's station and outcome. Order the jobs that need the user first (`packaged` waiting for approval, `blocked` with its reason), then the rest in the order the factory would take them. Read only; change nothing.
