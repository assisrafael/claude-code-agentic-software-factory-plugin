---
description: Write a new task (feature, bug fix or chore) as a draft
argument-hint: "[project id] <what you want done>"
---

Load the `asf:factory` skill first. The current folder must be a factory folder (it has `factory.md`); if not, suggest `/asf:init` and stop.

Create a new task from `$ARGUMENTS`:

1. Decide its project: the first word of `$ARGUMENTS` if it is a project id; otherwise the active project the request clearly belongs to; otherwise, for one-off work that belongs to no project, `ADHOC`. If unsure, ask. A closed project takes no new tasks.
2. Decide its `type`: `bug` if it describes something broken; `feature` if it adds or changes what a product does; `chore` for one-off work that is neither (a script to run, an upgrade, a configuration change). If unclear, ask.
3. Decide its `repo`: a repository of one of the project's products (from their `product.md`), asking if there is more than one candidate; otherwise the path or URL of the repository the work is in, or empty when it touches none. If unclear, ask.
4. Take the project's next task id (`<project id>-<number>`) and a short kebab-case slug, and create `projects/<project name>/tasks/<task id>-<slug>/task.md` with `status: draft` and today's date. The body is the user's request in their words; ask only for what is missing to act on it (for a bug: what happens, what should happen, how to see it).
5. Create `log.md` with a first entry `· new · draft` and its fields line (`actor: human`).

Do not plan or run anything. Show the task's path and suggest `/asf:run` to start planning it.
