// The assistant's search: by words, by meaning, or both merged. The evaluation compares the three.

import { searchByMeaning, CLOSE_ENOUGH } from './meaning'
import type { IndexedBookmark } from './search'
import type { Bookmark } from './types'

export type SearchMode = 'words' | 'meaning' | 'both'

const FILLER = new Set(['a', 'an', 'and', 'the', 'my', 'me', 'for', 'of', 'to', 'in', 'on', 'i', 'is', 'do', 'have', 'any', 'some', 'something', 'about', 'find', 'show', 'link', 'links', 'bookmark', 'bookmarks', 'page', 'pages', 'site', 'sites'])

/** The words in a query that say what it is about. */
export const wordsOf = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !FILLER.has(w))

/** Whole words or their beginnings only: a loose match (rust in "crust") reads as an answer. */
export function searchByWords(index: IndexedBookmark[], query: string, opens = new Map<string, number>()): Bookmark[] {
  const words = wordsOf(query)
  return index
    .map((item) => {
      const has = item.haystack.split(/[^a-z0-9]+/)
      return { b: item.bookmark, score: words.filter((w) => has.some((h) => h.startsWith(w))).length }
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || (opens.get(y.b.url) ?? 0) - (opens.get(x.b.url) ?? 0))
    .map((x) => x.b)
}

/** Reciprocal rank fusion: a page ranked well by either list rises to the top. */
export function fuse(lists: Bookmark[][]): Bookmark[] {
  const score = new Map<string, number>()
  const byId = new Map<string, Bookmark>()
  for (const list of lists)
    list.forEach((b, rank) => {
      byId.set(b.id, b)
      score.set(b.id, (score.get(b.id) ?? 0) + 1 / (60 + rank))
    })
  return [...byId.values()].sort((a, b) => score.get(b.id)! - score.get(a.id)!)
}

export async function find(index: IndexedBookmark[], query: string, mode: SearchMode, opens?: Map<string, number>, signal?: AbortSignal): Promise<{ found: Bookmark[]; used: SearchMode }> {
  const words = searchByWords(index, query, opens)
  if (mode === 'words') return { found: words, used: 'words' }
  try {
    const meaning = (await searchByMeaning(index, query, signal)).filter((m) => m.score >= CLOSE_ENOUGH).slice(0, 8).map((m) => m.bookmark)
    return { found: mode === 'meaning' ? meaning : fuse([words, meaning]), used: mode }
  } catch (error) {
    if (signal?.aborted) throw error
    // The embedding model is optional: without it the assistant still searches by words.
    return { found: words, used: 'words' }
  }
}
