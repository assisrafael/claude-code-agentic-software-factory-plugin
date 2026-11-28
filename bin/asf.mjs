#!/usr/bin/env node
// asf: the factory's deterministic CLI. Run it from inside a factory folder, or pass --factory <path>.
import { parseArgs } from 'node:util'
import { findRoot, pluginVersion } from '../cli/factory.mjs'
import { cmdClaim, cmdLog, cmdNext, cmdPoll, cmdRecord, cmdStale, cmdStatus, cmdValidate } from '../cli/commands.mjs'

const HELP = `asf ${pluginVersion()}: the agentic software factory CLI

  asf next [--limit n] [--all] [--poll]       ready work items, in priority order
  asf claim <task> <station> [--round n] [--status s] [--agent a]
  asf log <task> <station> <outcome> [--actor factory|human] [--status s] [--field k=v]... [--text t | --text-file f]
  asf record <task> [--station s] [--duration d] [--tokens t] [--cost c] [--force]
  asf stale [--after 30m] [--release]         claims with no result past the timeout
  asf poll                                    pull request events of waiting tasks (uses gh)
  asf status [task]                           tasks, what each needs, and what needs a human
  asf validate                                every factory file against the formats

Options: --factory <path> (default: the factory folder above the current directory), --json.
Exit codes: 0 ok, 1 validation errors, 2 bad usage or refused, 3 conflict (already claimed, nothing to record).`

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    factory: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    limit: { type: 'string' }, all: { type: 'boolean' }, poll: { type: 'boolean' }, 'stale-after': { type: 'string' },
    round: { type: 'string' }, status: { type: 'string' }, agent: { type: 'string' }, actor: { type: 'string' },
    field: { type: 'string', multiple: true }, text: { type: 'string' }, 'text-file': { type: 'string' },
    station: { type: 'string' }, duration: { type: 'string' }, tokens: { type: 'string' }, cost: { type: 'string' },
    force: { type: 'boolean' }, after: { type: 'string' }, release: { type: 'boolean' }, version: { type: 'boolean' },
  },
})

const [cmd, ...args] = positionals
if (values.version) { console.log(pluginVersion()); process.exit(0) }
if (!cmd || values.help || cmd === 'help') { console.log(HELP); process.exit(cmd || values.help ? 0 : 2) }

const run = { next: () => cmdNext(root, values), claim: () => cmdClaim(root, args, values), log: () => cmdLog(root, args, values),
  record: () => cmdRecord(root, args, values), stale: () => cmdStale(root, values), poll: () => cmdPoll(root),
  status: () => cmdStatus(root, args), validate: () => cmdValidate(root) }[cmd]
if (!run) { console.error(`unknown command "${cmd}"\n\n${HELP}`); process.exit(2) }

const root = values.factory ?? findRoot()
if (!root) { console.error('not inside a factory folder (no factory.md above here); pass --factory <path>'); process.exit(2) }

try {
  const { code, out, text } = run()
  if (values.json) console.log(JSON.stringify(out, null, 2))
  else if (out?.error) console.error(out.error)
  else console.log(text ?? JSON.stringify(out, null, 2))
  process.exit(code)
} catch (e) {
  console.error(e.message)
  process.exit(2)
}
