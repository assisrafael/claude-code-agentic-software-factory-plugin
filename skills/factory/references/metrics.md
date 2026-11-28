# Metrics

The factory's metrics exist to tune the factory itself: its agents, stations and rules. Every metric is computed from the tasks' `log.md` entries and `task.md` frontmatter, so nothing needs recording beyond what the formats already require.

Each metric can be broken down by **project** (ad hoc tasks as one group), **product** (through the project's `products`), **task type**, **station** and **plugin version** (the `asf` field). Comparing versions is how a change to the plugin is judged: did it make the factory faster, cheaper, or better?

## Productivity

How fast and how cheaply the factory turns tasks into deliverables.

| Metric | Definition |
|---|---|
| **Throughput** | Tasks that reached `done` per week. |
| **Lead time** | From the task's `new` entry to its `done` entry. |
| **Factory time** | The part of lead time the factory was working: the sum of station `duration`s. |
| **Human wait** | The part of lead time spent waiting on a human: `planned` → `approved`, time `blocked`, and `waiting` on a pull request review or merge. |
| **Station time** | Median and slowest `duration` per station. |
| **Cost per task** | Sum of `tokens` and `cost` over a task's entries, per task and per station. |
| **Interventions per task** | Entries with `actor: human` other than the one approval: unblocks, amendments, change requests. Fewer means more autonomous. |

## Quality

How good the factory's work is, judged first by its own checks and then by humans and production.

| Metric | Definition | What it says about the factory |
|---|---|---|
| **Plan acceptance** | Share of plans approved without an amendment. | Whether the planner understood the task. |
| **First-pass verify** | Share of tasks whose first verify passed. | Implementer quality before any feedback. |
| **First-pass review** | Share of tasks whose first review approved, or for chores, whose first check passed. | Implementer quality as the reviewer sees it. |
| **Rework rounds** | Failed verify and review rounds per task. | The cost of getting it right. |
| **Change requests** | Human change requests per pull request (`findings` on follow up entries). | Problems the factory's own review missed. The most direct measure of the reviewer. |
| **Merge rate** | Pull requests merged, against closed without merging. | Whether deliverables were wanted as delivered. |
| **Blocked rate** | Share of tasks that were ever `blocked`, by `kind`. | Where the factory's autonomy runs out. |
| **Escaped defects** | Bug tasks with `caused_by` naming a task the factory delivered, per delivered task. | Problems that got past verify, review and the human review. |
| **Fix holds** | Share of bug fixes whose monitor passed the first time, without going back to diagnose. | Whether diagnose finds the real root cause. |
| **Monitor follow-ups** | Follow-up tasks created by monitor, per delivered task. | Problems found after delivery. |

## Reading the metrics

A metric alone says little; pairs do:

- Fast **factory time** with many **change requests** means the review is too lenient.
- High **first-pass review** with many **escaped defects** means the reviewer and the tests miss the same things.
- Low **plan acceptance** means plans miss what the human meant: improve the planner or ask the human earlier.
- A high **blocked rate** of kind `scope` means plans are drawn too tight.

`/asf:metrics` computes these for the factory, a project, or a period, and compares plugin versions.
