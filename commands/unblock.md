---
description: Unblock a blocked task with guidance or an amended plan
argument-hint: "<task id> [guidance]"
---

Load the `asf:factory` skill first. Find the task by its id, as the skill's Ids section says.

Unblock the task whose id is the first word of `$ARGUMENTS`; the rest is the user's guidance.

1. The task must be `blocked`. If not, say what its status is and stop.
2. Show the reason from the latest `blocked` entry in `log.md`.
3. If no guidance was given, ask for it.
4. Decide with the user which kind of unblock this is:
   - **Guidance within the plan:** append a log entry `· unblock · running` with `actor: human` and the block's `kind`, quoting the guidance, and set `status: running`. The next station reads it from the log.
   - **The plan must change** (more scope, other allowed actions): amend `plan.md` accordingly, clear `approved:`, set `status: planned`, and append a log entry `· unblock · planned` with `actor: human`. The amendment counts against plan acceptance. The task then needs `/asf:approve` again.
   - **A blocked draft** (unreproducible bug, unclear task): add the information to the log, set `status: draft`.

Suggest `/asf:run` to continue.
