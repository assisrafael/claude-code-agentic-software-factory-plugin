---
description: Turn the current folder into a factory folder (factory.md, products/, projects/, tasks/, worktrees/)
argument-hint: ""
---

Load the `asf:factory` skill first.

Set up the current working directory as a factory folder:

1. If `factory.md` already exists, say this is already a factory and stop without changing anything.
2. Create `products/`, `projects/`, `tasks/` (for ad hoc tasks) and `worktrees/`, and a `.gitignore` containing `worktrees/`.
3. Create `factory.md` in the format the skill defines, with no default `budget` and `ad hoc` as the only entry of its priority list.

Finish by listing what was created and suggesting `/asf:product <name> [repo ...]` to add the first product, then `/asf:project` to start a project on it. One-off work needs no project: `/asf:new <request>` makes it an ad hoc task.
