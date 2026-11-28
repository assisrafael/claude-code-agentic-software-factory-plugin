# Pipelines

A job's `type` in `job.md` picks its pipeline. A station with the same name does the same thing in every pipeline. Each station appends a log entry when it starts and when it ends, and records its result before the next station starts.

**Who runs a station:** stations marked with an agent run in that subagent, with a fresh context, given the job folder's path. The others run in the orchestrating session (`/asf:run`).

**Retries:** when verify or review fails, the job goes back to implement (or fix) with the failure as input. After the package's `max_retries` failed rounds in a row (default 3), the job becomes `blocked`.

## Feature request (`type: feature`)

```
plan → implement → verify → review → deliver → follow up → monitor
         ↑                                         │
         └──────────── change requests ────────────┘
```

| Station | Runs in | Input | Result | Next |
|---|---|---|---|---|
| plan | `planner` agent | `job.md`, the repository | `package.md`; status `packaged` | waits for `/asf:approve` |
| implement | `implementer` agent | `package.md`, worktree, any failure or change request | commits on the job branch | verify |
| verify | orchestrator | package's verification commands | pass or fail, with output | pass → review; fail → implement |
| review | `reviewer` agent | diff, `package.md` | approve, or findings | approve → deliver; findings → implement |
| deliver | orchestrator | job branch | ready pull request, its URL in `log.md`; status `waiting` | follow up |
| follow up | orchestrator | the pull request | change requests or failing checks → implement; merged → monitor; closed unmerged → `cancelled` | |
| monitor | orchestrator | the package's monitoring section | findings in `log.md`; problems become follow-up jobs | `done` when the period ends |

## Bug fix (`type: bug`)

```
reproduce → diagnose → plan → fix → verify → review → deliver → follow up → monitor
                               ↑                                    │
                               └───────── change requests ──────────┘
```

| Station | Runs in | Input | Result | Next |
|---|---|---|---|---|
| reproduce | `bug-investigator` agent | `job.md`, worktree | a failing test or exact steps, in `log.md` | diagnose; cannot reproduce → `blocked` |
| diagnose | `bug-investigator` agent | the reproduction | root cause with evidence, in `log.md` | plan |
| plan | `planner` agent | job, reproduction, root cause | `package.md` with root cause and fix approach; status `packaged` | waits for `/asf:approve` |
| fix | `implementer` agent | as implement; keeps the reproduction as a regression test | commits on the job branch | verify |
| verify | orchestrator | as for a feature; the regression test must pass | | as for a feature |
| review | `reviewer` agent | also checks the fix addresses the root cause and nothing beyond | | as for a feature |
| deliver, follow up | orchestrator | as for a feature | | |
| monitor | orchestrator | the bug's symptoms named in the package | symptoms gone → `done`; symptoms continue → back to diagnose, no new approval; other problems → follow-up jobs | |

Reproduce and diagnose run before approval, locally only. While the job has no package yet it stays `draft`; the log shows which station it is at.

## Follow-up jobs

A station that finds work outside its package creates a new job folder with `status: draft`, `parent: <id of this job>`, and a `job.md` describing what was found. It goes through packaging and approval like any other job. The original job's status does not change.
