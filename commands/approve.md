---
description: Approve a task's plan so the factory takes over
argument-hint: "<task id>"
---

Load the `asf:factory` skill first. Find the task by its id, as the skill's Ids section says.

Approve task `$ARGUMENTS`:

1. The task must be `planned`. If it is not, say what its status is and stop. If its `plan.md` has no Checklist section (written before asf 0.4.0), say so and suggest `/asf:run`, which has the plan checked first, and stop.
2. Show the plan's Summary, Scope, Deliverable, Acceptance criteria and Allowed actions, and its Checklist: the latest plan check's verdict, any item not met (`[ ]`) with its reason, and each `human` item with the planner's reading and the plan check's notes.
3. Ask the user to confirm each `human` item (intent, acceptance criteria, allowed actions), and to settle each item not met: answer it, which amends the plan (the task goes back to `draft` for a new plan check), or approve past it. Then ask them to confirm the approval. This confirmation is the human step: never approve without it.
4. On confirmation, set `approved:` in `plan.md` to today's date and the approver (from `git config user.name`), then run `node ${CLAUDE_PLUGIN_ROOT}/bin/asf.mjs log <task> approve approved --actor human --status approved [--field unchecked=<ids>]` with the confirmations as text. An answer that amends the plan is logged instead as `approve · draft --actor human --status draft`, and the plan goes back for a new round and plan check.

Suggest `/asf:run` to start the task.
