---
description: Compute the factory's productivity and quality metrics
argument-hint: "[project id] [since YYYY-MM-DD] [by version|project|product|type|station]"
---

Load the `asf:factory` skill first, and read its `references/metrics.md` and `references/formats.md`.

Compute every metric in `references/metrics.md` from the tasks' `log.md` entries and `task.md` frontmatter:

- **Filters from `$ARGUMENTS`:** a project id limits it to that project; `since <date>` to tasks created on or after it.
- **Breakdown:** `by version` (the default), `by project`, `by product`, `by type` or `by station` groups every metric that way.

Parse the logs with a script, not by reading: run it with Bash so the numbers are exact. Count a metric only over the tasks it applies to (a task still running has no lead time), and show the number of tasks behind each figure. Where log entries lack a field a metric needs, say how many and leave them out; never estimate.

Report three tables, Productivity, Quality and Rework, one column per group, followed by the recurring plan gaps from the retros, grouped by product, most frequent first. Then, in a few lines, what stands out, read as the metrics reference's pairs suggest, and which part of the plugin (planner, implementer, reviewer, bug investigator, a station's rules) a change would most likely improve. Read only; change nothing.
