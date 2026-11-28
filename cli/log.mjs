// log.md: parse, validate and append entries. Every write to a log goes through here.

const HEADING = /^## (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) · (.+?) · (.+?)\s*$/

// The fields line's fixed keys, in the order a new entry writes them.
export const KEYS = ['asf', 'actor', 'claim', 'duration', 'tokens', 'cost', 'round', 'findings', 'items',
  'unchecked', 'cause', 'kind', 'rounds', 'rework', 'time', 'pr']

const KINDS = ['scope', 'budget', 'unclear', 'unreproducible', 'access', 'other']
const DURATION = /^(?=\d)(\d+h)?(\d+m)?(\d+s)?$/
const VALUE = {
  asf: v => /^\d+\.\d+\.\d+$/.test(v),
  actor: v => v === 'factory' || v === 'human',
  claim: v => /^[\w:.-]+$/.test(v),
  duration: v => DURATION.test(v),
  time: v => DURATION.test(v),
  tokens: v => /^\d+(\.\d+)?[kM]?$/.test(v),
  cost: v => /^\$\d+(\.\d+)?$/.test(v),
  round: v => /^\d+$/.test(v),
  findings: v => /^\d+$/.test(v),
  rounds: v => /^\d+$/.test(v),
  rework: v => /^\d+$/.test(v),
  items: v => v.split(',').every(s => /^([a-z][a-z0-9-]*-\d+|new)$/.test(s.trim())),
  unchecked: v => v.split(',').every(s => /^[a-z][a-z0-9-]*-\d+$/.test(s.trim())),
  cause: v => v.split(',').every(s => /^(plan|implementation|environment) \d+$/.test(s.trim())),
  kind: v => v.split(',').every(s => KINDS.includes(s.trim())),
  pr: v => ['merged', 'closed', 'changes', 'checks-failed', 'open'].includes(v),
}

export function checkField(key, value) {
  if (!KEYS.includes(key)) return `unknown field key "${key}"`
  if (!VALUE[key](String(value))) return `bad value for ${key}: "${value}"`
  return null
}

export function parseFields(line) {
  const fields = {}
  const order = []
  for (const part of line.replace(/^- /, '').split(' · ')) {
    const i = part.indexOf(': ')
    if (i === -1) continue
    const k = part.slice(0, i).trim()
    fields[k] = part.slice(i + 2).trim()
    order.push(k)
  }
  return { fields, order }
}

export function renderFields(fields, order) {
  const keys = [...new Set([...(order ?? []), ...Object.keys(fields)])].filter(k => fields[k] !== undefined && fields[k] !== '')
  return '- ' + keys.map(k => `${k}: ${fields[k]}`).join(' · ')
}

// Entries in file order: { index, line, date, time, at, station, outcome, fields, order, fieldsLine, text }.
export function parseLog(text) {
  const lines = text.split('\n')
  const entries = []
  for (let i = 0; i < lines.length; i++) {
    const m = HEADING.exec(lines[i])
    if (!m) continue
    const e = { index: entries.length, line: i, date: m[1], time: m[2], station: m[3].trim(), outcome: m[4].trim(),
      heading: lines[i].slice(3), fields: {}, order: [], fieldsLine: -1, text: '' }
    e.at = new Date(`${m[1]}T${m[2]}:00`)
    let j = i + 1
    while (j < lines.length && lines[j].trim() === '') j++
    if (j < lines.length && /^- \S+: /.test(lines[j]) && !HEADING.test(lines[j])) {
      Object.assign(e, parseFields(lines[j]))
      e.fieldsLine = j
      j++
    }
    const body = []
    while (j < lines.length && !HEADING.test(lines[j])) body.push(lines[j++])
    e.text = body.join('\n').trim()
    entries.push(e)
  }
  return entries
}

export function malformedHeadings(text) {
  return text.split('\n').map((l, i) => ({ l, i })).filter(({ l }) => l.startsWith('## ') && !HEADING.test(l))
}

export function formatEntry({ date, time, station, outcome, fields, text }) {
  const order = KEYS.filter(k => k in fields)
  const lines = [`## ${date} ${time} · ${station} · ${outcome}`, renderFields(fields, order)]
  if (text && text.trim()) lines.push(text.trim())
  return lines.join('\n')
}

export function appendEntry(logText, entry) {
  const base = logText.replace(/\s*$/, '')
  return `${base}\n\n${formatEntry(entry)}\n`
}

// Add or replace fields on one entry's fields line. New keys go after asf, actor and claim, in KEYS order.
export function updateFields(logText, entry, add) {
  const lines = logText.split('\n')
  const fields = { ...entry.fields, ...add }
  const head = ['asf', 'actor', 'claim'].filter(k => k in fields)
  const added = KEYS.filter(k => k in add && !entry.order.includes(k) && !head.includes(k))
  const rest = entry.order.filter(k => !head.includes(k))
  const order = [...head, ...added, ...rest]
  if (entry.fieldsLine === -1) lines.splice(entry.line + 1, 0, renderFields(fields, order))
  else lines[entry.fieldsLine] = renderFields(fields, order)
  return lines.join('\n')
}

export function nowStamp(env = process.env) {
  const d = env.ASF_NOW ? new Date(env.ASF_NOW) : new Date()
  const p = n => String(n).padStart(2, '0')
  return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}`, at: d }
}

export function parseDuration(s) {
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(s)
  if (!m || !s) throw new Error(`bad duration "${s}"`)
  return ((+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0)) * 1000
}
