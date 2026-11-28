---
description: Start a project, or show, edit or close one
argument-hint: "<project name | id> [product ...] | <id> close | <id> target <date>"
---

Load the `asf:factory` skill first. The current folder must be a factory folder (it has `factory.md`); if not, suggest `/asf:init` and stop.

The first word of `$ARGUMENTS` is the project: its name (lowercase kebab-case, the folder name) or, for an existing project, its id. The rest are the products it works on, `close`, or `target <date>`.

**If the project exists:**

- With `close`: confirm with the user, naming its tasks not yet `done` or `cancelled`. On confirmation, set `status: closed` and `closed:` to today's date in `project.md`. Tasks already approved still finish; drafts and planned tasks stay as they are until the user cancels them.
- With `target <date>`: move the project's `target` to that date, and say how it compares with the old one.
- Otherwise, show its `project.md`, its timeline (started, target, days left or overdue) and its tasks by status, add any products given to its `products`, and stop.

**Otherwise, start the project:**

1. A project is an effort that ends. If the request is ongoing work with no outcome and no end date, say it belongs in ad hoc tasks instead, and stop unless the user disagrees. Each product given must exist under `products/`; for one that does not, suggest `/asf:product` and stop. With no products, ask whether the project works on any.
2. Choose the project's id: propose 2 to 6 capital letters drawn from the name (`WAPO` for `web-app-poc`), not used by any other project in the factory, and ask the user to confirm or pick another. Say that it cannot change later, since task ids contain it.
3. Ask for its target date: when its outcome should be reached.
4. Create `projects/<name>/tasks/` and `projects/<name>/project.md` with that id, `status: active`, its products, `started` set to today and its `target`, in the format the skill defines.
5. Ask the user for the project's Outcome: what is true when it is done. Fill in Context with anything they add that the products' own `product.md` does not already say.
6. Add the project to `factory.md`'s list, by id, just above `ad hoc`, and ask whether it should rank higher.

Finish by showing the project's folder and suggesting `/asf:new <id> <request>` to write its first task.
