// What each task needs next, and which of those work items are ready now.
import { compareVersions } from './factory.mjs'
import { parseDuration } from './log.mjs'

export const STATUSES = ['draft', 'planned', 'approved', 'running', 'waiting', 'blocked', 'done', 'cancelled']
export const FACTORY_OWNED = ['draft', 'approved', 'running', 'waiting']
export const HUMAN_OWNED = ['planned', 'blocked', 'done', 'cancelled']

// Allowed status changes: from → { to: actors allowed }.
const F = ['factory'], H = ['human'], FH = ['factory', 'human']
export const TRANSITIONS = {
  draft: { planned: F, blocked: F, cancelled: H },
  planned: { approved: H, draft: FH, cancelled: H },
  approved: { running: F, draft: F, blocked: F, cancelled: H },
  running: { waiting: F, blocked: F, done: F, cancelled: H },
  waiting: { running: FH, blocked: F, done: F, cancelled: FH },
  blocked: { running: H, draft: H, cancelled: H },
  done: {},
  cancelled: {},
}

export function checkTransition(from, to, actor) {
  if (from === to) return null
  const allowed = TRANSITIONS[from]?.[to]
  if (!allowed) return `status ${from} → ${to} is not a lifecycle transition`
  if (!allowed.includes(actor)) return `status ${from} → ${to} belongs to the ${allowed.join(' or ')}, not the ${actor}`
  return null
}

const BUILD = { feature: 'implement', bug: 'fix', chore: 'do' }
const AGENT = {
  plan: 'asf:planner', recheck: 'asf:planner', 'plan check': 'asf:reviewer',
  implement: 'asf:implementer', fix: 'asf:implementer', do: 'asf:implementer',
  review: 'asf:reviewer', check: 'asf:reviewer', reproduce: 'asf:bug-investigator', diagnose: 'asf:bug-investigator',
}
const PLANNING = ['plan', 'plan check', 'recheck']

export const isClaim = e => 'claim' in e.fields
const isNote = e => e.station === 'note' || e.outcome === 'stale'

// The newest entry that records a result: not a note, a stale marker or a claim.
export function lastResult(task) {
  for (let i = task.log.length - 1; i >= 0; i--) {
    const e = task.log[i]
    if (!isNote(e) && !isClaim(e)) return e
  }
  return null
}

// The claim in flight: the newest entry, when it is a claim with nothing after it but notes.
export function inFlight(task) {
  for (let i = task.log.length - 1; i >= 0; i--) {
    const e = task.log[i]
    if (isClaim(e)) return e
    if (!isNote(e)) return null
    if (e.outcome === 'stale') return null
  }
  return null
}

const round = e => (e && e.fields.round ? +e.fields.round : 0)
const after = (task, e) => task.log.slice(e ? e.index + 1 : 0)
const last = (task, pred) => [...task.log].reverse().find(pred) ?? null
const buildStation = task => BUILD[task.type] ?? 'implement'

function maxRound(task, stations) {
  return task.log.filter(e => stations.includes(e.station)).reduce((m, e) => Math.max(m, round(e)), 0)
}

// A merge: `follow up · merged`, a follow up with `pr: merged`, or (asf 0.3) a human `follow up · running`.
export function mergeEntry(task) {
  return last(task, e => e.station === 'follow up' &&
    (e.outcome === 'merged' || e.fields.pr === 'merged' || (e.outcome === 'running' && e.fields.actor === 'human')))
}

// When a task's change landed: merged, or done. null when it has not.
export function landedAt(task) {
  const m = mergeEntry(task)
  if (m) return m.at
  if (task.status === 'done') return task.log.at(-1)?.at ?? new Date(0)
  return null
}

// A draft has not passed (an amended plan must pass again); a blocked task has, if its log shows a pass.
function passedPlanCheck(task) {
  if (['planned', 'approved', 'running', 'waiting', 'done', 'cancelled'].includes(task.status)) return true
  if (task.status === 'draft') return false
  return task.log.some(e => (e.station === 'plan check' && e.outcome === 'planned') ||
    (e.station === 'plan' && e.outcome === 'planned'))
}

function planIsLegacy(task) {
  const p = last(task, e => PLANNING.includes(e.station))
  return !task.plan?.checklist && (!p || compareVersions(p.fields.asf ?? '0.0.0', '0.4.0') < 0)
}

const item = (task, station, extra = {}) => ({
  task: task.id, station, agent: AGENT[station] ?? null, round: extra.round ?? null, input: extra.input ?? null,
  status: extra.status ?? null, folder: task.folder, type: task.type, project: task.project, note: extra.note ?? null,
})

// What the task needs next, ignoring other tasks. Returns { item } or { none: reason }.
export function needs(task) {
  const L = lastResult(task)
  const s = task.status
  const build = buildStation(task)
  const sentBack = e => e && ((e.station === 'plan check' && e.outcome === 'failed') ||
    (['approve', 'unblock', 'recheck'].includes(e.station) && e.outcome === 'draft'))

  if (s === 'draft') {
    if (task.type === 'bug') {
      const rep = last(task, e => e.station === 'reproduce' && ['done', 'reproduced'].includes(e.outcome))
      if (!rep) return { item: item(task, 'reproduce') }
      if (!after(task, rep).some(e => e.station === 'diagnose' && ['done', 'diagnosed'].includes(e.outcome)))
        return { item: item(task, 'diagnose') }
    }
    if (L && L.station === 'plan' && L.outcome === 'done') return { item: item(task, 'plan check', { round: round(L) || 1 }) }
    const prev = maxRound(task, ['plan', 'plan check'])
    return { item: item(task, 'plan', { round: sentBack(L) ? prev + 1 : Math.max(prev, 1), input: sentBack(L) ? L.heading : null }) }
  }
  if (s === 'planned') {
    if (planIsLegacy(task)) return { item: item(task, 'plan', { status: 'draft', round: 1, note: 'plan written before asf 0.4.0 has no Checklist' }) }
    return { none: 'waits for the human: approve' }
  }
  if (s === 'blocked') return { none: 'waits for the human: unblock' }
  if (s === 'done' || s === 'cancelled') return { none: s }

  if (s === 'approved') {
    const lastBuild = last(task, e => e.station === build && !isClaim(e))
    const r = !lastBuild ? 1 : lastBuild.outcome === 'blocked' ? round(lastBuild) || 1 : maxRound(task, [build]) + 1
    return { item: item(task, build, { round: r, status: 'running' }) }
  }

  if (s === 'running') {
    if (!L) return { none: 'running with no entries' }
    const r = round(L) || maxRound(task, [build, 'verify', 'review', 'check'])
    const rework = input => ({ item: item(task, build, { round: r + 1, input }) })
    switch (L.station) {
      case 'unblock': {
        const b = last(task, e => e.outcome === 'blocked')
        if (!b) return { none: 'unblocked, but no blocked entry' }
        if (PLANNING.includes(b.station)) return { item: item(task, b.station, { round: round(b) || 1, input: L.heading }) }
        return { item: item(task, b.station, { round: round(b) || 1, input: L.heading }) }
      }
      case 'approve': case 'recheck':
        return { item: item(task, build, { round: maxRound(task, [build]) + 1 }) }
      case 'implement': case 'fix': case 'do':
        if (L.outcome !== 'done') return { none: `${L.station} · ${L.outcome}` }
        return { item: item(task, task.type === 'chore' ? 'check' : 'verify', { round: round(L) }) }
      case 'verify':
        return L.outcome === 'passed' ? { item: item(task, 'review', { round: round(L) }) } : rework(L.heading)
      case 'review':
        return L.outcome === 'approved' ? { item: item(task, 'deliver', { round: round(L) }) } : rework(L.heading)
      case 'check':
        return L.outcome === 'passed' ? { item: item(task, 'deliver', { round: round(L) }) } : rework(L.heading)
      case 'follow up':
        if (['changes', 'checks-failed', 'failed'].includes(L.outcome) || ['changes', 'checks-failed'].includes(L.fields.pr)) return rework(L.heading)
        break
      case 'monitor':
        if (L.outcome === 'failed' && task.type === 'bug') return { item: item(task, 'diagnose', { input: L.heading }) }
        if (L.outcome === 'passed') return { item: item(task, 'retro') }
        break
      case 'diagnose':
        return rework(L.heading)
      case 'deliver':
        if (L.outcome === 'reported') return { item: item(task, 'retro') }
        break
    }
    return { none: `no rule for running after ${L.station} · ${L.outcome}` }
  }

  if (s === 'waiting') {
    if (!L) return { none: 'waiting with no entries' }
    if (mergeEntry(task) && (L === mergeEntry(task) || L.station === 'monitor')) {
      if (L.station === 'monitor' && L.outcome === 'passed') return { item: item(task, 'retro') }
      if (L.station === 'monitor' && L.outcome === 'failed' && task.type === 'bug') return { item: item(task, 'diagnose', { status: 'running', input: L.heading }) }
      if (task.type === 'chore') return { item: item(task, 'retro') }
      return { item: item(task, 'monitor') }
    }
    return { none: 'waits for the pull request', poll: true }
  }
  return { none: `unknown status ${s}` }
}

// The open tasks that must have passed their plan check before this task is planned.
function earlierPlans(factory, task) {
  return factory.tasks.filter(o => o !== task && !['done', 'cancelled'].includes(o.status) && (
    (task.project && o.project === task.project && o.num < task.num) ||
    (task.repo && o.repo === task.repo && (o.created < task.created || (o.created === task.created && o.id < task.id)))))
}

function prioIndex(factory, task) {
  const key = task.project ?? 'ad hoc'
  const i = factory.priority.indexOf(key)
  return i === -1 ? factory.priority.length : i
}

export function sortKey(factory, task) {
  return [task.type === 'bug' ? 0 : 1, prioIndex(factory, task), task.project ? 0 : 1, task.num]
}

const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1; return 0 }

// Every task's state, with why it is not ready when it is not.
export function analyse(factory, { now = new Date(), staleAfter = '30m' } = {}) {
  const staleMs = parseDuration(staleAfter)
  const planningInFlight = new Set()
  for (const t of factory.tasks) {
    const c = inFlight(t)
    if (c && PLANNING.includes(c.station) && now - c.at < staleMs) {
      if (t.project) planningInFlight.add(`p:${t.project}`)
      if (t.repo) planningInFlight.add(`r:${t.repo}`)
    }
  }
  return factory.tasks.map(task => {
    const claim = inFlight(task)
    const out = { task, claim, stale: claim ? now - claim.at >= staleMs : false, waitingFor: [], item: null, reason: null, poll: false }
    if (claim && !out.stale) { out.reason = `in flight: ${claim.station} since ${claim.date} ${claim.time}`; return out }
    const n = needs(task)
    if (!n.item) { out.reason = n.none; out.poll = !!n.poll; return out }
    const it = n.item
    const project = factory.projects.find(p => p.id === task.project)
    if (project?.status === 'closed' && ['draft', 'planned'].includes(task.status)) { out.reason = 'project is closed'; return out }
    const deps = task.dependsOn.filter(id => { const d = factory.byId.get(id); return !d || !landedAt(d) })
    if (deps.length) {
      out.waitingFor = deps
      if (deps.some(id => factory.byId.get(id)?.status === 'cancelled')) out.reason = `a dependency is cancelled: ${deps.join(', ')}`
      else { out.reason = `waits for ${deps.join(', ')} to land`; return out }
      out.item = { ...it, station: 'block', agent: null, note: out.reason }
      return out
    }
    if (task.status === 'approved' && task.dependsOn.length) {
      const approvedAt = last(task, e => e.station === 'approve' && e.outcome === 'approved')?.at ?? new Date(0)
      const landed = task.dependsOn.map(id => landedAt(factory.byId.get(id))).filter(Boolean)
      const newest = landed.reduce((a, b) => (a > b ? a : b), new Date(0))
      const rechecked = task.log.some(e => e.station === 'recheck' && e.at >= newest)
      if (newest > approvedAt && !rechecked) {
        out.item = { ...it, station: 'recheck', agent: 'asf:planner', status: null, round: maxRound(task, ['plan', 'plan check']) || 1,
          note: 'plan approved before a dependency landed' }
      }
    }
    out.item ??= it
    if (PLANNING.includes(out.item.station)) {
      const before = earlierPlans(factory, task).filter(o => !passedPlanCheck(o))
      if (before.length) { out.waitingFor = before.map(o => o.id); out.reason = `planned in sequence: waits for ${out.waitingFor.join(', ')} to pass its plan check`; out.item = null; return out }
      if ((task.project && planningInFlight.has(`p:${task.project}`)) || (task.repo && planningInFlight.has(`r:${task.repo}`))) {
        out.reason = 'another plan is being written in this project or repository'; out.item = null; return out
      }
    }
    return out
  })
}

// The ready work items, in priority order, within the concurrency limit.
export function next(factory, opts = {}) {
  const states = analyse(factory, opts)
  const running = states.filter(s => s.claim && !s.stale).length
  const ready = states.filter(s => s.item).sort((a, b) => cmp(sortKey(factory, a.task), sortKey(factory, b.task)))
  const picked = [], planningKeys = new Set()
  const limit = opts.all ? Infinity : Math.max(0, (opts.limit ?? factory.concurrency) - (opts.all ? 0 : running))
  for (const s of ready) {
    if (picked.length >= limit) break
    if (PLANNING.includes(s.item.station)) {
      const keys = [s.task.project && `p:${s.task.project}`, s.task.repo && `r:${s.task.repo}`].filter(Boolean)
      if (keys.some(k => planningKeys.has(k))) continue
      keys.forEach(k => planningKeys.add(k))
    }
    picked.push({ ...s.item, stale: s.stale || undefined })
  }
  return { items: picked, running, states }
}
