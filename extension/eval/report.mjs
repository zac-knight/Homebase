// Turns the raw results into eval/RESULTS.md:  node eval/report.mjs
// agent-*.json are full runs on the current code. full-before-*, full-after-* and heldout-* are
// the before-and-after checks around the December 2026 fixes, and are only there on the machine
// that ran them.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('./results/', import.meta.url)
const read = (f) => (existsSync(new URL(f, dir)) ? JSON.parse(readFileSync(new URL(f, dir), 'utf8')) : null)
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n')
const pct = (list, ok) => (list.length ? `${Math.round((100 * list.filter(ok).length) / list.length)}%` : '–')
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const of = (run, ...kinds) => run.results.filter((x) => kinds.includes(x.kind))
const score = (run) => (run ? `${run.results.filter((x) => x.passed).length}/${run.results.length}` : '–')
const name = (run) => [run.model, { both: 'words and meaning', words: 'words only', meaning: 'meaning only' }[run.search]]

// "Nothing saved" answers that still had links under them. Early runs did not record the links
// shown, which were then everything the search returned, so that count is used instead.
const stray = (x) => (x.links ?? (x.steps ?? []).reduce((n, s) => n + (parseInt(s.summary) || 0), 0)) > 0
const strays = (run) => (run ? `${of(run, 'none').filter(stray).length}/${of(run, 'none').length}` : '–')

const search = read('search.json')
const runs = readdirSync(dir)
  .filter((f) => f.startsWith('agent-'))
  .map(read)
  .sort((a, b) => b.results.filter((x) => x.passed).length - a.results.filter((x) => x.passed).length)
const kinds = [...new Set(runs.flatMap((r) => r.results.map((x) => x.kind)))]

const main = runs.find((r) => r.model === 'qwen3:8b' && r.search === 'both')
const compared = [
  ['qwen3:8b, words and meaning', read('full-before-qwen3-8b-both.json'), main],
  ['qwen3:8b, words only', read('full-before-qwen3-8b-words.json'), runs.find((r) => r.model === 'qwen3:8b' && r.search === 'words')],
  ['llama3.2:3b, words and meaning', read('full-before-llama3.2-3b-both.json'), runs.find((r) => r.model === 'llama3.2:3b')],
  ['12 fresh questions (qwen3:8b)', read('heldout-before-qwen3-8b-both.json'), read('heldout-after-qwen3-8b-both.json')],
].filter(([, before]) => before)

const beforeAfter = !compared.length
  ? ''
  : `## Before and after the fixes

${table(['Setup', 'Passed before', 'Passed after'], compared.map(([label, before, after]) => [label, score(before), score(after)]))}

"Nothing saved" answers with unrelated links under them (qwen3:8b): **${strays(compared[0][1])} before, ${strays(compared[0][2])} after**.
The evaluation did not check this at first, so it passed answers a user would have found confusing.

What changed:

1. A suggested change can name a bookmark by its title when only one page fits, because small models
   often skipped the search that gives them an id. Nothing changes without approval either way.
2. The instructions now say to search even when a question sounds general, to propose removing spare
   copies when asked to clean up, and to retry after a tool error.
3. "change", "shift", "edit" and "call it" now count as asking for a change.
4. Links under an answer follow it: the pages it names, none when it says there are none.
   Any still counted in "after" came from phrasings this missed ("No yoga videos found"). The filter
   was widened afterwards; that is covered by a unit test but the questions were not run again.

One side effect of point 2: the example in the instructions, "how do I fix a dripping tap?", was copied
by \`llama3.2:3b\`, which searched for it instead of some questions. \`qwen3:8b\` did not. A smaller
model would need that example taken out.

One test was also wrong: asked to clean up duplicates, suggesting both spare copies was marked as a
mistake. It was corrected, and the saved results re-marked.

The fixes came from reading failures on the 78 questions, so the "after" score on those flatters them.
The 12 fresh questions were written before the fixes and are the fairer check, though 12 is very few and
one of them tests the wording added in point 3.
`

writeFileSync(
  new URL('./RESULTS.md', import.meta.url),
  `# Assistant evaluation

Written by \`node eval/report.mjs\` on ${new Date().toLocaleDateString('en-CA')}. To rerun the default setup: \`npm run eval\`
(needs Ollama). Another one: \`EVAL_MODEL=llama3.2:3b npx vitest run -c vitest.eval.config.ts agent\`.

**Limits:** the library is the 58-page demo set plus two planted duplicates, the questions were written by
the same author as the assistant, and each was asked once at temperature 0. The similarity cut-off was
chosen on these same questions. Treat this as a regression check, not as proof of accuracy on a real library.
Every question is asked in a fresh chat, so follow-ups are not tested. One follow-up fault was found by hand
and fixed: “where was I?” searched for the previous question's topic.

## Models and search methods

${table(['Model', 'Search', 'Passed', 'Right tool', 'Pages found', 'Right change', 'Invented something', 'Median seconds'], runs.map((r) => [...name(r), score(r), pct(r.results, (x) => x.toolOk), pct(of(r, 'words', 'meaning', 'usage', 'duplicates', 'recent'), (x) => x.found), pct(of(r, 'change'), (x) => x.changeOk), pct(r.results, (x) => x.made?.length > 0), median(r.results.map((x) => x.seconds)).toFixed(1)]))}

\`qwen3:4b\` was also tried: it did not finish the 78 questions within an hour, where \`qwen3:8b\` took
about 13 minutes, so it has no score.

### Passed, by type of question

${table(['Model', 'Search', ...kinds], runs.map((r) => [...name(r), ...kinds.map((k) => `${of(r, k).filter((x) => x.passed).length}/${of(r, k).length}`)]))}

${beforeAfter}
## Search alone (no language model)

The raw question is used as the search, which is harder than what happens in chat, where the model
picks the words. Merging the two is not automatically better than meaning alone: compare the
reworded rows. Meaning alone was not run with a language model.

${table(['Method', 'Questions', 'Found in top 5', 'Mean reciprocal rank', 'ms per query'], search.rows.map((r) => [r.mode, r.questions === 'words' ? 'naming the page' : 'reworded', `${Math.round(r.recallAt5 * 100)}%`, r.mrr.toFixed(2), r.msPerQuery.toFixed(1)]))}

### Similarity cut-off

${table(['Cut-off', 'Found in top 5 (both)', 'Absent topics with no meaning match'], search.cutoffs.map((c) => [c.cutoff, `${Math.round(c.bothRecallAt5 * 100)}%`, `${Math.round(c.absentTopicsReturningNothingByMeaning * 100)}%`]))}
`,
)
