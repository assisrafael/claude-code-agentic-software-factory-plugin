# File formats

All factory files are Markdown. Frontmatter holds the fields the factory reads; the body is for people.

## factory.md

The factory's settings. Its presence marks the folder as a factory.

```markdown
---
max_retries: 3       # default for plans that set none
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
max_retries: 3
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
```

## log.md

Append-only. One entry per event, newest last. Each entry is a heading, a **fields line**, and free text.

```markdown
# Log

## 2026-11-28 10:02 · plan · planned
- asf: 0.2.0 · actor: factory · duration: 6m · tokens: 48k · cost: $0.41
Wrote plan.md. Open question for the reviewer of the plan: ...

## 2026-11-28 10:40 · verify · failed
- asf: 0.2.0 · actor: factory · duration: 2m · attempt: 1/3
`npm test`: 2 failures in theme.test.ts. Back to implement.

## 2026-11-28 11:15 · approve · approved
- asf: 0.2.0 · actor: human
```

The heading is `## <date> <time> · <station> · <outcome>`, in local time, 24-hour. A status change names the new status as the outcome. A `blocked` entry says exactly what the human needs to decide or provide.

The fields line is one list item of `key: value` pairs separated by ` · `. Metrics are computed from it, so its keys are fixed:

| Key | When | Value |
|---|---|---|
| `asf` | always | the plugin version that wrote the entry, from the plugin's `.claude-plugin/plugin.json` |
| `actor` | always | `factory`, or `human` for approve, unblock, cancel, change requests and merges |
| `duration` | a station ran | wall-clock time of the station: `45s`, `6m`, `1h20m` |
| `tokens` | a station ran an agent or model | tokens the station used, when known: `48k` |
| `cost` | a station ran an agent or model | its estimated cost, when known: `$0.41` |
| `attempt` | verify, review, implement, fix | the round within the task's retry budget: `2/3` |
| `findings` | review; follow up on change requests | how many findings or change requests: `3` |
| `kind` | blocked; unblock | why: `scope`, `retries`, `unclear`, `unreproducible`, `access`, `other` |

Omit a key that does not apply; never invent a value. A value that is not known is left out, not guessed.
