# Agentic Software Factory Claude Code Plugin (`asf`)

A [Claude Code](https://claude.com/claude-code) plugin that turns a Claude session into an **agentic software factory**: you describe work, approve a plan, and the factory delivers it autonomously.

## The idea

A software factory works like a production line:

1. You write a **task**: what you want done, in plain Markdown.
2. The factory turns it into a **plan**: what will be done, its scope, the expected deliverable and its acceptance criteria.
3. You **approve** the plan.
4. From then on the factory works **fully autonomously**, moving the task through a **pipeline** of stations until the **deliverable** meets the plan's acceptance criteria.

Approval is the only human step before delivery. The plan defines what the factory is allowed to do; anything outside it blocks the task until you unblock it.

## Plugin vs. factory

The plugin and the factories are kept separate:

- **The plugin** (this repository) is the machinery: commands, agents, and rules. It holds no factory data.
- **A factory** is a separate folder that holds one factory's data: its products, its projects and their tasks. You start a Claude session inside that folder, and that session runs that factory.

```
workspace/
├── claude-code-agentic-software-factory-plugin/   # this plugin
└── sample-factory/                                # a factory: its own folder, its own data
```

Each factory is independent and self-contained: it knows nothing about other factories. Running several factories in parallel means running several sessions, one per factory folder.

## Products and projects

A factory keeps two things apart:

- A **product** is what the factory builds and keeps: a web app, a library, this plugin. It has a vision, repositories and conventions, and it has no end.
- A **project** is an effort with an outcome, such as *build the foundation of the web app* or *add a finance module*. It holds the **tasks** that reach that outcome, and it is closed when the outcome is reached.

A project works on zero or more products. Most work on one; a project like *single sign-on across all apps* may span several. Some work belongs to no project at all: rotating a token, fixing a shell alias, a one-off script. Every factory has the `ADHOC` project for that, with no product, where each task names its own repository or none.

One factory can hold several products and projects, and one session serves them all.

## Factory folder

```
sample-factory/
├── factory.md                    # settings, and the projects in priority order
├── worktrees/                    # isolated git worktrees, one per task (not versioned)
├── products/
│   └── web-app/
│       └── product.md            # vision, repositories and conventions
└── projects/
    ├── web-app-themes/
    │   ├── project.md            # id (THEME), outcome, the products it works on
    │   └── tasks/
    │       └── THEME-0001-dark-mode/
    │           ├── task.md       # written by you: what you want; also holds the task's status
    │           ├── plan.md    # written by the factory, approved by you
    │           └── log.md        # what happened at each station, with its metrics
    └── adhoc/                    # id ADHOC: one-off tasks
```

Each project has a short id of 2 to 6 capital letters, unique in the factory: `WAPO` for a project named `web-app-poc`. Its tasks are numbered within the project and carry its id: `WAPO-0001`, `WAPO-0002`. So a task is named by its id alone, and the id says which project it belongs to.

Everything is Markdown, so a factory's state can be read, edited and versioned like any other text.

[`examples/sample-factory`](examples/sample-factory) shows a factory with one planned task.

## Install and use

```
/plugin marketplace add assisrafael/claude-code-agentic-software-factory-plugin
/plugin install asf@asf
```

Then, from a Claude session started inside a factory folder:

| Command | What it does |
|---|---|
| `/asf:init` | Turns the current folder into a factory, with the `ADHOC` project |
| `/asf:product <product> [repo ...]` | Adds a product with its repositories, or shows one |
| `/asf:project <project> [product ...]` | Starts a project on some products, or shows one; `<id> close` closes it |
| `/asf:new [project] <request>` | Writes a new task as a `draft` |
| `/asf:run [task]` | Advances tasks through their pipelines until nothing moves without you |
| `/asf:approve <task>` | Approves a `planned` task's plan |
| `/asf:unblock <task> [guidance]` | Unblocks a `blocked` task, with guidance or an amended plan |
| `/asf:cancel <task> [reason]` | Cancels a task |
| `/asf:status [task \| project]` | Lists tasks, with what needs you first |
| `/asf:metrics [project] [since date] [by ...]` | Computes the factory's productivity and quality metrics |

The stations run in the plugin's agents: `planner`, `implementer`, `reviewer` and `bug-investigator`. The rules and file formats they all follow are in the [`factory` skill](skills/factory/SKILL.md).

## Task lifecycle

```
draft → planned → approved → running ⇄ waiting
                                 ⇅
                              blocked

running → done
any status → cancelled
```

| Status | Meaning |
|---|---|
| `draft` | `task.md` was written, by you or, for a follow-up task, by the factory |
| `planned` | The factory wrote `plan.md` and is waiting for your approval |
| `approved` | You approved the plan; the factory takes over |
| `running` | The task is moving through the pipeline |
| `waiting` | The task is waiting for something outside the factory, such as a pull request review, a merge or a deployment, and resumes when it happens |
| `blocked` | The factory cannot continue on its own and needs a human: for example, tests or review kept failing after the allowed retries, or the work needs something the plan does not allow. The reason is recorded in `log.md` |
| `done` | The task's expectations were met: its deliverable exists and satisfies the plan's acceptance criteria |
| `cancelled` | A human stopped the task: for example, by cancelling it or by closing its pull request without merging |

`waiting` and `blocked` are different: a `waiting` task resumes by itself when the outside event happens, while a `blocked` task stays put until a human unblocks it, by giving guidance or by amending and re-approving the plan. If the task should not continue, the human cancels it instead.

The factory never gives up on a task by itself: a task ends only as `done` or as `cancelled` by a human.

What a task delivers depends on its pipeline: a feature request delivers a merged feature, while an investigation might deliver a report. The plan states the expected deliverable and its acceptance criteria, and `done` means both are met.

### Follow-up tasks

A task can create **follow-up tasks** for work it discovers but that is outside its plan, such as a problem found while monitoring a deployment. A follow-up starts as a `draft` linked to the task that created it, and goes through the same planning and approval as any other task. Creating a follow-up does not change the status of the original task.

## Pipelines

Each task type has its own pipeline. Stations with the same name do the same thing in every pipeline.

### Feature request

```
plan → implement → verify → review → deliver → follow up → monitor
         ↑                                         │
         └──────────── change requests ────────────┘
```

| Station | What it does |
|---|---|
| **plan** | Reads the task and the target repository, writes the plan for approval |
| **implement** | Builds the feature in an isolated worktree |
| **verify** | Runs the repository's tests; the task does not move on unless they pass |
| **review** | An independent reviewer checks the change against the acceptance criteria |
| **deliver** | Opens a ready pull request; it never merges |
| **follow up** | Watches the pull request: change requests and failing checks go back through implement, verify and review, and the task waits until a human merges it |
| **monitor** | After the merge, watches the deployment, logs and metrics named in the plan for the time the plan sets |

The task is `done` once the pull request is merged and the monitoring period ends. If monitoring finds a problem, the task is still `done`, because the feature was delivered: the factory records the problem in `log.md` and creates a follow-up task for it. If the pull request is closed without merging, the task is `cancelled`.

### Bug fix

```
reproduce → diagnose → plan → fix → verify → review → deliver → follow up → monitor
                               ↑                                    │
                               └───────── change requests ──────────┘
```

| Station | What it does |
|---|---|
| **reproduce** | Reproduces the bug from the report, ideally as a failing test. If it cannot, the task is `blocked` until a human adds more information |
| **diagnose** | Finds the root cause, not just the place where the symptom shows |
| **plan** | Writes the plan for approval, including the root cause and how the fix addresses it |
| **fix** | Fixes the root cause in an isolated worktree, keeping the reproduction as a regression test |
| **verify** | Runs the repository's tests; the regression test must now pass, along with everything else |
| **review** | An independent reviewer checks that the fix addresses the root cause and changes nothing beyond it |
| **deliver** | Opens a ready pull request; it never merges |
| **follow up** | Same as for a feature request |
| **monitor** | After the merge, checks that the bug's symptoms, such as its errors or log messages, stop appearing |

Reproduce and diagnose run **before** approval, so the plan you approve is based on the actual cause instead of a guess. They work only locally, in an isolated worktree, and do nothing outside the machine.

The task is `done` once the pull request is merged and monitoring shows the symptoms are gone. If the symptoms continue, the fix did not meet its acceptance criteria, so the same task goes back to diagnose and continues without a new approval: the approved goal, fixing this bug, has not changed. Any other problem monitoring finds becomes a follow-up task, as for a feature request. If the pull request is closed without merging, the task is `cancelled`.

### Chore

For one-off work that is neither a feature nor a bug: a chore, a script to run, a dependency upgrade, a configuration change.

```
plan → do → check → deliver
        ↑      │
        └──────┘ check fails
```

| Station | What it does |
|---|---|
| **plan** | Writes the plan for approval. Its deliverable is a pull request or a report, and its allowed actions name exactly what the chore may do outside a worktree |
| **do** | Does the work: changes in an isolated worktree, and the plan's allowed actions, each recorded in `log.md` |
| **check** | An independent checker runs the plan's verifications and checks every acceptance criterion against the actual result |
| **deliver** | Opens a pull request and follows up on it, or writes the outcome as a report |

A chore is `done` when its pull request is merged, or when its report is written. Chores have no monitor station.

Other pipelines (investigations, documentation, pull request reviews) come later.

## Priority

When the factory picks the next task to work on, across all its projects:

1. Bug fixes come before features and chores.
2. Then tasks are taken in project priority order, as listed in `factory.md`.
3. Then tasks of the same project are taken oldest first.

A task that is already running is not interrupted when a higher-priority task arrives.

## Metrics

The factory measures itself, so the plugin can be tuned with data rather than impressions. Every log entry carries a fixed fields line: the plugin version, who acted (the factory or a human), how long the station took, its tokens and cost, its retry round, and its findings. `/asf:metrics` computes two families of metrics from those lines:

- **Productivity:** throughput, lead time (split into factory time and time waiting on a human), time per station, cost per task, and human interventions per task.
- **Quality:** plans approved without amendment, first-pass verify and review, rework rounds, human change requests per pull request, merge rate, blocked rate and why, escaped defects (bug tasks traced back to a task the factory delivered), and fixes that held.

Every metric can be broken down by project, product, task type, station and plugin version. Comparing versions is how a change to the plugin is judged: whether it made the factory faster, cheaper or better. The definitions are in [`references/metrics.md`](skills/factory/references/metrics.md).

## Status line

In a session started inside a factory folder, the plugin keeps a status line under the prompt with your Claude plan usage and the factory's tasks by status:

```
asf · 5h 32% · 7d 18% · 1 planned · 2 running · 1 waiting · 1 blocked
```

Usage is the 5-hour and weekly windows of your plan, updated as they move. The task counts update whenever a task file changes. The status line shows nothing in a session outside a factory folder.

## Rules

- **Approval is the boundary.** The factory only touches what the approved plan names.
- **Never merges.** When a task delivers a pull request, merging it stays a human decision; the factory follows up before and after.
- **State lives in files.** The factory's progress is in the factory folder, not in the session's memory, so a restarted session picks up where it left off.
- **Measures everything.** Every step is logged with the fields its metrics need.

## License

[MIT](LICENSE)
