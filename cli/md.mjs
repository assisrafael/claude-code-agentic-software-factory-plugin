// Frontmatter and section helpers for the factory's Markdown files.

const FM = /^---\n([\s\S]*?)\n---\n?/

// Parse `key: value  # comment` lines. Lists are `[a, b]`; empty values are ''.
export function parseFrontmatter(text) {
  const m = FM.exec(text)
  const data = {}
  if (!m) return { data, body: text, present: false }
  for (const line of m[1].split('\n')) {
    const kv = /^([A-Za-z_][\w-]*):(.*)$/.exec(line)
    if (!kv) continue
    data[kv[1]] = parseValue(stripComment(kv[2]).trim())
  }
  return { data, body: text.slice(m[0].length), present: true }
}

function stripComment(v) {
  const i = v.search(/\s#\s/)
  return i === -1 ? v : v.slice(0, i)
}

function parseValue(v) {
  if (v.startsWith('[') && v.endsWith(']')) {
    const inner = v.slice(1, -1).trim()
    return inner === '' ? [] : inner.split(',').map(s => s.trim()).filter(Boolean)
  }
  return v
}

// Replace (or add) one frontmatter field, keeping any trailing comment on its line.
export function setFrontmatterField(text, key, value) {
  const m = FM.exec(text)
  if (!m) throw new Error('no frontmatter')
  const rendered = Array.isArray(value) ? `[${value.join(', ')}]` : String(value ?? '')
  const lines = m[1].split('\n')
  const i = lines.findIndex(l => l.startsWith(`${key}:`))
  const head = rendered ? `${key}: ${rendered}` : `${key}:`
  if (i === -1) {
    lines.push(head)
  } else {
    const rest = lines[i].slice(key.length + 1)
    const ci = rest.search(/\s#\s/)
    lines[i] = ci === -1 ? head : `${head} ${rest.slice(ci).trim()}`
  }
  return `---\n${lines.join('\n')}\n---\n` + text.slice(m[0].length)
}

// The first `# Heading` of a document.
export function title(text) {
  const m = /^# (.+)$/m.exec(text)
  return m ? m[1].trim() : ''
}

// The lines of a `## Section` (up to the next `## `), or null when absent.
export function section(text, name) {
  const lines = text.split('\n')
  const start = lines.findIndex(l => l.trim() === `## ${name}`)
  if (start === -1) return null
  const out = []
  for (let i = start + 1; i < lines.length; i++) {
    if (/^## /.test(lines[i])) break
    out.push(lines[i])
  }
  return out
}
