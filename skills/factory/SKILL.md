---
name: factory
description: Rules, folder layout, job lifecycle and file formats of an agentic software factory. Load it before any asf command or station works on a factory folder, and whenever you read or change a job's job.md, package.md or log.md.
---

# Agentic software factory

The session runs inside a **factory folder**. That folder holds this factory's data; the plugin holds only the machinery. Never read or write another factory's folder.

## Rules

These rules hold at every station. When a rule and a convenience disagree, the rule wins.

1. **Approval is the boundary.** After approval, touch only what the approved `package.md` names: its repository, its scope, its allowed actions. Anything else blocks the job (`blocked`, reason in `log.md`). Before approval, only reproduce and diagnose may run code, and only locally in an isolated worktree, with nothing leaving the machine.
2. **Never merge.** Open pull requests ready for review; merging is always a human decision. Never push to a default branch, never force-push a branch you did not create, never close a human's pull request.
3. **State lives in files.** Every status change and every station result is written to the job's files before moving on, so a restarted session picks up from the files alone. Never rely on session memory for job state.
4. **Never give up.** A job ends only as `done`, or as `cancelled` by a human. When the factory cannot continue, the job becomes `blocked`, never abandoned.
5. **Work in isolation.** Code changes happen in a git worktree under the factory's `worktrees/` folder, never in the repository's main checkout.

## Folder layout

```
<factory>/
├── repos.md                 # repositories this factory works on
├── worktrees/               # git worktrees, one per job (not versioned)
└── jobs/
    └── <NNNN>-<slug>/
        ├── job.md           # what is wanted, plus the job's status
        ├── package.md       # the plan the human approves
        └── log.md           # what happened at each station, append-only
```

Job ids are four-digit, zero-padded and increase by one: the next id is one more than the highest existing id.

## Lifecycle

```
draft → packaged → approved → running ⇄ waiting
                                 ⇅
                              blocked
running → done
any status → cancelled
```

The status lives in the `status` field of `job.md`'s frontmatter. Whoever changes it also appends a log entry saying why. Only a human moves a job to `approved` (with `/asf:approve`), out of `blocked` (with `/asf:unblock`) or to `cancelled` (with `/asf:cancel`, or by closing the pull request unmerged).

## Picking the next job

Among jobs the factory can advance (`draft`, `approved`, `running`, and `waiting` jobs whose outside event happened), bug fixes come before feature requests, and jobs of the same type are taken oldest first (lowest id). A running job is never interrupted for a higher-priority one.

## Pipelines and formats

- Pipelines, station by station: [references/pipelines.md](references/pipelines.md)
- Formats of `repos.md`, `job.md`, `package.md` and `log.md`: [references/formats.md](references/formats.md)
