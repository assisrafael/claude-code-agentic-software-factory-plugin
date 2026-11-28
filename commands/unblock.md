---
description: Unblock a blocked task with guidance or an amended plan
argument-hint: "<task id> [guidance]"
---

Load the `asf:factory` skill first. Find the task by its id, as the skill's Ids section says.

Unblock the task whose id is the first word of `$ARGUMENTS`; the rest is the user's guidance.

1. The task must be `blocked`. If not, say what its status is and stop.
2. Show the reason from the latest `blocked` entry in `log.md`. When it lists several problems, settle each one.
3. If no guidance was given, ask for it.
4. Decide with the user which kind of unblock this is:
   - **Guidance within the plan:** run `node ${CLAUDE_PLUGIN_ROOT}/bin/asf.mjs log <task> unblock running --actor human --status running --field kind=<kind>` with the guidance quoted as text. The next station reads it from the log.
   - **The plan must change** (more scope, other allowed actions): amend `plan.md` accordingly, answer the affected Checklist items again, clear `approved:`, and log `unblock · draft --actor human --status draft --field kind=<kind>`. The amendment counts against plan acceptance. The next `/asf:run` runs the plan check, and the task then needs `/asf:approve` again.
   - **Budget used up** (`kind: budget`): raise the plan's `budget` (or clear it), and log `unblock · running --actor human --status running --field kind=budget` saying so. Raising a budget is not an amendment, and needs no new approval.
   - **A blocked draft** (unreproducible bug, unclear task): log `unblock · draft --actor human --status draft` with the information as text.

Suggest `/asf:run` to continue.
