// Load a factory folder into one in-memory model. Read only.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseFrontmatter, section, title } from './md.mjs'
import { parseLog } from './log.mjs'

export const PLUGIN_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function pluginVersion() {
  return JSON.parse(readFileSync(join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'), 'utf8')).version
}

export function findRoot(start = process.cwd()) {
  let dir = resolve(start)
  for (;;) {
    if (existsSync(join(dir, 'factory.md'))) return dir
    const up = dirname(dir)
    if (up === dir) return null
    dir = up
  }
}

const read = p => (existsSync(p) ? readFileSync(p, 'utf8') : null)
const dirs = p => (existsSync(p) ? readdirSync(p).filter(n => statSync(join(p, n)).isDirectory()).sort() : [])

export function parseTaskId(s) {
  const m = /^([A-Za-z]{2,6})-0*(\d{1,4})$/.exec(s) ?? /^[Tt]0*(\d{1,6})$/.exec(s)
  if (!m) return null
  if (m.length === 3) return { id: `${m[1].toUpperCase()}-${m[2].padStart(4, '0')}`, project: m[1].toUpperCase(), num: +m[2] }
  return { id: `T${m[1].padStart(6, '0')}`, project: null, num: +m[1] }
}

export function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0)
  return 0
}

function loadTask(folder, project) {
  const taskText = read(join(folder, 'task.md'))
  if (taskText == null) return null
  const { data } = parseFrontmatter(taskText)
  const logText = read(join(folder, 'log.md')) ?? ''
  const planText = read(join(folder, 'plan.md'))
  const parsed = parseTaskId(data.id ?? '') ?? { id: data.id, project: null, num: 0 }
  const plan = planText == null ? null : {
    text: planText,
    approved: parseFrontmatter(planText).data.approved ?? '',
    checklist: section(planText, 'Checklist'),
  }
  const list = v => (Array.isArray(v) ? v : v ? [v] : []).map(s => parseTaskId(s)?.id ?? s)
  return {
    id: parsed.id, num: parsed.num, folder, folderName: folder.split('/').pop(),
    project: project?.id ?? null, projectName: project?.folderName ?? null,
    type: data.type ?? '', status: data.status ?? '', repo: data.repo ?? '', created: data.created ?? '',
    parent: data.parent ?? '', dependsOn: list(data.depends_on), causedBy: data.caused_by ?? '',
    branch: data.branch ?? '', pr: data.pr ?? '', title: title(taskText), frontmatter: data,
    taskText, logText, log: parseLog(logText), plan,
  }
}

export function loadFactory(root) {
  const factoryText = read(join(root, 'factory.md'))
  if (factoryText == null) throw new Error(`not a factory folder: ${root}`)
  const { data: settings } = parseFrontmatter(factoryText)
  const priority = (section(factoryText, 'Priority') ?? [])
    .map(l => /^\d+\.\s+(.+?)\s*(\(.*\))?\s*$/.exec(l)).filter(Boolean)
    .map(m => (m[1].trim().toLowerCase() === 'ad hoc' ? 'ad hoc' : m[1].trim().split(/\s+/)[0]))

  const products = dirs(join(root, 'products')).map(name => {
    const text = read(join(root, 'products', name, 'product.md')) ?? ''
    const checklist = (section(text, 'Plan checklist') ?? [])
      .map(l => /^- \*\*([a-z0-9-]+-\d+)\*\*/.exec(l)?.[1]).filter(Boolean)
    return { name, folder: join(root, 'products', name), text, frontmatter: parseFrontmatter(text).data, checklist }
  })

  const projects = dirs(join(root, 'projects')).map(folderName => {
    const folder = join(root, 'projects', folderName)
    const text = read(join(folder, 'project.md')) ?? ''
    const d = parseFrontmatter(text).data
    return { id: d.id ?? '', name: d.name ?? folderName, folderName, folder, status: d.status ?? '',
      products: Array.isArray(d.products) ? d.products : d.products ? [d.products] : [],
      started: d.started ?? '', target: d.target ?? '', closed: d.closed ?? '', text, frontmatter: d }
  })

  const tasks = []
  for (const p of projects) {
    for (const t of dirs(join(p.folder, 'tasks'))) {
      const task = loadTask(join(p.folder, 'tasks', t), p)
      if (task) tasks.push(task)
    }
  }
  for (const t of dirs(join(root, 'tasks'))) {
    const task = loadTask(join(root, 'tasks', t), null)
    if (task) tasks.push(task)
  }

  const concurrency = Math.max(1, parseInt(settings.concurrency, 10) || 1)
  return { root, settings, concurrency, priority, products, projects, tasks,
    byId: new Map(tasks.map(t => [t.id, t])), factoryText }
}

export function findTask(factory, id) {
  const parsed = parseTaskId(id)
  return parsed ? factory.byId.get(parsed.id) ?? null : null
}

// The plugin's checklist item ids, without retired ones.
export function checklistIds() {
  const text = read(join(PLUGIN_ROOT, 'skills', 'factory', 'references', 'plan-checklist.md')) ?? ''
  return [...text.matchAll(/^- \*\*([a-z]+-\d+)( \(human\))?\*\*(.*)$/gm)]
    .filter(m => !/retired/i.test(m[3])).map(m => ({ id: m[1], human: !!m[2] }))
}
