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
- A **project** is an effort with an outcome and a timeline, such as *build the foundation of the web app* or *add a finance module*. It starts, has a target date, and is closed one day. It holds the **tasks** that reach its outcome.

A project works on zero or more products. Most work on one; a project like *single sign-on across all apps* may span several.

Some work has no outcome to reach and no end date: rotating a deploy key, upgrading a CI image, a one-off script. That work is not a project. It goes in the factory's top-level `tasks/` folder as **ad hoc tasks**, with ids like `T000001`, and each names its own repository or none.

One factory can hold several products and projects, and one session serves them all.

## Factory folder

```
sample-factory/
├── factory.md                    # settings, and the priority of projects and ad hoc tasks
├── worktrees/                    # isolated git worktrees, one per task (not versioned)
├── products/
│   ├── web-app/
│   │   └── product.md            # vision, repositories and conventions
│   └── api/
├── projects/
│   ├── single-sign-on/           # id SSO, on web-app and api
│   ├── web-app-themes/
│   │   ├── project.md            # id (THEME), outcome, timeline, the products it works on
│   │   └── tasks/
│   │       └── THEME-0001-dark-mode/
│   │           ├── task.md       # written by you: what you want; also holds the task's status
│   │           ├── plan.md       # written by the factory, approved by you
│   │           └── log.md        # what happened at each station, with its metrics
│   └── api-rate-limits/          # id RATE
└── tasks/                        # ad hoc tasks
    └── T000001-rotate-deploy-key/
```

Each project has a short id of 2 to 6 capital letters, unique in the factory: `WAPO` for a project named `web-app-poc`. Its tasks are numbered within the project and carry its id: `WAPO-0001`, `WAPO-0002`. So a task is named by its id alone, and the id says which project it belongs to.

Everything is Markdown, so a factory's state can be read, edited and versioned like any other text.

[`examples/sample-factory`](examples/sample-factory) shows a factory with two products, three projects and ad hoc tasks, with tasks in every status.

## Install and use

```
/plugin marketplace add assisrafael/claude-code-agentic-software-factory-plugin
/plugin install asf@asf
```

Then, from a Claude session started inside a factory folder:

| Command | What it does |
|---|---|
| `/asf:init` | Turns the current folder into a factory |
| `/asf:product <product> [repo ...]` | Adds a product with its repositories, or shows one |
| `/asf:project <project> [product ...]` | Starts a project with a target date, or shows one; `<id> target <date>` moves its target, `<id> close` closes it |
| `/asf:new [project] <request>` | Writes a new task as a `draft`, in a project or ad hoc |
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
| `blocked` | The factory cannot continue on its own and needs a human: for example, the work needs something the plan does not allow, or the task used up its budget. The reason is recorded in `log.md` |
| `done` | The task's expectations were met: its deliverable exists and satisfies the plan's acceptance criteria |
| `cancelled` | A human stopped the task: for example, by cancelling it or by closing its pull request without merging |

`waiting` and `blocked` are different: a `waiting` task resumes by itself when the outside event happens, while a `blocked` task stays put until a human unblocks it, by giving guidance or by amending and re-approving the plan. If the task should not continue, the human cancels it instead.

The factory never gives up on a task by itself: a task ends only as `done` or as `cancelled` by a human.

What a task delivers depends on its pipeline: a feature request delivers a merged feature, while an investigation might deliver a report. The plan states the expected deliverable and its acceptance criteria, and `done` means both are met.

### Follow-up tasks

A task can create **follow-up tasks** for work it discovers but that is outside its plan, such as a problem found while monitoring a deployment. A follow-up starts as a `draft` linked to the task that created it, and goes through the same planning and approval as any other task. Creating a follow-up does not change the status of the original task.

## Pipelines

Each task type has its own pipeline. Stations with the same name do the same thing in every pipeline.

Every plan is held to a **plan checklist** ([skills/factory/references/plan-checklist.md](skills/factory/references/plan-checklist.md)) before you see it: intent, scope, acceptance criteria, feasibility on this machine, allowed actions, dependencies and siblings, size and monitoring. The planner answers each item with evidence, an independent plan check verifies the answers, and `/asf:approve` asks you only for what needs a human: whether the plan is what you meant, whether its acceptance criteria are what you would check, and whether its actions are acceptable. A product can add items of its own. Retros name the item that should have caught each plan gap, or propose a new one, so the checklist grows from what goes wrong.

### Feature request

```
plan ⇄ plan check → implement → verify → review → deliver → follow up → monitor
                       ↑                                         │
                       └──────────── change requests ────────────┘
```

| Station | What it does |
|---|---|
| **plan** | Reads the task and the target repository, writes the plan and answers the plan checklist |
| **plan check** | An independent reviewer verifies the plan against the checklist; findings go back to plan, and only a plan that passes reaches you |
| **implement** | Builds the feature in an isolated worktree |
| **verify** | Runs the repository's tests; the task does not move on unless they pass |
| **review** | An independent reviewer checks the change against the acceptance criteria |
| **deliver** | Opens a ready pull request; it never merges |
| **follow up** | Watches the pull request: change requests and failing checks go back through implement, verify and review, and the task waits until a human merges it |
| **monitor** | After the merge, watches the deployment, logs and metrics named in the plan for the time the plan sets |

The task is `done` once the pull request is merged and the monitoring period ends. If monitoring finds a problem, the task is still `done`, because the feature was delivered: the factory records the problem in `log.md` and creates a follow-up task for it. If the pull request is closed without merging, the task is `cancelled`.

### Bug fix

```
reproduce → diagnose → plan ⇄ plan check → fix → verify → review → deliver → follow up → monitor
                                             ↑                                    │
                                             └───────── change requests ──────────┘
```

| Station | What it does |
|---|---|
| **reproduce** | Reproduces the bug from the report, ideally as a failing test. If it cannot, the task is `blocked` until a human adds more information |
| **diagnose** | Finds the root cause, not just the place where the symptom shows |
| **plan** | Writes the plan, including the root cause and how the fix addresses it, and answers the plan checklist |
| **plan check** | Same as for a feature request |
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
plan ⇄ plan check → do → check → deliver
                    ↑      │
                    └──────┘ check fails
```

| Station | What it does |
|---|---|
| **plan** | Writes the plan. Its deliverable is a pull request or a report, and its allowed actions name exactly what the chore may do outside a worktree |
| **plan check** | Same as for a feature request |
| **do** | Does the work: changes in an isolated worktree, and the plan's allowed actions, each recorded in `log.md` |
| **check** | An independent checker runs the plan's verifications and checks every acceptance criterion against the actual result |
| **deliver** | Opens a pull request and follows up on it, or writes the outcome as a report |

A chore is `done` when its pull request is merged, or when its report is written. Chores have no monitor station.

Other pipelines (investigations, documentation, pull request reviews) come later.

## Priority

When the factory picks the next task to work on, across all its projects and ad hoc tasks:

1. Bug fixes come before features and chores.
2. Then by priority, as listed in `factory.md`, where ad hoc tasks have their own place.
3. Then oldest first.

A task that is already running is not interrupted when a higher-priority task arrives.

Plans in a project, and on a repository, are written one at a time, oldest first, each knowing the plans before it, so two plans never decide the same thing differently. New tasks are written the same way, after reading the project's existing ones.

A task can depend on others (`depends_on` in its `task.md`). The factory does not plan or advance it until their changes have landed, and checks an earlier plan against what landed before implementing it.

## Metrics

The factory measures itself, so the plugin can be tuned with data rather than impressions. Every log entry carries a fixed fields line: the plugin version, who acted (the factory or a human), how long the station took, its tokens and cost, which build of the change it is, its findings, and what each problem traces to. `/asf:metrics` computes three families of metrics from those lines:

- **Productivity:** throughput, lead time (split into factory time and time waiting on a human), time per station, cost per task, and human interventions per task.
- **Quality:** plans approved without amendment, first-pass verify and review, human change requests per pull request, merge rate, blocked rate and why, escaped defects (bug tasks traced back to a task the factory delivered), and fixes that held.
- **Rework:** how often tasks go back to be built again, what sent them back, and whether each problem traces to the **plan** (it was missing, wrong or ambiguous), the **implementation** (the plan was right, the change missed it) or the **environment** (flaky tests, infrastructure). Plan gaps are the measure of how good the plans are, and the figure to bring down.

Every metric can be broken down by project, product, task type, station and plugin version. Comparing versions is how a change to the plugin is judged: whether it made the factory faster, cheaper or better. The definitions are in [`references/metrics.md`](skills/factory/references/metrics.md).

## Rework, retros and budgets

A task iterates until it is done: there is no limit on how many times it goes back to be built again. Instead of a limit, the factory learns from rework:

- **Every rework is classified.** When verify, review, CI or a human sends a task back, each problem is recorded with its cause: plan, implementation or environment.
- **Every done task gets a retro.** Its last log entry sums up its rework and names each plan gap in plain words: what the plan should have said.
- **Plans learn from retros.** The planner reads the recent retros of tasks on the same products before it writes a plan, so the same gap is not missed twice.

A **budget** is optional. A plan, or the factory as a default, can cap a task's tokens, its factory time (time the factory spent working, not time waiting on you), or both. A task that uses up its budget is `blocked` until you raise the budget, give guidance or cancel it. Without a budget, a task runs until it is complete.

## Status line

In a session started inside a factory folder, the plugin keeps a status line under the prompt with your Claude plan usage and the factory's tasks by status:

```
asf · 5h 32% · 7d 18% · 1 planned · 2 running · 1 waiting · 1 blocked
```

Usage is the 5-hour and weekly windows of your plan, updated as they move. The task counts update whenever a task file changes. The status line shows nothing in a session outside a factory folder.

The status line is a plugin hooks module (`hooks/status-line.ts`). Where managed settings set `allowManagedHooksOnly` (or `disableAllHooks`), Claude Code does not load hooks modules from installed plugins, so the status line does not appear; the commands, skill and agents work as usual. `claude --debug` logs `hooks module asf@asf not loaded` when this is the case.

## The asf CLI

The factory's rules run in a small, dependency-free Node CLI, `bin/asf.mjs`, so that deciding what to do next is fast and deterministic rather than something an agent works out by reading Markdown:

```
node bin/asf.mjs next --json        # the ready work items, after every rule
node bin/asf.mjs status             # every task, what it needs, and what needs you
node bin/asf.mjs validate           # every factory file against the formats
```

`/asf:run` dispatches what `asf next` returns, and every station writes its log entries with `asf log`, which dates them, versions them and refuses anything the formats or the lifecycle do not allow. Its tests run against `examples/sample-factory`: `node --test cli/test/`.

## Rules

- **Approval is the boundary.** The factory only touches what the approved plan names.
- **Never merges.** When a task delivers a pull request, merging it stays a human decision; the factory follows up before and after.
- **State lives in files.** The factory's progress is in the factory folder, not in the session's memory, so a restarted session picks up where it left off.
- **Measures everything, invents nothing.** Every step is logged with the fields its metrics need, and a value nobody measured is left out.

## License

[MIT](LICENSE)
