// Search on its own, with no language model choosing the words: which way of searching finds more?
import { writeFileSync, mkdirSync } from 'node:fs'
import { it } from 'vitest'
import { find, searchByWords, fuse } from '../src/lib/find'
import { searchByMeaning } from '../src/lib/meaning'
import type { Bookmark } from '../src/lib/types'
import { CASES } from './cases'
import { library } from './library'

it('compares searching by words, by meaning and both', async () => {
  const { index } = library()
  const rows: Record<string, unknown>[] = []
  const ranked = (list: Bookmark[], want: string[]) => {
    const places = want.map((w) => list.findIndex((b) => b.url.includes(w))).filter((p) => p >= 0)
    return { hit: places.some((p) => p < 5), mrr: places.length ? 1 / (Math.min(...places) + 1) : 0 }
  }
  for (const mode of ['words', 'meaning', 'both'] as const) {
    for (const kind of ['words', 'meaning'] as const) {
      const cases = CASES.filter((c) => c.kind === kind)
      let hits = 0
      let mrr = 0
      let ms = 0
      for (const c of cases) {
        const start = performance.now()
        const { found } = await find(index, c.q, mode)
        ms += performance.now() - start
        const r = ranked(found, c.want!)
        hits += Number(r.hit)
        mrr += r.mrr
      }
      rows.push({ mode, questions: kind, n: cases.length, recallAt5: hits / cases.length, mrr: mrr / cases.length, msPerQuery: ms / cases.length })
    }
  }
  // How the similarity cut-off trades finding things against claiming things that are not there.
  const cutoffs = []
  for (const cut of [0, 0.5, 0.55, 0.6, 0.65]) {
    let found = 0
    let quiet = 0
    const wanted = CASES.filter((c) => c.kind === 'meaning' || c.kind === 'words')
    const absent = CASES.filter((c) => c.kind === 'none')
    for (const c of wanted) {
      const close = (await searchByMeaning(index, c.q)).filter((m) => m.score >= cut).slice(0, 8).map((m) => m.bookmark)
      found += Number(ranked(fuse([searchByWords(index, c.q), close]), c.want!).hit)
    }
    for (const c of absent) quiet += Number((await searchByMeaning(index, c.q))[0].score < cut)
    cutoffs.push({ cutoff: cut, bothRecallAt5: found / wanted.length, absentTopicsReturningNothingByMeaning: quiet / absent.length })
  }
  mkdirSync('eval/results', { recursive: true })
  writeFileSync('eval/results/search.json', JSON.stringify({ rows, cutoffs }, null, 2))
  console.table(rows)
  console.table(cutoffs)
})
