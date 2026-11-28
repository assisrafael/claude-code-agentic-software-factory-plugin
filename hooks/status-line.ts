import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

// The factory's status line: plan usage, then how many tasks are in each status.
//   asf · 5h 32% · 7d 18% · 1 planned · 2 running · 1 waiting · 1 blocked
// Shown only in a session started inside a factory folder (one holding factory.md).

const STATUSES = ['draft', 'planned', 'approved', 'running', 'waiting', 'blocked', 'done', 'cancelled']
const WINDOWS: Record<string, string> = { five_hour: '5h', seven_day: '7d', spend_limit: 'spend' }
const REFRESH_MS = 30_000

let rateLimits: SessionRateLimit[] = []
let taskCounts: Map<string, number> | undefined
let isFactory = false

const readStatus = (text: string): string | undefined => {
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? ''
  return /^status:\s*([a-z]+)/m.exec(frontmatter)?.[1]
}

const listDirs = async ($: EngineInterface, path: string): Promise<string[]> => {
  const entries = await $.fs.list(path).catch(() => [])
  return entries.filter(entry => entry.kind === 'dir').map(entry => entry.name)
}

const countTasks = async ($: EngineInterface, root: string): Promise<Map<string, number>> => {
  const counts = new Map<string, number>()
  const projects = await listDirs($, `${root}/projects`)
  // Each project's tasks, then the ad hoc tasks in the top-level tasks/ folder.
  const tasksDirs = [...projects.map(project => `${root}/projects/${project}/tasks`), `${root}/tasks`]
  for (const tasksDir of tasksDirs) {
    for (const task of await listDirs($, tasksDir)) {
      const text = await $.fs.read(`${tasksDir}/${task}/task.md`).catch(() => undefined)
      const status = typeof text === 'string' ? readStatus(text) : undefined
      if (status !== undefined) counts.set(status, (counts.get(status) ?? 0) + 1)
    }
  }
  return counts
}

const formatUsage = (limits: SessionRateLimit[]): string[] =>
  limits.map(limit => `${WINDOWS[limit.kind] ?? limit.kind} ${Math.round(limit.percentUsed)}%`)

const formatTasks = (counts: Map<string, number>): string[] => {
  const known = STATUSES.filter(status => (counts.get(status) ?? 0) > 0)
  const unknown = [...counts.keys()].filter(status => !STATUSES.includes(status))
  const parts = [...known, ...unknown].map(status => `${counts.get(status)} ${status}`)
  return parts.length > 0 ? parts : ['no tasks']
}

const draw = ($: EngineInterface): void => {
  if (!isFactory) return $.ui.status(undefined)
  const parts = ['asf', ...formatUsage(rateLimits), ...(taskCounts ? formatTasks(taskCounts) : [])]
  $.ui.status(parts.join(' · '))
}

const refresh = async ($: EngineInterface): Promise<void> => {
  try {
    const root = await $.session.cwd()
    isFactory = await $.fs.exists(`${root}/factory.md`).catch(() => false)
    taskCounts = isFactory ? await countTasks($, root) : undefined
    draw($)
  } catch {
    // A failed refresh keeps the last line; the next one tries again.
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    rateLimits = (await $.session.usage()).rateLimits
    await refresh($)
    $.clock.every(REFRESH_MS, () => void refresh($))
    return result
  })

  on('session.measure', async ($, e, next) => {
    rateLimits = e.rateLimits
    draw($)
    return next(e)
  })

  // A station or command that writes task files changes the counts at once.
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    if (e.tool === 'Write' || e.tool === 'Edit' || e.tool === 'Bash') void refresh($)
    return result
  }).catch(($, e, next) => next(e))
}
