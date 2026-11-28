---
name: factory
description: Rules, folder layout, task lifecycle, metrics and file formats of an agentic software factory. Load it before any asf command or station works on a factory folder, and whenever you read or change a factory.md, product.md, project.md, or a task's task.md, plan.md or log.md.
---

# Agentic software factory

The session runs inside a **factory folder**: the folder that holds `factory.md`. That folder holds this factory's data; the plugin holds only the machinery. Never read or write another factory's folder.

A factory knows two things apart:

- A **product** is what gets built and kept: its vision, its repositories and its conventions. It has no tasks of its own and no end.
- A **project** is an effort with an outcome and a timeline: it starts, has a target date, and is closed one day. It holds the **tasks** that reach its outcome, and works on zero or more products: `pa-foundation` works on `personal-assistant`, while a project like `sso` may span several.
- An **ad hoc task** belongs to no project: one-off work with no outcome to reach and no end date, such as rotating a key or upgrading a CI image. Ad hoc tasks live in the factory's top-level `tasks/` folder.

A task is a `feature`, a `bug` or a `chore` (one-off work that is neither), and its type picks its pipeline.

## Rules

These rules hold at every station. When a rule and a convenience disagree, the rule wins.

1. **Approval is the boundary.** After approval, touch only what the approved `plan.md` names: its repository, its scope, its allowed actions. Anything else blocks the task (`blocked`, reason in `log.md`). Before approval, only reproduce and diagnose may run code, and only locally in an isolated worktree, with nothing leaving the machine.
2. **Never merge.** Open pull requests ready for review; merging is always a human decision. Never push to a default branch, never force-push a branch you did not create, never close a human's pull request.
3. **State lives in files.** Every status change and every station result is written to the task's files before moving on, so a restarted session picks up from the files alone. Never rely on session memory for task state.
4. **Never give up.** A task ends only as `done`, or as `cancelled` by a human. When the factory cannot continue, the task becomes `blocked`, never abandoned.
5. **Work in isolation.** Code changes happen in a git worktree under the factory's `worktrees/` folder, never in the repository's main checkout. Before a task has a worktree, read the main checkout without changing it: no git command that writes to it (`checkout`, `switch`, `stash`, `add`, `reset`, `pull`); prefer `git show <branch>:<path>` and `git ls-tree`, since other stations may be reading it at the same time.
6. **Measure everything, invent nothing.** Every log entry carries the fields line defined in [references/formats.md](references/formats.md), so the factory's metrics can be computed from the logs alone. A value nobody measured is left out, never estimated: an agent leaves `duration`, `tokens` and `cost` to the orchestrator, which measures each agent call, and every heading's time is the clock's when the entry is written.

## Folder layout

```
<factory>/
├── factory.md                     # settings and priority
├── worktrees/                     # git worktrees, one per task (not versioned)
│   └── <task id>/
├── products/
│   └── <product name>/
│       └── product.md             # vision, repositories, conventions
├── projects/
│   └── <project name>/
│       ├── project.md             # id, outcome, timeline, the products it works on
│       └── tasks/
│           └── <task id>-<slug>/
│               ├── task.md        # what is wanted, plus the task's status
│               ├── plan.md        # the plan the human approves
│               └── log.md         # what happened at each station, append-only
└── tasks/                         # ad hoc tasks, laid out like a project's
    └── <task id>-<slug>/
```

A task's folder holds the same three files wherever it lives.

## Ids

- **A project's id** is 2 to 6 capital letters, unique in the factory, set in its `project.md`: `WAPO` for a project named `web-app-poc`. It is fixed for the project's life, since its task ids contain it. The project's folder is named after the project's name, as a product's folder is after the product's: lowercase kebab-case. Products need no other id.
- **A task's id** is its project's id, a dash, and a four-digit, zero-padded number counted within that project: `WAPO-0001`, `WAPO-0002`. The next number is one more than the highest in that project.
- **An ad hoc task's id** is `T` and a six-digit, zero-padded number counted across the top-level `tasks/` folder: `T000001`, `T000002`. Six digits, because ad hoc tasks never end, while a project's four digits only need to last until it closes. It never collides with a project task's id, which has a dash and a prefix of at least two letters.

A task id is unique across the factory, so a task is found by its id alone, at `projects/*/tasks/<task id>-*/` or `tasks/<task id>-*/`, and commands take it without naming the project. Ids are matched without regard to case or leading zeros: `wapo-1` and `WAPO-0001` name the same task, as do `t1` and `T000001`.

## Lifecycle

```
draft → (plan, plan check) → planned → approved → running ⇄ waiting
                                 ⇅
                              blocked
running → done
any status → cancelled
```

A task stays `draft` while its plan is written and checked: `planned` means the plan passed the plan check and waits for the human. The status lives in the `status` field of `task.md`'s frontmatter. Whoever changes it also appends a log entry saying why. The orchestrator sets `running` when it starts the first station after an approval or an unblock, and says so in that station's entry. Only a human moves a task to `approved` (with `/asf:approve`), out of `blocked` (with `/asf:unblock`) or to `cancelled` (with `/asf:cancel`, or by closing the pull request unmerged).

## Dependencies

A task can depend on others: `depends_on` in `task.md` lists the ids of tasks whose change must land first. A dependency has **landed** when that task is `done`, or its pull request is merged and it is in monitor.

- Until every dependency has landed, the factory neither plans nor advances the task. It keeps its status, and `/asf:status` shows what it waits for.
- A dependency that is `cancelled` blocks the task (`kind: other`): the human decides whether it still makes sense.
- A plan written before a dependency landed is checked again before its first station after approval: the planner compares it with what landed and amends it if it no longer fits, which returns the task to `draft` for a new plan check.

## Picking the next task

Among tasks the factory can advance (`draft`, `approved`, `running`, and `waiting` tasks whose outside event happened, with every dependency landed), across all projects and the ad hoc tasks (in a closed project, only tasks already approved):

1. Bug fixes before features and chores.
2. Then by priority, the order of `factory.md`'s list, where `ad hoc` stands for the ad hoc tasks.
3. Then oldest first (lowest number in its project, or among the ad hoc tasks).

A running task is never interrupted for a higher-priority one.

## Planning in sequence

Plans within a project are written **one at a time**, oldest task first, and so are plans of tasks on the same repository. Each plan is written knowing the earlier ones: the planner reads the plans of the earlier open tasks, approved or not, and builds on them rather than beside them, so two plans never decide the same thing differently. A task's plan starts only once the plan before it in that order has passed its plan check. Plans of tasks in different projects on different repositories may be written in parallel.

Tasks are written the same way: a new task is written after reading the project's existing tasks, so it neither repeats nor contradicts them, and says which of them it builds on (`depends_on`).

## The asf CLI

The rules above are implemented in the plugin's CLI, `bin/asf.mjs`, which every station and command uses instead of reading or writing the files by hand. Run it with Node from the factory folder: `node <plugin>/bin/asf.mjs <command>`; `--json` gives machine-readable output, and exit codes are 0 ok, 1 validation errors, 2 refused, 3 conflict.

| Command | What it does |
|---|---|
| `asf next [--poll] [--all]` | The ready work items, `{ task, station, agent, round, input, status, folder }`, after every rule: lifecycle, dependencies, planning in sequence, claims, priority and the `concurrency` limit |
| `asf claim <task> <station>` | Marks a work item as taken (a log entry with a `claim` field); refuses a second claim |
| `asf log <task> <station> <outcome>` | The only way to write a log entry: clock time, plugin version, valid fields, and a status change only along the lifecycle and only by its owner |
| `asf record <task> --duration … --tokens …` | Adds the orchestrator's measurements to the entry an agent wrote |
| `asf stale [--release]` | Claims that never got a result |
| `asf poll` | Pull request events of waiting tasks: merged, closed, changes, checks-failed |
| `asf status [task]` | Each task's state, next station and what it waits for |
| `asf validate` | Every factory file against the formats |

**Who owns a status.** The factory moves tasks that are `draft`, `approved`, `running` or `waiting`; the human moves tasks that are `planned` or `blocked`, and cancels. So the factory and a human never act on the same task at once, and a human's answer becomes the factory's work by changing the status. The CLI refuses a status change by the wrong owner.

## References

- Pipelines, station by station: [references/pipelines.md](references/pipelines.md)
- Formats of `factory.md`, `product.md`, `project.md`, `task.md`, `plan.md` and `log.md`: [references/formats.md](references/formats.md)
- The checklist every plan is held to before approval: [references/plan-checklist.md](references/plan-checklist.md)
- Productivity and quality metrics, and how each is computed: [references/metrics.md](references/metrics.md)
