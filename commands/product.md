---
description: Add a product to the factory, or show and edit one
argument-hint: "<product name> [repository path or URL ...]"
---

Load the `asf:factory` skill first. The current folder must be a factory folder (it has `factory.md`); if not, suggest `/asf:init` and stop.

The first word of `$ARGUMENTS` is the product's name: lowercase kebab-case, used as its folder name and by projects to refer to it. The rest are repositories.

**If `products/<name>/` exists**, show its `product.md` and the projects that work on it, add any repositories given to its Repositories section (reading each to fill in its default branch and test command), and stop.

**Otherwise, create the product:**

1. Create `products/<name>/product.md` in the format the skill defines.
2. For each repository given, add a section under Repositories: read the repository to fill in its default branch, test command and notes, and ask the user for anything you cannot determine. A URL is cloned next to the factory folder first, after confirming where.
3. Fill in Vision from what the repositories say about themselves (their README, a vision or roadmap document), naming where the vision lives, and Conventions from their contributing guides. Ask the user to confirm or correct them.

Finish by showing the product's folder and suggesting `/asf:project <name> <product>` to start a project on it.
