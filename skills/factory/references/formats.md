# File formats

All factory files are Markdown. Frontmatter holds the fields the factory reads; the body is for people.

## factory.md

The factory's settings. Its presence marks the folder as a factory.

```markdown
---
budget:              # optional default for plans that set none, e.g. { tokens: 2M, time: 4h }
concurrency: 1       # optional: how many stations may run at once (default 1)
---

# Factory

## Priority
Highest priority first. The factory breaks ties between tasks of the same type in this order.

1. THEME (web-app-themes)
2. ad hoc
```

Projects are listed by id, with the name after it for people. `ad hoc` stands for the ad hoc tasks in the top-level `tasks/` folder; `/asf:init` lists it. Each project listed must have a folder under `projects/`. A project, or `ad hoc`, not listed comes last, and a closed project can be removed from the list.

## product.md

One per product, at `products/<product name>/product.md`. The folder is named after the product: lowercase kebab-case, and that name is how projects refer to it.

```markdown
---
name: Web app
---

# Web app

## Vision
What the product is and where its vision and roadmap live, so the planner can plan from it:
for example, "The vision and roadmap are in web-app's README.md."

## Repositories

### web-app
- path: ../../../web-app
- remote: git@github.com:acme/web-app.git
- default_branch: main
- test: npm test
- notes: Uses pnpm workspaces; run `pnpm install` before testing.

## Conventions
Anything every task on this product must follow: commit style,
pull request template, areas that need extra care.

## Plan checklist
Optional: items every plan on this product is also held to, beside the
plugin's checklist, with ids prefixed by the product's name:
- **web-app-1** Every user-facing change has a Playwright test.
```

A repository's `path` is relative to the product folder. `test` is the repository's own test command; a plan may add more checks.

## project.md

One per project, at `projects/<project name>/project.md`. The folder is named after the project: lowercase kebab-case.

```markdown
---
id: THEME                  # 2 to 6 capital letters, unique in the factory, never changed
name: Web app themes
status: active             # active | closed
products: [web-app]        # the products it works on; [] for none
started: 2026-11-28        # when the project started
target: 2027-01-31         # when its outcome should be reached; moved only by a human
closed:                    # set when it is closed
---

# Web app themes

## Outcome
What is true when the project is done: "Users can pick light, dark or system themes."

## Context
Anything the planner needs beyond the products' own: decisions made, constraints, order of work.
```

Every project ends: it is `closed` by a human when its outcome is reached or abandoned, and `closed` records the date. The factory takes no new tasks for a closed project, and finishes those already approved. Past its `target` date, a project is overdue: `/asf:status` says so, and only a human moves the target.

Work with no outcome and no end date is not a project: it goes in the top-level `tasks/` folder as ad hoc tasks.

## task.md

Written by the human (or by the factory, for a follow-up task). The same in a project's `tasks/` and in the top-level `tasks/`.

```markdown
---
id: THEME-0001        # project id, dash, number within the project; T000001 for an ad hoc task
type: feature        # feature | bug | chore
status: draft        # see the lifecycle in SKILL.md
repo: web-app        # a repository of a product (of the project's, for a project task); else a path or URL; empty for none
created: 2026-11-28
parent:              # id of the task that created this one, if any
depends_on:          # ids of tasks whose change must land first, e.g. [THEME-0001]; empty for none
caused_by:           # bug fixes: id of the delivered task whose change caused the bug, if any
branch:              # set by implement or reproduce: asf/THEME-0001-dark-mode
pr:                  # set by deliver: the pull request URL
---

# Dark mode

What you want, in plain words. For a bug: what happens, what should happen,
and how to see it (steps, error messages, logs).
```

The body is the human's request. The factory changes only the frontmatter, never the body. The task's project is the folder it lives in; an ad hoc task has none.

## plan.md

Written by the planner; approved by the human. An amendment rewrites it and returns the task to `planned`.

```markdown
---
approved:            # set by /asf:approve: date and who approved
budget:              # optional: { tokens: 2M, time: 4h }, either or both; empty for none
---

# Plan: Dark mode

## Summary
One paragraph: what will be done and why.

## Root cause          (bug fixes only)
What is wrong, with file:line evidence, and how the fix addresses it.

## Scope
- In: the files, modules or behaviors that may change.
- Out: what will not change, even if tempting.

## Deliverable
What exists when the task is done: for example, a merged pull request on web-app.

## Acceptance criteria
- [ ] Concrete, checkable statements. Review and monitor check against these.

## Verification
Commands that must pass, beyond the repository's `test` command.

## Allowed actions
What the factory may do outside the worktree: for example, push branch
`asf/THEME-0001-dark-mode` and open a pull request on acme/web-app.

## Monitoring
What to watch after the merge (deployments, logs, metrics, the bug's symptoms),
how to watch it, and for how long.

## Checklist
One line per item of the plan checklist and the product's own, in order:
- [x] feas-1: `node --version` → v22.11.0, matching `engines.node`
- [ ] deps-2: THEME-0002 also edits theme.css; ...
- n/a accept-3: not a bug fix
- human intent-1: the planner's reading of the request
```

The Checklist section answers every item of [plan-checklist.md](plan-checklist.md) and of the product's **Plan checklist**, as that file says. The plan check verifies it, and the human confirms the `human` items at approval.

## pr.md

Written by the implementer at the end of each build, in the task folder: the pull request's description, the change against each acceptance criterion and how to test it, in the product's conventions. Deliver opens or updates the pull request from it.

## log.md

Append-only. One entry per event, newest last. Each entry is a heading, a **fields line**, and free text. Entries are written only with `asf log` (and `asf claim`, `asf record`, `asf stale`), never by hand: the CLI dates them, adds the version and checks every field.

```markdown
# Log

## 2026-11-28 10:02 · plan · done
- asf: 0.4.0 · actor: factory · duration: 6m · tokens: 48k · cost: $0.41 · round: 1
Wrote plan.md. Open question for the human: ...

## 2026-11-28 10:05 · plan check · failed
- asf: 0.4.0 · actor: factory · duration: 2m · tokens: 31k · round: 1 · findings: 1 · items: feas-2
1. feas-2: Verification runs Playwright, but Chromium is not installed and the plan does not provide it. Back to plan.

## 2026-11-28 10:09 · plan · done
- asf: 0.4.0 · actor: factory · duration: 2m · tokens: 20k · round: 2

## 2026-11-28 10:11 · plan check · planned
- asf: 0.4.0 · actor: factory · duration: 1m · tokens: 25k · round: 2 · findings: 0

## 2026-11-28 11:15 · approve · approved
- asf: 0.4.0 · actor: human

## 2026-11-28 11:52 · implement · done
- asf: 0.2.0 · actor: factory · duration: 30m · tokens: 190k · cost: $1.60 · round: 1

## 2026-11-28 11:58 · verify · failed
- asf: 0.2.0 · actor: factory · duration: 2m · round: 1 · cause: implementation 1
`npm test`: 2 failures in theme.test.ts. Back to implement.

## 2026-11-28 14:30 · retro · done
- asf: 0.2.0 · actor: factory · rounds: 3 · rework: 2 · cause: plan 1, implementation 1 · items: new · tokens: 410k · time: 1h05m
Plan gaps: the plan did not say the theme must apply before first paint; the human
review asked for it. Plans for web-app themes should state when the theme loads.
Checklist item: new. Proposed for web-app's Plan checklist: "A theme or style change
says when it applies relative to first paint."
```

The heading is `## <date> <time> · <station> · <outcome>`, in local time, 24-hour, read from the clock when the entry is written (`date '+%Y-%m-%d %H:%M'`), never estimated, so entries are in time order. A status change names the new status as the outcome. A `blocked` entry says exactly what the human needs to decide or provide, one numbered item per problem.

A human action that changes no status, such as an edit to a delivered branch or a correction to a task's files, is logged as `· note · <current status>` with `actor: human`.

Entries that are not results:
- **A claim** (`asf claim`) has a `claim` field naming the agent that took the work, or `orchestrator`; its outcome is `started`, or the status the claim set (`running` for the first build after approval). A station is in flight while its claim is the newest entry.
- **A stale marker** (`asf stale --release`) repeats the claim's station with outcome `stale`: the claim got no result and the station is ready again.

Station outcomes the CLI reads: `plan · done`; `plan check · planned | failed`; `recheck · approved` (the plan still fits what its dependencies landed) or `recheck · draft`; `implement | fix | do · done | blocked`; `verify · passed | failed`; `review · approved | changes`; `check · passed | failed`; `deliver · waiting | reported`; `follow up · merged` (the task stays `waiting` while it is monitored), `follow up · running` with `pr: changes | checks-failed`, `follow up · cancelled`; `monitor · passed | failed`; `retro · done`; `reproduce | diagnose · done`.

The fields line is one list item of `key: value` pairs separated by ` · `. Metrics are computed from it, so its keys are fixed:

| Key | When | Value |
|---|---|---|
| `asf` | always | the plugin version that wrote the entry, from the plugin's `.claude-plugin/plugin.json` |
| `actor` | always | `factory`, or `human` for approve, unblock, cancel, change requests and merges |
| `duration` | a station ran | wall-clock time of the station: `45s`, `6m`, `1h20m`. For an agent station, the orchestrator measures the agent call and adds it; the agent leaves it out |
| `tokens` | a station ran an agent or model | tokens the station used, as the agent call reports them: `48k`. Added by the orchestrator |
| `cost` | a station ran an agent or model | its cost, as the agent call reports it: `$0.41`. Added by the orchestrator |
| `round` | implement, fix, do, and the verify, review, check and follow up after them; plan and plan check | which build of the change this is: `1` for the first, one more after each rework. A build resumed after an unblock keeps its round. On plan and plan check entries it counts versions of the plan instead: one more after each failed plan check or amendment |
| `findings` | review, check, plan check; follow up on change requests | how many findings or change requests: `3` |
| `items` | plan check with findings; retro with plan gaps | the checklist item ids involved, comma-separated: `feas-2, deps-2`. In a retro, the item that should have caught each plan gap, or `new` when no item covers it |
| `unchecked` | approve | the checklist items the human approved while they were not met: `deps-2`. Omitted when every item was met |
| `cause` | every entry that sends the task back (rework), and every `blocked` entry | what each problem traces to, counted: `plan 1, implementation 2` (see below) |
| `claim` | claims | the agent that took the work item, or `orchestrator` |
| `pr` | follow up | the pull request event: `merged`, `closed`, `changes`, `checks-failed` |
| `kind` | blocked; unblock | why, one per problem, comma-separated when there are several: `scope`, `budget`, `unclear`, `unreproducible`, `access`, `other`; e.g. `access, scope` |
| `rounds`, `rework`, `time` | retro | builds in all, rework rounds among them, and the task's total factory time; `tokens` and `cost` there are the task's totals |

Omit a key that does not apply; never invent a value. A value that is not known is left out, not guessed.

### Causes of rework

Every entry that sends the task back to implement, fix or do, and every entry that blocks it, says what each problem traces to:

- `plan`: the plan was missing, wrong or ambiguous about it. The change did what the plan said, and that was not enough: a human change request the acceptance criteria did not cover, a finding about something the scope left out, or a block because the plan's Scope or Allowed actions did not provide for what the work needed (a file, a tool, a prerequisite missing on the machine).
- `implementation`: the plan covered it, and the change did not meet it.
- `environment`: nothing was wrong with the change: a flaky test, a CI or infrastructure failure.

A block that needs a decision no plan could have made, such as a credential only the human holds, has no `cause`.

Whoever finds the problem classifies it: the reviewer for its findings, the orchestrator for verify, CI and human change requests, comparing each with the plan.
