---
description: Write a new task (feature, bug fix or chore) as a draft
argument-hint: "[project id] <what you want done>"
---

Load the `asf:factory` skill first. The current folder must be a factory folder (it has `factory.md`); if not, suggest `/asf:init` and stop.

Create a new task from `$ARGUMENTS`:

1. Decide where it belongs: the project whose id is the first word of `$ARGUMENTS`; otherwise the active project the request clearly belongs to; otherwise, for one-off work toward no project's outcome, an ad hoc task. If unsure, ask. A closed project takes no new tasks.
2. Read the existing tasks of that project (or the ad hoc tasks), their `task.md` and any `plan.md`, before writing a new one. The new task should not repeat or contradict them; if it overlaps one, say so to the user and ask whether to narrow it. When asked for several tasks at once, write them one after another, each knowing the ones before.
3. Decide its `type`: `bug` if it describes something broken; `feature` if it adds or changes what a product does; `chore` for one-off work that is neither (a script to run, an upgrade, a configuration change). If unclear, ask.
4. Decide its `repo`: a repository of one of the project's products (or, for an ad hoc task, of any product), from their `product.md`, asking if there is more than one candidate; otherwise the path or URL of the repository the work is in, or empty when it touches none. If unclear, ask.
5. Take the next task id (`<project id>-<number>` in the project, `T<six-digit number>` for an ad hoc task) and a short kebab-case slug, and create `<task id>-<slug>/task.md` in the project's `tasks/` folder, or in the top-level `tasks/` for an ad hoc task, with `status: draft` and today's date. The body is the user's request in their words; ask only for what is missing to act on it (for a bug: what happens, what should happen, how to see it).
6. If the request builds on other tasks (it needs their change first), set `depends_on` to their ids; ask when it is unclear.
7. Create its log with `node ${CLAUDE_PLUGIN_ROOT}/bin/asf.mjs log <task id> new draft --actor human` (it writes `log.md`).

Do not plan or run anything. Show the task's path and suggest `/asf:run` to start planning it.
