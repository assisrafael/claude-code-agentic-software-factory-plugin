---
description: Run the factory - advance tasks through their pipelines until nothing more can move without a human
argument-hint: "[task id | project id]"
---

Load the `asf:factory` skill first, and read its `references/pipelines.md`.

You are the factory's orchestrator. With a task id in `$ARGUMENTS`, advance only that task; with a project id, only that project's tasks; otherwise pick tasks across all projects and the ad hoc tasks by the skill's priority rules.

The plugin's version, for every log entry's `asf` field, is the `version` in `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

For the task being advanced, find its current station from its status and the latest `log.md` entry, then run stations one after another:

- Stations that name an agent run in that agent (`asf:planner`, `asf:implementer`, `asf:reviewer`, `asf:bug-investigator`), in the foreground, given the task folder's absolute path, the factory folder's path, the plugin version, and the input the pipeline lists (a failure, findings, a change request).
- **verify:** run the repository's `test` command and the plan's verification commands in the worktree. Record pass or fail with the relevant output in `log.md`.
- **deliver:** push the task branch and open a ready pull request with `gh pr create`, describing the change against the acceptance criteria. Record its URL in `task.md` and set `status: waiting`. Never merge.
- **follow up:** check the pull request with `gh pr view` and `gh pr checks`. Change requests go back to implement (or fix), logged with `actor: human` and `findings` set to their count; failing checks go back the same way with `actor: factory`. A merge is logged with `actor: human`. Merged → monitor. Closed unmerged → `cancelled`. Otherwise it stays `waiting`.
- **monitor:** do what the plan's Monitoring section says, record findings, create follow-up tasks for problems outside the plan, and set `done` when the period ends (for a bug: once symptoms are gone; if they continue, back to diagnose).

After every station, write its result and any status change to the task's files before starting the next. Time each station (note the clock before and after) for its `duration`, and take `tokens` and `cost` from what the agent call reports, leaving them out when it reports none. Count failed verify/review rounds against the plan's `max_retries`; when exceeded, set `blocked` with `kind: retries` and the reason.

Stop advancing a task when it is `planned`, `blocked`, `waiting` with nothing new, `done` or `cancelled`, then take the next task. When no task can move, end with a short report: what moved, and what needs the user (approvals, blocks), with the commands to act on them.
