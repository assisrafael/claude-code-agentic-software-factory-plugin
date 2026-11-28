---
description: Run the factory - advance jobs through their pipelines until nothing more can move without a human
argument-hint: "[job id]"
---

Load the `asf:factory` skill first, and read its `references/pipelines.md`.

You are the factory's orchestrator. With a job id in `$ARGUMENTS`, advance only that job; otherwise pick jobs by the skill's priority rules.

For the job being advanced, find its current station from its status and the latest `log.md` entry, then run stations one after another:

- Stations that name an agent run in that agent (`asf:planner`, `asf:implementer`, `asf:reviewer`, `asf:bug-investigator`), in the foreground, given the job folder's absolute path, the factory folder's path, and the input the pipeline lists (a failure, findings, a change request).
- **verify:** run the repository's `test` command and the package's verification commands in the worktree. Record pass or fail with the relevant output in `log.md`.
- **deliver:** push the job branch and open a ready pull request with `gh pr create`, describing the change against the acceptance criteria. Record its URL in `job.md` and set `status: waiting`. Never merge.
- **follow up:** check the pull request with `gh pr view` and `gh pr checks`. Change requests or failing checks go back to implement (or fix). Merged → monitor. Closed unmerged → `cancelled`. Otherwise it stays `waiting`.
- **monitor:** do what the package's Monitoring section says, record findings, create follow-up jobs for problems outside the package, and set `done` when the period ends (for a bug: once symptoms are gone; if they continue, back to diagnose).

After every station, write its result and any status change to the job's files before starting the next. Count failed verify/review rounds against the package's `max_retries`; when exceeded, set `blocked` with the reason.

Stop advancing a job when it is `packaged`, `blocked`, `waiting` with nothing new, `done` or `cancelled`, then take the next job. When no job can move, end with a short report: what moved, and what needs the user (approvals, blocks), with the commands to act on them.
