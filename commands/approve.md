---
description: Approve a task's plan so the factory takes over
argument-hint: "<task id>"
---

Load the `asf:factory` skill first. Find the task by its id, as the skill's Ids section says.

Approve task `$ARGUMENTS`:

1. The task must be `planned`. If it is not, say what its status is and stop.
2. Show the plan's Summary, Scope, Deliverable, Acceptance criteria and Allowed actions, and ask the user to confirm the approval. This confirmation is the human step: never approve without it.
3. On confirmation, set `approved:` in `plan.md` to today's date and the approver (from `git config user.name`), set `status: approved` in `task.md`, and append a log entry `· approve · approved` with `actor: human`.

Suggest `/asf:run` to start the task.
