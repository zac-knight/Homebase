// Search by meaning: a small embedding model on this computer turns text into vectors, so
// "something about making bread" can find a sourdough page that never says "making bread".

import type { IndexedBookmark } from './search'
import type { Bookmark } from './types'

export const EMBED_MODEL = 'nomic-embed-text'
const URL = 'http://localhost:11434/api/embed'
/** Below this similarity a page is not treated as a match. Chosen on the evaluation set. */
export const CLOSE_ENOUGH = 0.5

// Vectors are kept for as long as the tab is open, so each bookmark is only read once.
const cache = new Map<string, number[]>()

async function embed(texts: string[], signal?: AbortSignal): Promise<number[][]> {
  const missing = [...new Set(texts)].filter((t) => !cache.has(t))
  for (let i = 0; i < missing.length; i += 64) {
    const input = missing.slice(i, i + 64)
    const response = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal, body: JSON.stringify({ model: EMBED_MODEL, input }) })
    if (!response.ok) throw new Error(`Embedding failed (${response.status})`)
    const { embeddings } = (await response.json()) as { embeddings: number[][] }
    embeddings.forEach((v, k) => cache.set(input[k], v))
  }
  return texts.map((t) => cache.get(t)!)
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0
  let aa = 0
  let bb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    aa += a[i] * a[i]
    bb += b[i] * b[i]
  }
  return dot / (Math.sqrt(aa * bb) || 1)
}

// The prefixes are what this embedding model was trained with.
const documentText = ({ bookmark, domain }: IndexedBookmark) => `search_document: ${bookmark.title}. Folder: ${bookmark.folderName}. Site: ${domain}`

/** Bookmarks ordered by closeness in meaning to the query, with their similarity. */
export async function searchByMeaning(index: IndexedBookmark[], query: string, signal?: AbortSignal): Promise<{ bookmark: Bookmark; score: number }[]> {
  if (!index.length || !query.trim()) return []
  const [q, ...documents] = await embed([`search_query: ${query.trim()}`, ...index.map(documentText)], signal)
  return index.map((item, i) => ({ bookmark: item.bookmark, score: cosine(q, documents[i]) })).sort((a, b) => b.score - a.score)
}
