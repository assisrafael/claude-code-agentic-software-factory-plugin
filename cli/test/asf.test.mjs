// Tests for the asf CLI, run against fresh copies of examples/sample-factory: node --test cli/test/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, writeFileSync, chmodSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { parseFrontmatter, setFrontmatterField } from '../md.mjs'
import { parseTaskId } from '../factory.mjs'
import { parseLog } from '../log.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const BIN = resolve(here, '../../bin/asf.mjs')
const SAMPLE = resolve(here, '../../examples/sample-factory')
const NOW = '2026-11-28T12:00:00'

function factory() {
  const dir = mkdtempSync(join(tmpdir(), 'asf-test-'))
  cpSync(SAMPLE, dir, { recursive: true })
  return dir
}

function asf(dir, args, env = {}) {
  const r = spawnSync(process.execPath, [BIN, ...args, '--factory', dir, '--json'],
    { encoding: 'utf8', env: { ...process.env, ASF_NOW: NOW, ...env } })
  let out = null
  try { out = JSON.parse(r.stdout) } catch { /* error output */ }
  return { code: r.status, out, stderr: r.stderr }
}

const task = (dir, rel) => join(dir, rel)
const RATE1 = 'projects/api-rate-limits/tasks/RATE-0001-per-key-limits'
const RATE2 = 'projects/api-rate-limits/tasks/RATE-0002-document-limits'
const THEME1 = 'projects/web-app-themes/tasks/THEME-0001-dark-mode'
const THEME2 = 'projects/web-app-themes/tasks/THEME-0002-high-contrast'
const SSO2 = 'projects/single-sign-on/tasks/SSO-0002-login-page'
const read = p => readFileSync(p, 'utf8')
const status = (dir, rel) => parseFrontmatter(read(join(dir, rel, 'task.md'))).data.status
const lastEntry = (dir, rel) => parseLog(read(join(dir, rel, 'log.md'))).at(-1)

test('ids are matched without regard to case or leading zeros', () => {
  assert.equal(parseTaskId('wapo-1').id, 'WAPO-0001')
  assert.equal(parseTaskId('t1').id, 'T000001')
  assert.equal(parseTaskId('THEME-0012').num, 12)
  assert.equal(parseTaskId('nope'), null)
})

test('frontmatter fields are set in place, keeping comments', () => {
  const t = '---\nid: X-0001\nstatus: draft        # see the lifecycle\npr:\n---\n\n# T\n'
  const u = setFrontmatterField(t, 'status', 'planned')
  assert.match(u, /^status: planned # see the lifecycle$/m)
  assert.equal(parseFrontmatter(u).data.status, 'planned')
  assert.match(setFrontmatterField(u, 'pr', 'https://x/1'), /^pr: https:\/\/x\/1$/m)
})

test('next lists the ready work in priority order', () => {
  const dir = factory()
  const all = asf(dir, ['next', '--all']).out.items.map(i => `${i.task} ${i.station} ${i.round ?? ''}`.trim())
  assert.deepEqual(all, ['RATE-0001 review 2', 'RATE-0002 plan 1', 'T000002 do 1'])
  const one = asf(dir, ['next']).out
  assert.equal(one.items.length, 1, 'concurrency defaults to 1')
  assert.equal(one.items[0].agent, 'asf:reviewer')
})

test('the first build after approval sets running; human statuses yield no work', () => {
  const dir = factory()
  const items = asf(dir, ['next', '--all']).out.items
  assert.equal(items.find(i => i.task === 'T000002').status, 'running')
  const st = asf(dir, ['status']).out.tasks
  const by = id => st.find(t => t.id === id)
  assert.equal(by('THEME-0001').needsHuman, true)
  assert.equal(by('SSO-0003').needsHuman, true)
  assert.deepEqual(by('THEME-0002').waitingFor, ['THEME-0001'])
  assert.equal(by('SSO-0002').next, null)
})

test('concurrency in factory.md raises the limit', () => {
  const dir = factory()
  const p = join(dir, 'factory.md')
  writeFileSync(p, read(p).replace('budget:', 'budget:\nconcurrency: 2'))
  assert.equal(asf(dir, ['next']).out.items.length, 2)
})

test('the sample factory is valid', () => {
  const r = asf(factory(), ['validate'])
  assert.equal(r.code, 0, JSON.stringify(r.out?.errors))
})

test('a claim takes the task out of next until it has a result, and cannot be taken twice', () => {
  const dir = factory()
  const c = asf(dir, ['claim', 'rate-1', 'review', '--round', '2', '--agent', 'asf:reviewer'])
  assert.equal(c.code, 0)
  assert.equal(lastEntry(dir, RATE1).fields.claim, 'asf:reviewer')
  assert.equal(asf(dir, ['claim', 'RATE-0001', 'review']).code, 3)
  assert.ok(!asf(dir, ['next', '--all']).out.items.some(i => i.task === 'RATE-0001'))
  // The agent logs its verdict: the task moves on to deliver.
  assert.equal(asf(dir, ['log', 'RATE-0001', 'review', 'approved', '--field', 'round=2', '--field', 'findings=0']).code, 0)
  const items = asf(dir, ['next', '--all']).out.items
  assert.equal(items.find(i => i.task === 'RATE-0001').station, 'deliver')
})

test('claiming the first build moves approved to running', () => {
  const dir = factory()
  const r = asf(dir, ['claim', 'T2', 'do', '--status', 'running', '--round', '1', '--agent', 'asf:implementer'])
  assert.equal(r.code, 0)
  assert.equal(status(dir, 'tasks/T000002-upgrade-node-ci'), 'running')
  assert.equal(lastEntry(dir, 'tasks/T000002-upgrade-node-ci').outcome, 'running')
})

test('a stale claim is reported, released, and its station is ready again', () => {
  const dir = factory()
  asf(dir, ['claim', 'RATE-0001', 'review', '--agent', 'asf:reviewer'])
  const later = { ASF_NOW: '2026-11-28T13:00:00' }
  assert.equal(asf(dir, ['stale', '--after', '30m'], later).out.stale.length, 1)
  asf(dir, ['stale', '--after', '30m', '--release'], later)
  assert.equal(lastEntry(dir, RATE1).outcome, 'stale')
  assert.equal(asf(dir, ['next'], later).out.items[0].station, 'review')
})

test('record adds measured fields to the agent entry after the claim', () => {
  const dir = factory()
  asf(dir, ['claim', 'RATE-0001', 'review', '--agent', 'asf:reviewer'])
  assert.equal(asf(dir, ['record', 'RATE-0001', '--duration', '1m30s']).code, 3, 'nothing to record before the agent logs')
  asf(dir, ['log', 'RATE-0001', 'review', 'approved', '--field', 'round=2', '--field', 'findings=0'])
  assert.equal(asf(dir, ['record', 'RATE-0001', '--duration', '1m30s', '--tokens', '32k']).code, 0)
  const e = lastEntry(dir, RATE1)
  assert.deepEqual(e.order, ['asf', 'actor', 'duration', 'tokens', 'round', 'findings'])
  assert.equal(asf(dir, ['record', 'RATE-0001', '--duration', '2m']).code, 2, 'no silent overwrite')
})

test('log writes the clock time and the plugin version, and validates fields', () => {
  const dir = factory()
  const v = JSON.parse(read(resolve(here, '../../.claude-plugin/plugin.json'))).version
  asf(dir, ['log', 'RATE-0002', 'note', 'draft', '--actor', 'human', '--text', 'A correction.'])
  const e = lastEntry(dir, RATE2)
  assert.equal(`${e.date} ${e.time}`, '2026-11-28 12:00')
  assert.equal(e.fields.asf, v)
  assert.equal(e.text, 'A correction.')
  assert.equal(asf(dir, ['log', 'RATE-0002', 'plan', 'done', '--field', 'duration=about 5m']).code, 2)
  assert.equal(asf(dir, ['log', 'RATE-0002', 'plan', 'done', '--field', 'colour=blue']).code, 2)
  assert.equal(asf(dir, ['log', 'RATE-0002', 'plan', 'done', '--field', 'asf=9.9.9']).code, 2)
})

test('status changes follow the lifecycle and belong to their owner', () => {
  const dir = factory()
  assert.equal(asf(dir, ['log', 'THEME-0001', 'approve', 'approved', '--status', 'approved']).code, 2, 'the factory cannot approve')
  assert.equal(asf(dir, ['log', 'THEME-0001', 'approve', 'yes', '--status', 'approved', '--actor', 'human']).code, 2, 'outcome must name the status')
  assert.equal(asf(dir, ['log', 'THEME-0001', 'approve', 'approved', '--status', 'approved', '--actor', 'human']).code, 0)
  assert.equal(status(dir, THEME1), 'approved')
  assert.equal(asf(dir, ['log', 'RATE-0002', 'plan', 'done', '--status', 'done']).code, 2, 'draft cannot jump to done')
  assert.equal(asf(dir, ['log', 'SSO-0003', 'unblock', 'running', '--status', 'running']).code, 2, 'only a human unblocks')
})

test('planning runs in sequence within a project', () => {
  const dir = factory()
  const p = join(dir, RATE1, 'task.md')
  writeFileSync(p, read(p).replace('status: running', 'status: draft'))
  const st = asf(dir, ['status']).out.tasks.find(t => t.id === 'RATE-0002')
  assert.equal(st.next, null)
  assert.deepEqual(st.waitingFor, ['RATE-0001'])
})

test('a plan approved before its dependency landed is re-checked first', () => {
  const dir = factory()
  const t2 = join(dir, THEME2, 'task.md')
  writeFileSync(t2, read(t2).replace('status: draft', 'status: approved'))
  writeFileSync(join(dir, THEME2, 'log.md'), read(join(dir, THEME2, 'log.md')) +
    '\n## 2026-11-28 09:40 · approve · approved\n- asf: 0.4.0 · actor: human\n')
  writeFileSync(join(dir, THEME2, 'plan.md'), '---\napproved: 2026-11-28\n---\n\n# Plan\n\n## Checklist\n')
  assert.ok(!asf(dir, ['next', '--all']).out.items.some(i => i.task === 'THEME-0002'), 'waits while THEME-0001 has not landed')
  const t1 = join(dir, THEME1, 'task.md')
  writeFileSync(t1, read(t1).replace('status: planned', 'status: waiting'))
  writeFileSync(join(dir, THEME1, 'log.md'), read(join(dir, THEME1, 'log.md')) +
    '\n## 2026-11-28 11:00 · follow up · merged\n- asf: 0.4.0 · actor: human\n')
  const it = asf(dir, ['next', '--all']).out.items.find(i => i.task === 'THEME-0002')
  assert.equal(it.station, 'recheck')
  assert.equal(it.agent, 'asf:planner')
  asf(dir, ['log', 'THEME-0002', 'recheck', 'approved', '--text', 'The plan still fits.'])
  assert.equal(asf(dir, ['next', '--all']).out.items.find(i => i.task === 'THEME-0002').station, 'implement')
})

test('poll reports pull request events through gh, and next --poll turns them into follow ups', () => {
  const dir = factory()
  const gh = join(dir, 'fake-gh')
  writeFileSync(gh, `#!/bin/sh\necho '{"state":"MERGED","mergedAt":"2026-11-28T10:00:00Z","reviews":[],"statusCheckRollup":[]}'\n`)
  chmodSync(gh, 0o755)
  const ev = asf(dir, ['poll'], { ASF_GH: gh }).out.events
  assert.deepEqual(ev.map(e => [e.task, e.event]), [['SSO-0002', 'merged']])
  const items = asf(dir, ['next', '--all', '--poll'], { ASF_GH: gh }).out.items
  assert.equal(items[0].task, 'SSO-0002')
  assert.equal(items[0].station, 'follow up')
  rmSync(gh)
})

test('after a merge a feature is monitored, and after monitoring its retro is due', () => {
  const dir = factory()
  asf(dir, ['log', 'SSO-0002', 'follow up', 'merged', '--actor', 'human', '--field', 'pr=merged'])
  assert.equal(asf(dir, ['next', '--all']).out.items.find(i => i.task === 'SSO-0002').station, 'monitor')
  asf(dir, ['log', 'SSO-0002', 'monitor', 'passed'])
  assert.equal(asf(dir, ['next', '--all']).out.items.find(i => i.task === 'SSO-0002').station, 'retro')
  assert.equal(asf(dir, ['log', 'SSO-0002', 'retro', 'done', '--status', 'done', '--field', 'rounds=2', '--field', 'rework=1']).code, 0)
  assert.equal(status(dir, SSO2), 'done')
})

test('validate catches broken files', () => {
  const dir = factory()
  const log = join(dir, RATE2, 'log.md')
  writeFileSync(log, read(log) + '\n## 2026-11-24 09:00 · plan · done\n- asf: 0.4.0 · actor: factory · duration: about 5m\n')
  const r = asf(dir, ['validate'])
  assert.equal(r.code, 1)
  const msgs = r.out.errors.map(e => e.msg).join('\n')
  assert.match(msgs, /bad value for duration/)
  assert.match(msgs, /out of time order/)
})
