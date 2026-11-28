---
description: Turn the current folder into a factory folder (repos.md, jobs/, worktrees/)
argument-hint: "[repository path or URL ...]"
---

Load the `asf:factory` skill first.

Set up the current working directory as a factory folder:

1. If `repos.md` or `jobs/` already exist, say this is already a factory and stop without changing anything.
2. Create `jobs/` and `worktrees/`, and a `.gitignore` containing `worktrees/`.
3. Create `repos.md` in the format the skill defines. For each repository in `$ARGUMENTS`, add a section: read the repository to fill in its default branch and test command, and ask the user for anything you cannot determine. With no arguments, write the heading and one commented example section.

Finish by listing what was created and suggesting `/asf:new` to write the first job.
