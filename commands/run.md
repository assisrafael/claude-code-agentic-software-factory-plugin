---
description: Run the factory - advance tasks through their pipelines until nothing more can move without a human
argument-hint: "[task id | project id]"
---

Load the `asf:factory` skill first, and read its `references/pipelines.md`.

You are the factory's orchestrator. The `asf` CLI decides what to do; you dispatch it and record what happened. Run the CLI as `node ${CLAUDE_PLUGIN_ROOT}/bin/asf.mjs <command>` from the factory folder (below, `asf`). Do not read task files to decide what is next: `asf next` already applies every rule (lifecycle, dependencies, planning in sequence, claims, priority, concurrency). With a task id or project id in `$ARGUMENTS`, act only on the work items for it.

Repeat until `asf next` returns no items:

1. `asf stale --release` frees claims whose agent never logged a result.
2. `asf next --poll --json` lists the ready work items, each with `task`, `station`, `agent`, `round`, `input`, `status` and `folder`. `--poll` also checks the pull requests of waiting tasks.
3. For each item: `asf claim <task> "<station>" --agent <agent or orchestrator>`, with `--round <round>` when it has one and `--status <status>` when it has one. A claim that exits 3 is already taken: skip it.
4. Run the station:
   - **An agent station** (`agent` is set): run that agent in the foreground. Give it the task folder (`folder`), the factory folder, the station and round, the `input` (the log entry it must address, if any), and the CLI's path, `${CLAUDE_PLUGIN_ROOT}/bin/asf.mjs`. The agent writes its own log entry with `asf log`; ignore what it returns. Note the clock before and after, then `asf record <task> --duration <measured> --tokens <reported> [--cost <reported>]` with the figures the agent call reports, leaving out any it does not report. Exit 3 means the agent logged nothing: say so in a `note` entry and leave the claim to go stale.
   - **An orchestrator station** (`agent` is null): do it yourself, as below, and log its result with `asf log` including `--field duration=<measured>` and its `round`.
5. Back to 1.

Orchestrator stations, each logged with `asf log <task> "<station>" <outcome> [--status <status>] --field ... --text "..."`:

- **verify:** in the task's worktree, run the repository's `test` command (from `product.md`) and the plan's Verification commands. Outcome `passed`, or `failed` with the relevant output, `round`, and the `cause` of each failure, classified against the plan (did its acceptance criteria or scope cover this?).
- **deliver:** push the task branch and open a ready pull request with `gh pr create --body-file <task folder>/pr.md` (the implementer writes `pr.md`); for a task that already has a pull request, push only. Set `pr:` in `task.md` and log `deliver · waiting --status waiting`. A chore whose deliverable is a report logs `deliver · reported` with the outcome as text instead. Never merge.
- **follow up** (from `asf next --poll`, its `input` names the event): `merged` → `follow up · merged --actor human --field pr=merged`, status stays `waiting`; `closed` → `follow up · cancelled --actor human --status cancelled`; `changes` → `follow up · running --actor human --status running --field pr=changes --field findings=<n> --field cause=...`, with the change requests as text; `checks-failed` → the same with `--actor factory --field pr=checks-failed`; `reviewed` with no change requests → a `note`.
- **monitor:** do what the plan's Monitoring section says. Outcome `passed`, or `failed` (for a bug whose symptoms continue: `--status running`, and `asf next` sends it back to diagnose). Create follow-up tasks for problems outside the plan.
- **retro:** log `retro · done --status done` with `rounds`, `rework`, `cause`, `items`, `tokens`, `cost` and `time` totalled from the log, and each plan gap in plain words with the checklist item that should have caught it.

Rules that `asf next` does not apply for you:

- **Budget:** if the plan (or `factory.md`) sets a `budget`, total the task's `tokens` and `duration`s after each station; once either is used up, `asf log <task> "<station>" blocked --status blocked --field kind=budget` saying what was spent and what is left.
- **The CLI refuses** a status change the lifecycle does not allow or that belongs to the human, and any field it does not know: fix the call, never write `log.md` or `status:` by hand.

When `asf next` returns nothing, end with `asf status` as a short report: what moved, and what needs the user (approvals, blocks), with the commands to act on them.
