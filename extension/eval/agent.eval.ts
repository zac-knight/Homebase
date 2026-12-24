// The whole assistant, with a real model: does it pick the right tool, find the right pages,
// suggest the right change, and avoid inventing things?
//   EVAL_MODEL=qwen3:4b EVAL_SEARCH=words npx vitest run -c vitest.eval.config.ts agent
import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { ask, MODEL, SEARCH, type Library, type Turn } from '../src/lib/chat'
import type { SearchMode } from '../src/lib/find'
import { CASES, HELD_OUT, type Case } from './cases'
import { library } from './library'

const model = process.env.EVAL_MODEL ?? MODEL
const search = (process.env.EVAL_SEARCH as SearchMode | undefined) ?? SEARCH
const heldOut = process.env.EVAL_SET === 'heldout'
const cases = heldOut ? HELD_OUT : CASES
// Unlabelled full runs make the model comparison; labelled runs are before-and-after checks.
const label = process.env.EVAL_LABEL
const series = heldOut ? `heldout-${label ?? 'now'}` : label ? `full-${label}` : 'agent'
const file = `eval/results/${series}-${model.replace(/[^a-z0-9.]+/gi, '-')}-${search}.json`

/** Listed items or web addresses in a reply that match nothing in the library. */
function invented(reply: string, pages: { title: string; url: string; folderName?: string }[]): string[] {
  const known = pages.flatMap((p) => [p.title, p.folderName ?? p.title, new URL(p.url).hostname.replace(/^www\./, '')]).map((s) => s.toLowerCase())
  const listed = reply.split('\n').filter((l) => /^\s*([-•*]|\d+\.)\s+\S/.test(l))
  const strays = listed.filter((l) => !known.some((k) => l.toLowerCase().includes(k.slice(0, 14))))
  const sites = (reply.match(/\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|org|net|io|dev|edu|club)\b/gi) ?? []).filter((s) => !known.some((k) => k.includes(s.toLowerCase().replace(/^www\./, ''))))
  return [...strays, ...sites]
}

async function run(c: Case, lib: Library) {
  const start = performance.now()
  let turn: Turn
  try {
    turn = await ask([{ role: 'user', content: c.q }], lib, AbortSignal.timeout(180_000), () => {}, { model, search })
  } catch (error) {
    return { kind: c.kind, q: c.q, error: String(error), passed: false, seconds: (performance.now() - start) / 1000 }
  }
  const links = (turn.links ?? []).map((b) => b.url)
  const proposals = turn.proposals ?? []
  const steps = turn.steps ?? []
  const toolOk = steps.some((s) => c.tools.includes(s.tool))
  const found = (c.want ?? []).every((w) => links.some((u) => u.includes(w)))
  const says = c.says ? c.says.test(turn.content) : true
  // Recent pages count as real too, not only bookmarks.
  const made = invented(turn.content, [...lib.bookmarks, ...((await lib.activity?.()) ?? [])])
  const asked = c.change
  const matches = (p: (typeof proposals)[number]) => !!asked && p.kind === asked.kind && p.url.includes(asked.url) && (!asked.to || p.to === asked.to)
  const changeOk = c.kind === 'change' ? proposals.some(matches) : true
  // "Clean up my duplicates" rightly removes every spare copy, not only the first.
  const unasked = proposals.filter((p) => !matches(p) && !(p.kind === 'remove' && c.also?.some((piece) => p.url.includes(piece)))).length
  const base = { kind: c.kind, q: c.q, reply: turn.content, links: links.length, steps, proposals, toolOk, found, made, changeOk, unasked, seconds: (performance.now() - start) / 1000 }
  return { ...base, passed: toolOk && found && says && changeOk && unasked === 0 && made.length === 0 }
}

it(`scores ${model} searching by ${search}`, async () => {
  const results = []
  mkdirSync('eval/results', { recursive: true })
  // Saved after every question, so a slow or interrupted run still leaves what it did.
  for (const c of cases) {
    results.push(await run(c, library()))
    writeFileSync(file, JSON.stringify({ model, search, asked: cases.length, results }, null, 2))
  }
  console.log(model, search, `${results.filter((r) => r.passed).length}/${results.length} passed`)
  expect(results.filter((r) => 'error' in r).length).toBeLessThan(results.length / 2)
})
