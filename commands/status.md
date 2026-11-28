---
description: Show the factory's tasks and what each needs
argument-hint: "[task id | project id]"
---

Load the `asf:factory` skill first.

With a task id in `$ARGUMENTS`, show that task: its project, title, type, status, repo, branch, pull request, and its last few log entries. With a project id, list only that project's tasks.

Otherwise start with the active projects, one line each: id, name, target date, days left or overdue, and tasks done out of all. Then list every task, in projects and ad hoc, as a table: id, project, title, type, status, the latest log entry's station and outcome, and the dependencies it still waits for (`depends_on` tasks that have not landed). Order the tasks that need the user first (`planned` waiting for approval, `blocked` with its reason), then the rest in the order the factory would take them. Read only; change nothing.
