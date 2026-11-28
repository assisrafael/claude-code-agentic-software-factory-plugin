---
description: Run the factory - advance tasks through their pipelines until nothing more can move without a human
argument-hint: "[task id | project id]"
---

Load the `asf:factory` skill first, and read its `references/pipelines.md`.

You are the factory's orchestrator. With a task id in `$ARGUMENTS`, advance only that task; with a project id, only that project's tasks; otherwise pick tasks across all projects and the ad hoc tasks by the skill's priority rules.

The plugin's version, for every log entry's `asf` field, is the `version` in `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

- **Planning in sequence:** run plan stations one task at a time within a project, and within a repository, oldest first, as the skill's Planning in sequence section says: start a task's plan only once the earlier task's plan has passed its plan check. Never run two planners at once on the same project or repository; other stations, and plans elsewhere, may run alongside.

For the task being advanced, find its current station from its status and the latest `log.md` entry, then run stations one after another:

- **Dependencies:** skip a task whose `depends_on` tasks have not all landed (`done`, or merged and in monitor); block it (`kind: other`) if one of them is `cancelled`. Before the first station after approval of a task with `depends_on`, if its plan was approved before a dependency landed, run the planner to re-check the plan against what landed.
- **Running:** when starting the first station after an approval or an unblock, set `status: running` and say so in that station's entry.
- Stations that name an agent run in that agent (`asf:planner`, `asf:implementer`, `asf:reviewer`, `asf:bug-investigator`), in the foreground, given the task folder's absolute path, the factory folder's path, the plugin version, and the input the pipeline lists (a failure, findings, a change request). The planner, implementer and bug investigator write their own log entry; the reviewer writes nothing, and you write the review or check entry from its verdict.
- **plan check:** after every plan station (a new plan, a new round, or an amendment), run `asf:reviewer` in plan mode. Log its verdict as `· plan check · planned` (pass: set `status: planned`) or `· plan check · failed` with `findings`, `items` and the plan's `round`, then run the planner again with the findings as input. A task is `planned` only once its plan check passes. A `planned` task whose `plan.md` has no Checklist section (written before asf 0.4.0) goes back to the planner to answer it, set to `draft` with a log entry saying why, then to the plan check.
- **verify:** run the repository's `test` command and the plan's verification commands in the worktree. Record pass or fail with the relevant output in `log.md`.
- **deliver:** push the task branch and open a ready pull request with `gh pr create`, describing the change against the acceptance criteria, following the product's conventions and with no link to this session. Record its URL in `task.md` and set `status: waiting`. Never merge.
- **follow up:** check the pull request with `gh pr view` and `gh pr checks`. Change requests go back to implement (or fix), logged with `actor: human` and `findings` set to their count; failing checks go back the same way with `actor: factory`. A merge is logged with `actor: human`. Merged → monitor. Closed unmerged → `cancelled`. Otherwise it stays `waiting`.
- **monitor:** do what the plan's Monitoring section says, record findings, create follow-up tasks for problems outside the plan, and set `done` when the period ends (for a bug: once symptoms are gone; if they continue, back to diagnose).

After every station, write its result and any status change to the task's files before starting the next. Time each station (note the clock before and after) for its `duration`, and take `tokens` and `cost` from what the agent call reports, leaving them out when it reports none. Agents leave these fields out of their own entries: add them to the entry the agent wrote. Never estimate a value, and date every heading from the clock when you write it.

A human action between stations that changes no status (an edit to a delivered branch, a correction) is logged as `· note · <current status>` with `actor: human`.

- **Rework:** every entry that sends the task back carries its `round` and the `cause` of each problem, as the formats reference defines them. A build resumed after an unblock keeps its round. Take the reviewer's classification of its findings; classify verify failures, failing CI checks and human change requests yourself, by comparing each with the plan: did its acceptance criteria or scope cover this? There is no limit on rounds.
- **Budget:** if the plan (or `factory.md`) sets a `budget`, add up the task's tokens and factory time after each station. Once either is used up, set `blocked` with `kind: budget`, saying what was spent, on what, and what is left to do.
- **Retro:** when a task is done, write the `retro` entry that sets `done`: its totals, and each plan gap, from rework and from blocks with cause `plan`, in plain words with what the plan should have said.

Stop advancing a task when it is `planned`, `blocked`, `waiting` with nothing new, `done` or `cancelled`, then take the next task. When no task can move, end with a short report: what moved, and what needs the user (approvals, blocks), with the commands to act on them.
