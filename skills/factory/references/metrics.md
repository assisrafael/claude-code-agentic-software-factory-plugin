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
| **Budget use** | For tasks with a budget: their spend as a share of it, and how many were blocked with `kind: budget`. Shows whether budgets are set where tasks really land. |
| **Interventions per task** | Entries with `actor: human` other than the one approval: unblocks, amendments, change requests, notes. Fewer means more autonomous. |

## Quality

How good the factory's work is, judged first by its own checks and then by humans and production.

| Metric | Definition | What it says about the factory |
|---|---|---|
| **Plan acceptance** | Share of plans approved without an amendment. | Whether the planner understood the task. |
| **First-pass plan check** | Share of tasks whose first plan check passed, and plan rounds per task. | How well the planner meets the checklist on its own. |
| **Plan check findings by item** | Findings per checklist item (`items` on plan check entries). | Which items the planner keeps missing: what to improve in the planner first. |
| **Unchecked approvals** | Approvals with `unchecked` items, and how many of them later had a plan gap on the same item. | Whether approving past an unmet item costs rework. |
| **First-pass verify** | Share of tasks whose first verify passed. | Implementer quality before any feedback. |
| **First-pass review** | Share of tasks whose first review approved, or for chores, whose first check passed. | Implementer quality as the reviewer sees it. |
| **Change requests** | Human change requests per pull request (`findings` on follow up entries). | Problems the factory's own review missed. The most direct measure of the reviewer. |
| **Merge rate** | Pull requests merged, against closed without merging. | Whether deliverables were wanted as delivered. |
| **Blocked rate** | Share of tasks that were ever `blocked`, by `kind` (an entry with several kinds counts once for each). | Where the factory's autonomy runs out. |
| **Escaped defects** | Bug tasks with `caused_by` naming a task the factory delivered, per delivered task. | Problems that got past verify, review and the human review. |
| **Fix holds** | Share of bug fixes whose monitor passed the first time, without going back to diagnose. | Whether diagnose finds the real root cause. |
| **Monitor follow-ups** | Follow-up tasks created by monitor, per delivered task. | Problems found after delivery. |

## Rework

Rework is every time a task goes back to implement, fix or do. It is the factory's main measure of how good its specs and plans are, because a plan that said the right things the first time needs no rework.

| Metric | Definition | What it says about the factory |
|---|---|---|
| **Rework per task** | Rework rounds per task (`rework` in the retro), by what sent it back: verify, review or check, CI, human change request, monitor. | Where in the pipeline problems are caught. The later, the costlier. |
| **First-time right** | Share of tasks done with no rework at all. | The overall quality of plan and implementation together. |
| **Plan gaps** | Problems with cause `plan`, from rework and from blocks, per task, and the share of tasks with none. | How effective the plans are. The figure to bring down by improving the planner, the product's vision or conventions, or the task's own description. |
| **Checklist misses** | Plan gaps whose item (`items` in the retro) the plan answered as met and the plan check passed. | The plan check is too lenient on that item, or the item is worded too loosely. |
| **Checklist candidates** | Plan gaps with `items: new`, grouped by what they describe. | Gaps no item covers: recurring ones are the next items to add to the checklist. |
| **Implementation misses** | Problems with cause `implementation`, per task. | The plan was right and the change missed it: the implementer's share. |
| **Environment noise** | Problems with cause `environment`, per task. | Flaky tests and infrastructure: not the plan's fault, but rework all the same. |
| **Rework cost** | Tokens and factory time spent from the second round on, as a share of the task's total. | What rework costs. |

The retros' plan gaps, in plain words, are the qualitative half: `/asf:metrics` lists the recurring ones per product, which are what to fix first.

## Reading the metrics

A metric alone says little; pairs do:

- Fast **factory time** with many **change requests** means the review is too lenient.
- High **first-pass review** with many **escaped defects** means the reviewer and the tests miss the same things.
- Low **plan acceptance** means plans miss what the human meant: improve the planner or ask the human earlier.
- A high **blocked rate** of kind `scope` means plans are drawn too tight.
- Many **plan gaps** from human change requests, with few from review, means the reviewer checks against the plan but not against what the human wanted: the plan's acceptance criteria are the weak point.
- Many **implementation misses** with few **plan gaps** means the plans are good and the implementer needs work.
- Many **checklist misses** on one item means the plan check accepts weak evidence for it: tighten the item or the reviewer's plan mode.
- Recurring **checklist candidates** on one product belong in that product's Plan checklist; across products, in the plugin's.

`/asf:metrics` computes these for the factory, a project, or a period, and compares plugin versions.
