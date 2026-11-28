---
description: Write a new job (feature request or bug fix) as a draft
argument-hint: "<what you want done>"
---

Load the `asf:factory` skill first. The current folder must be a factory folder (it has `repos.md` and `jobs/`); if not, suggest `/asf:init` and stop.

Create a new job from `$ARGUMENTS`:

1. Decide its `type`: `bug` if it describes something broken, otherwise `feature`. If unclear, ask.
2. Decide its `repo` from `repos.md`. If there is more than one candidate, ask.
3. Take the next job id and a short kebab-case slug, and create `jobs/<id>-<slug>/job.md` with `status: draft` and today's date. The body is the user's request in their words; ask only for what is missing to act on it (for a bug: what happens, what should happen, how to see it).
4. Create `log.md` with a first entry `· new · draft`.

Do not plan or run anything. Show the job's path and suggest `/asf:run` to start packaging it.
