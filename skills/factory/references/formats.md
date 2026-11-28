# File formats

All factory files are Markdown. Frontmatter holds the fields the factory reads; the body is for people.

## repos.md

One section per repository. The heading is the name jobs use in their `repo` field.

```markdown
# Repositories

## web-app
- path: ../web-app
- remote: git@github.com:acme/web-app.git
- default_branch: main
- test: npm test
- notes: Uses pnpm workspaces; run `pnpm install` before testing.
```

`path` is relative to the factory folder. `test` is the repository's own test command; a package may add more checks.

## job.md

Written by the human (or by the factory, for a follow-up job).

```markdown
---
id: "0001"
type: feature        # feature | bug
status: draft        # see the lifecycle in SKILL.md
repo: web-app        # a heading in repos.md
created: 2026-11-28
parent:              # id of the job that created this one, if any
branch:              # set by implement or reproduce: asf/0001-dark-mode
pr:                  # set by deliver: the pull request URL
---

# Dark mode

What you want, in plain words. For a bug: what happens, what should happen,
and how to see it (steps, error messages, logs).
```

The body is the human's request. The factory changes only the frontmatter, never the body.

## package.md

Written by the planner; approved by the human. An amendment rewrites it and returns the job to `packaged`.

```markdown
---
approved:            # set by /asf:approve: date and who approved
max_retries: 3
---

# Package: Dark mode

## Summary
One paragraph: what will be done and why.

## Root cause          (bug fixes only)
What is wrong, with file:line evidence, and how the fix addresses it.

## Scope
- In: the files, modules or behaviors that may change.
- Out: what will not change, even if tempting.

## Deliverable
What exists when the job is done: for example, a merged pull request on web-app.

## Acceptance criteria
- [ ] Concrete, checkable statements. Review and monitor check against these.

## Verification
Commands that must pass, beyond the repository's `test` command.

## Allowed actions
What the factory may do outside the worktree: for example, push branch
`asf/0001-dark-mode` and open a pull request on acme/web-app.

## Monitoring
What to watch after the merge (deployments, logs, metrics, the bug's symptoms),
how to watch it, and for how long.
```

## log.md

Append-only. One entry per event, newest last.

```markdown
# Log

## 2026-11-28 10:02 · plan · packaged
Wrote package.md. Open question for the reviewer of the package: ...

## 2026-11-28 10:40 · verify · failed (1/3)
`npm test`: 2 failures in theme.test.ts. Back to implement.
```

The heading is `## <date> <time> · <station> · <outcome>`. A status change names the new status in the outcome. A `blocked` entry says exactly what the human needs to decide or provide.
