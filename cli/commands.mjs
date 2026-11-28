// The asf commands. Each returns { code, out } where out is printed (JSON with --json).
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { loadFactory, findTask, pluginVersion, checklistIds, compareVersions, parseTaskId } from './factory.mjs'
import { appendEntry, checkField, malformedHeadings, nowStamp, parseDuration, updateFields, KEYS } from './log.mjs'
import { setFrontmatterField } from './md.mjs'
import { STATUSES, analyse, checkTransition, inFlight, isClaim, lastResult, landedAt, next } from './state.mjs'

const ok = out => ({ code: 0, out })
const fail = (code, message, extra = {}) => ({ code, out: { error: message, ...extra } })

function writeLog(task, entry) {
  const path = join(task.folder, 'log.md')
  const text = existsSync(path) ? readFileSync(path, 'utf8') : '# Log\n'
  writeFileSync(path, appendEntry(text, entry))
}

function setStatus(task, status) {
  const path = join(task.folder, 'task.md')
  writeFileSync(path, setFrontmatterField(readFileSync(path, 'utf8'), 'status', status))
}

function taskOrFail(f, id) {
  const t = findTask(f, id ?? '')
  return t ? { task: t } : { err: fail(2, `no such task: ${id}`) }
}

const brief = it => `${it.task} ${it.station}${it.round ? ` r${it.round}` : ''}${it.agent ? ` → ${it.agent}` : ''}${it.status ? ` (sets ${it.status})` : ''}${it.input ? ` ← ${it.input}` : ''}`

// asf next [--limit n] [--all] [--poll] [--stale-after 30m]
export function cmdNext(root, opts) {
  const f = loadFactory(root)
  const now = nowStamp().at
  let extra = []
  if (opts.poll) extra = pollEvents(f, now).filter(e => e.event !== 'none').map(e => ({
    task: e.task, station: 'follow up', agent: null, round: null, input: `pr ${e.event}${e.detail ? `: ${e.detail}` : ''}`,
    status: null, folder: f.byId.get(e.task).folder, type: f.byId.get(e.task).type, project: f.byId.get(e.task).project, note: null,
  }))
  const r = next(f, { now, limit: opts.limit != null ? +opts.limit : undefined, all: opts.all, staleAfter: opts['stale-after'] ?? '30m' })
  const items = [...extra, ...r.items]
  return { code: 0, out: { items, running: r.running, concurrency: f.concurrency }, text: items.length ? items.map(brief).join('\n') : 'nothing ready' }
}

// asf claim <task> <station> [--round n] [--status s] [--agent name]
export function cmdClaim(root, [id, station], opts) {
  const f = loadFactory(root)
  const { task, err } = taskOrFail(f, id); if (err) return err
  if (!station) return fail(2, 'usage: asf claim <task> <station>')
  const c = inFlight(task)
  const staleMs = parseDuration(opts['stale-after'] ?? '30m')
  const now = nowStamp()
  if (c && now.at - c.at < staleMs) return fail(3, `${task.id} is already claimed: ${c.station} at ${c.date} ${c.time}`)
  const status = opts.status
  if (status) { const e = checkTransition(task.status, status, 'factory'); if (e) return fail(2, e) }
  const fields = { asf: pluginVersion(), actor: 'factory', claim: opts.agent ?? 'orchestrator' }
  if (opts.round) fields.round = String(opts.round)
  writeLog(task, { date: now.date, time: now.time, station, outcome: status ?? 'started', fields, text: '' })
  if (status) setStatus(task, status)
  return { code: 0, out: { task: task.id, station, claimed: `${now.date} ${now.time}`, status: status ?? task.status }, text: `claimed ${task.id} ${station}` }
}

// asf log <task> <station> <outcome> [--actor a] [--status s] [--field k=v]... [--text t] [--text-file f]
export function cmdLog(root, [id, station, outcome], opts) {
  const f = loadFactory(root)
  const { task, err } = taskOrFail(f, id); if (err) return err
  if (!station || !outcome) return fail(2, 'usage: asf log <task> <station> <outcome> [--status s] [--field k=v]')
  const actor = opts.actor ?? 'factory'
  if (!['factory', 'human'].includes(actor)) return fail(2, `bad actor "${actor}"`)
  const status = opts.status
  if (status) {
    if (!STATUSES.includes(status)) return fail(2, `unknown status "${status}"`)
    if (outcome !== status) return fail(2, `an entry that changes the status names it as its outcome: use outcome "${status}"`)
    const e = checkTransition(task.status, status, actor); if (e) return fail(2, e)
    if (task.status === 'planned' && status === 'draft' && actor === 'factory' && task.plan?.checklist)
      return fail(2, 'the factory moves a planned task back to draft only when its plan has no Checklist')
  }
  const fields = { asf: pluginVersion(), actor }
  for (const kv of [].concat(opts.field ?? [])) {
    const i = kv.indexOf('=')
    if (i === -1) return fail(2, `--field takes key=value, got "${kv}"`)
    const k = kv.slice(0, i).trim(), v = kv.slice(i + 1).trim()
    if (k === 'asf' || k === 'actor') return fail(2, `${k} is set by asf`)
    const e = checkField(k, v); if (e) return fail(2, e)
    fields[k] = v
  }
  const text = opts['text-file'] ? readFileSync(opts['text-file'], 'utf8') : (opts.text ?? '')
  const now = nowStamp()
  writeLog(task, { date: now.date, time: now.time, station, outcome, fields, text })
  if (status) setStatus(task, status)
  return { code: 0, out: { task: task.id, heading: `${now.date} ${now.time} · ${station} · ${outcome}`, status: status ?? task.status }, text: `logged ${task.id}: ${station} · ${outcome}` }
}

// asf record <task> [--station s] --duration d [--tokens t] [--cost c]
export function cmdRecord(root, [id], opts) {
  const f = loadFactory(root)
  const { task, err } = taskOrFail(f, id); if (err) return err
  const add = {}
  for (const k of ['duration', 'tokens', 'cost']) {
    if (opts[k] == null) continue
    const e = checkField(k, opts[k]); if (e) return fail(2, e)
    add[k] = String(opts[k])
  }
  if (!Object.keys(add).length) return fail(2, 'nothing to record: give --duration, --tokens or --cost')
  const claim = [...task.log].reverse().find(isClaim)
  const station = opts.station ?? claim?.station
  const from = claim ? claim.index + 1 : 0
  const target = [...task.log.slice(from)].reverse().find(e => !isClaim(e) && e.station === station)
  if (!target) return fail(3, `no ${station} entry after the claim: the agent did not log its result`)
  for (const k of Object.keys(add)) if (target.fields[k] && !opts.force) return fail(2, `${k} already recorded on ${target.heading} (use --force)`)
  writeFileSync(join(task.folder, 'log.md'), updateFields(task.logText, target, add))
  return { code: 0, out: { task: task.id, entry: target.heading, recorded: add }, text: `recorded on ${task.id} ${target.heading}` }
}

// asf stale [--after 30m] [--release]
export function cmdStale(root, opts) {
  const f = loadFactory(root)
  const now = nowStamp()
  const after = parseDuration(opts.after ?? '30m')
  const stale = f.tasks.map(t => ({ t, c: inFlight(t) })).filter(({ c }) => c && now.at - c.at >= after)
  if (opts.release) for (const { t, c } of stale) {
    writeLog(t, { date: now.date, time: now.time, station: c.station, outcome: 'stale',
      fields: { asf: pluginVersion(), actor: 'factory' }, text: `Claim of ${c.date} ${c.time} released: no result after ${opts.after ?? '30m'}.` })
  }
  const out = stale.map(({ t, c }) => ({ task: t.id, station: c.station, claimed: `${c.date} ${c.time}`, released: !!opts.release }))
  return { code: 0, out: { stale: out }, text: out.length ? out.map(s => `${s.task} ${s.station} since ${s.claimed}${s.released ? ' (released)' : ''}`).join('\n') : 'no stale claims' }
}

// The pull request events of waiting tasks: merged, closed, changes, checks-failed, or none.
export function pollEvents(f, now = new Date()) {
  const gh = process.env.ASF_GH ?? 'gh'
  const events = []
  for (const s of analyse(f, { now })) {
    if (!s.poll || !s.task.pr) continue
    const t = s.task
    const since = lastResult(t)?.at ?? new Date(0)
    let pr
    try {
      pr = JSON.parse(execFileSync(gh, ['pr', 'view', t.pr, '--json', 'state,mergedAt,closedAt,reviewDecision,reviews,statusCheckRollup'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))
    } catch (e) {
      events.push({ task: t.id, pr: t.pr, event: 'error', detail: String(e.stderr || e.message).trim().split('\n')[0] }); continue
    }
    const newReviews = (pr.reviews ?? []).filter(r => r.submittedAt && new Date(r.submittedAt) > since)
    const failing = (pr.statusCheckRollup ?? []).filter(c => ['FAILURE', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED', 'ERROR'].includes(c.conclusion ?? c.state))
    let event = 'none', detail = ''
    if (pr.state === 'MERGED') { event = 'merged'; detail = pr.mergedAt ?? '' }
    else if (pr.state === 'CLOSED') { event = 'closed'; detail = pr.closedAt ?? '' }
    else if (newReviews.some(r => r.state === 'CHANGES_REQUESTED')) { event = 'changes'; detail = `${newReviews.length} new review(s)` }
    else if (failing.length) { event = 'checks-failed'; detail = failing.map(c => c.name ?? c.context).join(', ') }
    else if (newReviews.length) { event = 'reviewed'; detail = `${newReviews.length} new review(s)` }
    events.push({ task: t.id, pr: t.pr, event, detail })
  }
  return events
}

export function cmdPoll(root) {
  const f = loadFactory(root)
  const events = pollEvents(f, nowStamp().at)
  return { code: 0, out: { events }, text: events.length ? events.map(e => `${e.task} ${e.event}${e.detail ? `: ${e.detail}` : ''}`).join('\n') : 'no pull requests waiting' }
}

// asf status [task]
export function cmdStatus(root, [id]) {
  const f = loadFactory(root)
  const now = nowStamp().at
  const states = analyse(f, { now })
  const row = s => {
    const L = s.task.log.at(-1)
    return { id: s.task.id, project: s.task.project, title: s.task.title, type: s.task.type, status: s.task.status,
      last: L ? `${L.station} · ${L.outcome}` : null, next: s.item ? `${s.item.station}${s.item.round ? ` r${s.item.round}` : ''}` : null,
      inFlight: s.claim && !s.stale ? `${s.claim.station} since ${s.claim.date} ${s.claim.time}` : null,
      stale: s.stale || undefined, waitingFor: s.waitingFor.length ? s.waitingFor : undefined, reason: s.item ? null : s.reason,
      needsHuman: ['planned', 'blocked'].includes(s.task.status) && !s.item }
  }
  if (id) {
    const s = states.find(x => x.task.id === parseTaskId(id)?.id)
    if (!s) return fail(2, `no such task: ${id}`)
    return { code: 0, out: { ...row(s), folder: s.task.folder, branch: s.task.branch, pr: s.task.pr, log: s.task.log.slice(-5).map(e => e.heading) } }
  }
  const today = now.toISOString().slice(0, 10)
  const projects = f.projects.filter(p => p.status === 'active').map(p => {
    const ts = f.tasks.filter(t => t.project === p.id)
    const daysLeft = p.target ? Math.round((new Date(p.target) - new Date(today)) / 86400000) : null
    return { id: p.id, name: p.name, target: p.target, daysLeft, done: ts.filter(t => t.status === 'done').length, total: ts.length }
  })
  const rows = states.map(row)
  const order = r => (r.needsHuman ? 0 : r.next ? 1 : r.inFlight ? 2 : ['done', 'cancelled'].includes(r.status) ? 4 : 3)
  rows.sort((a, b) => order(a) - order(b))
  const text = [
    ...projects.map(p => `${p.id}  ${p.name}  target ${p.target}${p.daysLeft != null ? ` (${p.daysLeft < 0 ? `${-p.daysLeft}d overdue` : `${p.daysLeft}d left`})` : ''}  ${p.done}/${p.total} done`),
    '',
    ...rows.map(r => [r.id.padEnd(10), r.status.padEnd(9), (r.last ?? '').padEnd(28),
      r.needsHuman ? `needs human: ${r.reason}` : r.next ? `next: ${r.next}` : r.inFlight ? `in flight: ${r.inFlight}` : (r.reason ?? '')].join(' ')),
  ].join('\n')
  return { code: 0, out: { projects, tasks: rows }, text }
}

// asf validate: every file against formats.md. Exit 1 when there are errors.
export function cmdValidate(root) {
  const f = loadFactory(root)
  const errors = [], warnings = []
  const E = (where, msg) => errors.push({ where, msg }), W = (where, msg) => warnings.push({ where, msg })
  const ids = new Set()
  for (const p of f.projects) {
    const where = `projects/${p.folderName}/project.md`
    if (!/^[A-Z]{2,6}$/.test(p.id)) E(where, `id "${p.id}" is not 2 to 6 capital letters`)
    if (ids.has(p.id)) E(where, `duplicate project id ${p.id}`); ids.add(p.id)
    if (!['active', 'closed'].includes(p.status)) E(where, `status "${p.status}" is not active or closed`)
    for (const pr of p.products) if (!f.products.some(x => x.name === pr)) E(where, `unknown product "${pr}"`)
    if (p.status === 'closed' && !p.closed) W(where, 'closed project has no closed date')
  }
  for (const k of f.priority) if (k !== 'ad hoc' && !f.projects.some(p => p.id === k)) W('factory.md', `priority lists unknown project ${k}`)
  const items = checklistIds()
  for (const t of f.tasks) {
    const where = t.folder.slice(f.root.length + 1)
    const parsed = parseTaskId(t.frontmatter.id ?? '')
    if (!parsed) E(`${where}/task.md`, `bad task id "${t.frontmatter.id}"`)
    else {
      if (!t.folderName.startsWith(parsed.id + '-')) E(`${where}/task.md`, `folder name does not start with ${parsed.id}-`)
      if ((parsed.project ?? null) !== (t.project ?? null)) E(`${where}/task.md`, `id ${parsed.id} does not belong to ${t.project ?? 'the ad hoc tasks'}`)
    }
    if (!['feature', 'bug', 'chore'].includes(t.type)) E(`${where}/task.md`, `type "${t.type}" is not feature, bug or chore`)
    if (!STATUSES.includes(t.status)) E(`${where}/task.md`, `status "${t.status}" is not a lifecycle status`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.created)) E(`${where}/task.md`, `created "${t.created}" is not a date`)
    for (const d of t.dependsOn) if (!f.byId.has(d)) E(`${where}/task.md`, `depends_on names unknown task ${d}`)
    if (!t.logText) { E(`${where}/log.md`, 'missing log.md'); continue }
    if (!/^# Log\s*$/m.test(t.logText.split('\n')[0])) W(`${where}/log.md`, 'does not start with "# Log"')
    for (const { l, i } of malformedHeadings(t.logText)) E(`${where}/log.md:${i + 1}`, `malformed heading "${l}"`)
    let prev = null
    for (const e of t.log) {
      const at = `${where}/log.md:${e.line + 1}`
      if (e.fieldsLine === -1) { E(at, 'entry has no fields line'); continue }
      if (!e.fields.asf) E(at, 'fields line has no asf version')
      if (!e.fields.actor) E(at, 'fields line has no actor')
      for (const k of e.order) { const m = checkField(k, e.fields[k]); if (m) E(at, m) }
      if (prev && e.at < prev.at) E(at, `out of time order: ${e.date} ${e.time} is before ${prev.date} ${prev.time}`)
      prev = e
    }
    const planEntry = [...t.log].reverse().find(e => ['plan', 'plan check', 'recheck'].includes(e.station))
    const modern = planEntry && compareVersions(planEntry.fields.asf ?? '0.0.0', '0.4.0') >= 0
    if (t.plan && modern && ['planned', 'approved', 'running', 'waiting'].includes(t.status)) {
      const lines = t.plan.checklist
      if (!lines) E(`${where}/plan.md`, 'plan written by asf 0.4.0 or later has no Checklist section')
      else {
        const product = f.projects.find(p => p.id === t.project)?.products ?? []
        const want = [...items.map(i => i.id), ...f.products.filter(p => product.includes(p.name)).flatMap(p => p.checklist)]
        const got = new Map()
        for (const l of lines) {
          const m = /^- (\[x\]|\[ \]|n\/a|human) ([a-z0-9-]+-\d+)(?: \([^)]*\))?:/.exec(l)
          if (m) got.set(m[2], m[1])
          else if (/^- /.test(l)) E(`${where}/plan.md`, `Checklist line not in the form "- [x]|[ ]|n/a|human <id>[ (note)]: ...": ${l.slice(0, 60)}`)
        }
        for (const id of want) if (!got.has(id)) E(`${where}/plan.md`, `Checklist has no line for ${id}`)
        for (const i of items) if (i.human && got.has(i.id) && got.get(i.id) !== 'human') E(`${where}/plan.md`, `${i.id} is always answered "human"`)
      }
    }
  }
  const text = [...errors.map(e => `error  ${e.where}: ${e.msg}`), ...warnings.map(w => `warn   ${w.where}: ${w.msg}`)].join('\n') || 'valid'
  return { code: errors.length ? 1 : 0, out: { errors, warnings }, text }
}

export const COMMANDS = { next: cmdNext, claim: cmdClaim, log: cmdLog, record: cmdRecord, stale: cmdStale, poll: cmdPoll, status: cmdStatus, validate: cmdValidate }
export { KEYS, landedAt }
