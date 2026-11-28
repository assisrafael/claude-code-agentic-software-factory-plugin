---
description: Cancel a task
argument-hint: "<task id> [reason]"
---

Load the `asf:factory` skill first. Find the task by its id, as the skill's Ids section says.

Cancel the task whose id is the first word of `$ARGUMENTS`; the rest is the reason.

1. If the task is already `done` or `cancelled`, say so and stop.
2. Confirm with the user, naming anything left open: an open pull request, a worktree, a branch.
3. On confirmation, run `node ${CLAUDE_PLUGIN_ROOT}/bin/asf.mjs log <task> cancel cancelled --actor human --status cancelled --text "<reason>"`.

Do not close pull requests, delete branches or remove worktrees: list them and leave that to the user.
