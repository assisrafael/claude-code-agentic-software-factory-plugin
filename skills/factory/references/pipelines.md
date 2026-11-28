# Pipelines

A task's `type` in `task.md` picks its pipeline. A station with the same name does the same thing in every pipeline. Each station appends a log entry when it ends, with the fields line from [formats.md](formats.md), and records its result before the next station starts.

**Who runs a station:** stations marked with an agent run in that subagent, with a fresh context, given the task folder's path. The others run in the orchestrating session (`/asf:run`). Every agent, the reviewer included, writes its own log entry with `asf log`, without `duration`, `tokens` or `cost`, which the orchestrator measures and adds with `asf record`. The orchestrator learns the outcome from the files, not from what the agent returns. Which station a task needs next is computed by `asf next` from its status and its newest result entry.

**Dependencies:** a task whose `depends_on` tasks have not all landed is not planned or advanced (see the skill's Dependencies section).

**Rework:** when verify, review or check fails, a CI check fails, or a human requests changes, the task goes back to implement, fix or do, with the problem as input, and the next build is one more `round`. There is no limit: a task iterates until it is done. A build that was blocked and resumed after an unblock is the same round. Each entry that sends a task back records the `cause` of every problem (`plan`, `implementation` or `environment`, see [formats.md](formats.md)), so that rework can be traced to the plans and the stations that caused it.

**Budget:** a plan may set a `budget` of tokens, factory time (the sum of its stations' durations, not time spent waiting on a human), or both; `factory.md` may set a default; with neither, the task has no budget. After each station the orchestrator adds up the task's spend. When a budget is used up, the task becomes `blocked` with `kind: budget`, and the human raises the budget, gives guidance or cancels the task. A station that is running is never stopped, so the last station may go over by its own cost.

**Plan check:** every plan, including an amended one, goes to the **plan check** station before it reaches the human. The `reviewer` agent, in plan mode, verifies each answer in the plan's Checklist against the repository, the machine and the other open tasks ([plan-checklist.md](plan-checklist.md)). Findings, each naming its checklist item, send the plan back to the planner with the findings as input, and the next plan is one more `round` of the plan; there is no limit. A pass sets `planned`, and the task waits for `/asf:approve`. Plan check findings are caught before approval, so they are not rework and carry no `cause`.

**Retro:** the entry that sets a task to `done` is a `retro` entry, written by the orchestrator: its rounds, its rework by cause, its total tokens and time, and in plain words each **plan gap**, a problem with cause `plan` from a rework or a block, and what the plan should have said, with the checklist item that should have caught it (`items`), or `new` when none does: a `new` gap is a candidate for a checklist item. The planner reads recent retros when it plans the next task on the same products, so plan gaps become rarer.

## Feature request (`type: feature`)

```
plan ⇄ plan check → implement → verify → review → deliver → follow up → monitor
                       ↑                                         │
                       └──────────── change requests ────────────┘
```

| Station | Runs in | Input | Result | Next |
|---|---|---|---|---|
| plan | `planner` agent | `task.md`, `project.md`, its products' `product.md`, the repository; on a new round, the plan check's findings | `plan.md` with its Checklist answered | plan check |
| plan check | `reviewer` agent, plan mode | `plan.md`, the checklist, the repository, the machine, the other open tasks | pass, or findings by checklist item | pass → status `planned`, waits for `/asf:approve`; findings → plan |
| implement | `implementer` agent | `plan.md`, worktree, any failure or change request | commits on the task branch | verify |
| verify | orchestrator | plan's verification commands | pass or fail, with output | pass → review; fail → implement |
| review | `reviewer` agent | diff, `plan.md` | approve, or findings | approve → deliver; findings → implement |
| deliver | orchestrator | task branch | ready pull request, its URL in `log.md`; status `waiting` | follow up |
| follow up | orchestrator | the pull request | change requests (logged with `actor: human` and `findings`) or failing checks → implement; merged → monitor; closed unmerged → `cancelled` | |
| monitor | orchestrator | the plan's monitoring section | findings in `log.md`; problems become follow-up tasks | `done` when the period ends |

## Bug fix (`type: bug`)

```
reproduce → diagnose → plan ⇄ plan check → fix → verify → review → deliver → follow up → monitor
                                             ↑                                    │
                                             └───────── change requests ──────────┘
```

| Station | Runs in | Input | Result | Next |
|---|---|---|---|---|
| reproduce | `bug-investigator` agent | `task.md`, worktree | a failing test or exact steps, in `log.md` | diagnose; cannot reproduce → `blocked` |
| diagnose | `bug-investigator` agent | the reproduction | root cause with evidence, in `log.md`; `caused_by` set when the cause is a change a factory task delivered | plan |
| plan | `planner` agent | task, reproduction, root cause; on a new round, the plan check's findings | `plan.md` with root cause, fix approach and its Checklist answered | plan check |
| plan check | `reviewer` agent, plan mode | as for a feature; also checks the root cause and the regression test | | as for a feature |
| fix | `implementer` agent | as implement; keeps the reproduction as a regression test | commits on the task branch | verify |
| verify | orchestrator | as for a feature; the regression test must pass | | as for a feature |
| review | `reviewer` agent | also checks the fix addresses the root cause and nothing beyond | | as for a feature |
| deliver, follow up | orchestrator | as for a feature | | |
| monitor | orchestrator | the bug's symptoms named in the plan | symptoms gone → `done`; symptoms continue → back to diagnose, no new approval; other problems → follow-up tasks | |

Reproduce and diagnose run before approval, locally only. While the task has no plan yet it stays `draft`; the log shows which station it is at.

## Chore (`type: chore`)

For one-off work that is neither a feature nor a bug: a chore, a script to run, a dependency upgrade, a configuration change. It may change a repository, act outside one, or both.

```
plan ⇄ plan check → do → check → deliver
                    ↑      │
                    └──────┘ check fails
```

| Station | Runs in | Input | Result | Next |
|---|---|---|---|---|
| plan | `planner` agent | `task.md`, `project.md`, its products' `product.md`, the repository if the task names one; on a new round, the plan check's findings | `plan.md`, whose Deliverable says whether the result is a pull request or a report, with its Checklist answered | plan check |
| plan check | `reviewer` agent, plan mode | as for a feature; also checks that each action outside a worktree is named exactly | | as for a feature |
| do | `implementer` agent | `plan.md`, the worktree if there is a repository, any failure | commits on the task branch, and the plan's Allowed actions carried out, each recorded in `log.md` | check |
| check | `reviewer` agent | `plan.md`, the change or the actions' results | runs the plan's verification commands and checks every acceptance criterion against the actual result | pass → deliver; fail → do |
| deliver | orchestrator | the result | a pull request: as for a feature, then follow up, with no monitor; a report: the outcome written to `log.md`, status `done` | |

A chore's actions outside the worktree are the ones the plan's Allowed actions name, and no others: the approval is what authorizes them.

## Follow-up tasks

A station that finds work outside its plan creates a new task, in the same project (or ad hoc, for an ad hoc task), with `status: draft`, `parent: <id of this task>`, and a `task.md` describing what was found. It goes through planning and approval like any other task. The original task's status does not change.
