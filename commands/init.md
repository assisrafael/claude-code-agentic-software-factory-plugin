---
description: Turn the current folder into a factory folder (factory.md, products/, projects/, worktrees/)
argument-hint: ""
---

Load the `asf:factory` skill first.

Set up the current working directory as a factory folder:

1. If `factory.md` already exists, say this is already a factory and stop without changing anything.
2. Create `products/`, `projects/` and `worktrees/`, and a `.gitignore` containing `worktrees/`.
3. Create `factory.md` in the format the skill defines, with `max_retries: 3`.
4. Create the `ADHOC` project: `projects/adhoc/project.md` as the formats reference shows it, and `projects/adhoc/tasks/`, and list it in `factory.md`'s projects.

Finish by listing what was created and suggesting `/asf:product <name> [repo ...]` to add the first product, then `/asf:project` to start a project on it. One-off work can go to `ADHOC` right away with `/asf:new ADHOC <request>`.
