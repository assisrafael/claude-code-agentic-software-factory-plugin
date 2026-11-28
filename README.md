# Agentic Software Factory Claude Code Plugin (`asf`)

A [Claude Code](https://claude.com/claude-code) plugin that turns a Claude session into an **agentic software factory**: you describe work, approve a plan, and the factory delivers it autonomously.

## The idea

A software factory works like a production line:

1. You write a **job**: what you want done, in plain Markdown.
2. The factory turns it into a **job package**: a concrete plan with scope, the expected deliverable and its acceptance criteria.
3. You **approve** the package.
4. From then on the factory works **fully autonomously**, moving the job through a **pipeline** of stations until the **deliverable** meets the package's acceptance criteria.

Approval is the only human step before delivery. The package defines what the factory is allowed to do; anything outside it blocks the job until you unblock it.

## Plugin vs. factory

The plugin and the factories are kept separate:

- **The plugin** (this repository) is the machinery: commands, agents, and rules. It holds no factory data.
- **A factory** is a separate folder that holds one factory's data: the repositories it works on and its jobs. You start a Claude session inside that folder, and that session runs that factory.

```
workspace/
├── claude-code-agentic-software-factory-plugin/   # this plugin
└── sample-factory/                                # a factory: its own folder, its own data
```

Each factory is independent and self-contained: it knows nothing about other factories. Running several factories in parallel means running several sessions, one per factory folder.

## Factory folder

```
sample-factory/
├── repos.md                  # repositories this factory works on
├── worktrees/                # isolated git worktrees, one per job (not versioned)
└── jobs/
    └── 0001-dark-mode/
        ├── job.md            # written by you: what you want; also holds the job's status
        ├── package.md        # written by the factory, approved by you
        └── log.md            # what happened at each station
```

Everything is Markdown, so a factory's state can be read, edited and versioned like any other text.

[`examples/sample-factory`](examples/sample-factory) shows a factory with one packaged job.

## Install and use

```
/plugin marketplace add assisrafael/claude-code-agentic-software-factory-plugin
/plugin install asf@asf
```

Then, from a Claude session started inside a factory folder:

| Command | What it does |
|---|---|
| `/asf:init [repo ...]` | Turns the current folder into a factory |
| `/asf:new <request>` | Writes a new job as a `draft` |
| `/asf:run [job]` | Advances jobs through their pipelines until nothing moves without you |
| `/asf:approve <job>` | Approves a `packaged` job's package |
| `/asf:unblock <job> [guidance]` | Unblocks a `blocked` job, with guidance or an amended package |
| `/asf:cancel <job> [reason]` | Cancels a job |
| `/asf:status [job]` | Lists jobs, with what needs you first |

The stations run in the plugin's agents: `planner`, `implementer`, `reviewer` and `bug-investigator`. The rules and file formats they all follow are in the [`factory` skill](skills/factory/SKILL.md).

## Job lifecycle

```
draft → packaged → approved → running ⇄ waiting
                                 ⇅
                              blocked

running → done
any status → cancelled
```

| Status | Meaning |
|---|---|
| `draft` | `job.md` was written, by you or, for a follow-up job, by the factory |
| `packaged` | The factory wrote `package.md` and is waiting for your approval |
| `approved` | You approved the package; the factory takes over |
| `running` | The job is moving through the pipeline |
| `waiting` | The job is waiting for something outside the factory, such as a pull request review, a merge or a deployment, and resumes when it happens |
| `blocked` | The factory cannot continue on its own and needs a human: for example, tests or review kept failing after the allowed retries, or the work needs something the package does not allow. The reason is recorded in `log.md` |
| `done` | The job's expectations were met: its deliverable exists and satisfies the package's acceptance criteria |
| `cancelled` | A human stopped the job: for example, by cancelling it or by closing its pull request without merging |

`waiting` and `blocked` are different: a `waiting` job resumes by itself when the outside event happens, while a `blocked` job stays put until a human unblocks it, by giving guidance or by amending and re-approving the package. If the job should not continue, the human cancels it instead.

The factory never gives up on a job by itself: a job ends only as `done` or as `cancelled` by a human.

What a job delivers depends on its pipeline: a feature request delivers a merged feature, while an investigation might deliver a report. The package states the expected deliverable and its acceptance criteria, and `done` means both are met.

### Follow-up jobs

A job can create **follow-up jobs** for work it discovers but that is outside its package, such as a problem found while monitoring a deployment. A follow-up starts as a `draft` linked to the job that created it, and goes through the same packaging and approval as any other job. Creating a follow-up does not change the status of the original job.

## Pipelines

Each job type has its own pipeline. Stations with the same name do the same thing in every pipeline.

### Feature request

```
plan → implement → verify → review → deliver → follow up → monitor
         ↑                                         │
         └──────────── change requests ────────────┘
```

| Station | What it does |
|---|---|
| **plan** | Reads the job and the target repository, writes the package for approval |
| **implement** | Builds the feature in an isolated worktree |
| **verify** | Runs the repository's tests; the job does not move on unless they pass |
| **review** | An independent reviewer checks the change against the acceptance criteria |
| **deliver** | Opens a ready pull request; it never merges |
| **follow up** | Watches the pull request: change requests and failing checks go back through implement, verify and review, and the job waits until a human merges it |
| **monitor** | After the merge, watches the deployment, logs and metrics named in the package for the time the package sets |

The job is `done` once the pull request is merged and the monitoring period ends. If monitoring finds a problem, the job is still `done`, because the feature was delivered: the factory records the problem in `log.md` and creates a follow-up job for it. If the pull request is closed without merging, the job is `cancelled`.

### Bug fix

```
reproduce → diagnose → plan → fix → verify → review → deliver → follow up → monitor
                               ↑                                    │
                               └───────── change requests ──────────┘
```

| Station | What it does |
|---|---|
| **reproduce** | Reproduces the bug from the report, ideally as a failing test. If it cannot, the job is `blocked` until a human adds more information |
| **diagnose** | Finds the root cause, not just the place where the symptom shows |
| **plan** | Writes the package for approval, including the root cause and how the fix addresses it |
| **fix** | Fixes the root cause in an isolated worktree, keeping the reproduction as a regression test |
| **verify** | Runs the repository's tests; the regression test must now pass, along with everything else |
| **review** | An independent reviewer checks that the fix addresses the root cause and changes nothing beyond it |
| **deliver** | Opens a ready pull request; it never merges |
| **follow up** | Same as for a feature request |
| **monitor** | After the merge, checks that the bug's symptoms, such as its errors or log messages, stop appearing |

Reproduce and diagnose run **before** approval, so the package you approve is based on the actual cause instead of a guess. They work only locally, in an isolated worktree, and do nothing outside the machine.

The job is `done` once the pull request is merged and monitoring shows the symptoms are gone. If the symptoms continue, the fix did not meet its acceptance criteria, so the same job goes back to diagnose and continues without a new approval: the approved goal, fixing this bug, has not changed. Any other problem monitoring finds becomes a follow-up job, as for a feature request. If the pull request is closed without merging, the job is `cancelled`.

Other pipelines (investigations, documentation, pull request reviews) come later.

## Priority

When the factory picks the next job to work on, bug fixes come before feature requests. Jobs of the same type are taken oldest first. A job that is already running is not interrupted when a higher-priority job arrives.

## Rules

- **Approval is the boundary.** The factory only touches what the approved package names.
- **Never merges.** When a job delivers a pull request, merging it stays a human decision; the factory follows up before and after.
- **State lives in files.** The factory's progress is in the factory folder, not in the session's memory, so a restarted session picks up where it left off.

## License

[MIT](LICENSE)
