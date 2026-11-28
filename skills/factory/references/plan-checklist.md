# Plan checklist

Every plan is held to this checklist before a human sees it. The planner answers each item in the plan's **Checklist** section, the **plan check** station verifies every answer independently, and `/asf:approve` walks the human through what is left to them. A product can add items of its own in its `product.md`, under **Plan checklist**, with ids prefixed by the product's name: `web-app-1`.

Item ids are stable: retros, plan check findings and metrics refer to them, so an item is never renumbered. A retired item keeps its id, marked retired, and a new item gets a new id. Changing this file is a change to the plugin, compared across versions by `/asf:metrics`.

## Answering an item

Each item is one line in the plan's Checklist section:

- `- [x] <id>: <evidence>`: met, with evidence someone else can check: a command and its output, a section of the plan, a file:line.
- `- [ ] <id>: <reason>`: not met, and why. The plan check fails on it unless the reason is a question only the human can settle.
- `- n/a <id>: <why>`: does not apply to this task, and why.
- `- human <id>: <the planner's reading>`: only the human can judge it. The planner gives its reading, and the human confirms it at approval.

The items marked **(human)** below are always answered `human`.

## Items

### Intent
- **intent-1 (human)** The Summary is what the task asked for, with nothing missing and nothing added.
- **intent-2** Every open question is listed, each with the default the plan takes if it is not answered.

### Scope
- **scope-1** Scope In names every file, configuration and dependency the work needs, including lockfiles, tool settings and files the toolchain requires (such as a package manager's workspace file).
- **scope-2** Scope Out names what is tempting but excluded, and which task or project it belongs to.
- **scope-3** The plan follows the product's Conventions and the project's Context, and contradicts neither.

### Acceptance criteria
- **accept-1** Each criterion can be checked by someone who did not write the change: it names a command, an observation or a file to look at.
- **accept-2 (human)** The criteria cover what the human would check when reviewing the pull request, not only what the plan does.
- **accept-3** For a bug fix: a criterion requires the reproduction as a regression test that fails without the fix and passes with it.

### Feasibility on this machine
- **feas-1** The toolchain the work needs is installed, in the versions the repository expects: each one checked with a command, its output quoted.
- **feas-2** Each verification command's prerequisites are present (a browser and its system libraries, a database server, a service), or the plan says how they are provided, in Scope or Allowed actions.
- **feas-3** Every library, API, driver or tool the plan relies on exists, with the features it needs, in the version that will be installed, or the plan says the task blocks if it does not.

### Allowed actions
- **actions-1** Every action outside the worktree is named exactly: the command, the system it touches, and what changes.
- **actions-2 (human)** The actions are no more than the work needs, and each privileged or hard-to-undo one (root, system packages, force-pushes, settings) is called out.
- **actions-3** The access each action needs is available (credentials, token permissions, a service enabled), or the plan says the human must grant it before the run.

### Dependencies and siblings
- **deps-1** For a task with `depends_on`: the plan is written against what those tasks landed on the default branch (their merged code and logs), not what their plans intended.
- **deps-2** The earlier open tasks in the project and on the same repository were read, plans included, and every file or setting this plan changes that one of them also changes is named, following that plan's decision or raising the conflict as an open question.
- **deps-3** The plan gaps in the recent retros on the same products are each addressed or do not apply.

### Size and monitoring
- **size-1** The deliverable can be reviewed in one sitting. If it cannot, the plan proposes how to split the task.
- **size-2** A budget is set when the task risks running long, or the plan says why none is needed.
- **mon-1** Monitoring says what to watch, how and for how long, or why there is nothing to watch.
