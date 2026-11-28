---
description: Unblock a blocked job with guidance or an amended package
argument-hint: "<job id> [guidance]"
---

Load the `asf:factory` skill first.

Unblock the job whose id is the first word of `$ARGUMENTS`; the rest is the user's guidance.

1. The job must be `blocked`. If not, say what its status is and stop.
2. Show the reason from the latest `blocked` entry in `log.md`.
3. If no guidance was given, ask for it.
4. Decide with the user which kind of unblock this is:
   - **Guidance within the package:** append a log entry `· unblock · running` quoting the guidance, and set `status: running`. The next station reads it from the log.
   - **The package must change** (more scope, other allowed actions): amend `package.md` accordingly, clear `approved:`, set `status: packaged`, and append a log entry. The job then needs `/asf:approve` again.
   - **A blocked draft** (unreproducible bug, unclear job): add the information to the log, set `status: draft`.

Suggest `/asf:run` to continue.
