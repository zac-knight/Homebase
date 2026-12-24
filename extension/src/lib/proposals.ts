// Changes the assistant may suggest. It can only describe them: nothing here touches the browser
// until the user presses Approve, which calls applyProposal.

import { wordsOf } from './find'
import { loadBookmarks, loadFolders, moveBookmark, removeBookmark, renameBookmark, type FolderInfo } from './platform'
import type { Bookmark } from './types'
import { canonicalise } from './urls'

export interface Proposal {
  kind: 'move' | 'rename' | 'remove'
  bookmarkId: string
  url: string
  title: string
  folderName: string
  folderId: string
  /** What it would become: the new folder or title. For a removal, where the kept copy lives. */
  to: string
  toFolderId?: string
}

/**
 * The bookmark the model meant: by id or, since small models often skip the search that gives them
 * one, by words from its title when only one page fits. The user sees which before anything changes.
 */
function meant(kind: Proposal['kind'], said: string, bookmarks: Bookmark[]): Bookmark | string {
  const exact = bookmarks.find((b) => b.id === said)
  if (exact) return exact
  const words = /^\d+$/.test(said) ? [] : wordsOf(said)
  const fits = words.length
    ? bookmarks.filter((b) => {
        const has = `${b.title} ${b.url}`.toLowerCase().split(/[^a-z0-9]+/)
        return words.every((w) => has.some((h) => h.startsWith(w)))
      })
    : []
  // Copies of one page are interchangeable when the job is to remove a spare.
  const copies = kind === 'remove' && new Set(fits.map((b) => canonicalise(b.url))).size === 1
  if (fits.length === 1 || copies) return fits[fits.length - 1]
  if (fits.length) return `Several bookmarks match. Call again with one of these ids: ${fits.slice(0, 5).map((b) => `${b.id} (${b.title})`).join(', ')}.`
  return 'There is no bookmark with that id. Call search_bookmarks with words from its title, then call this again with the id it returns.'
}

/** Checks a suggestion against the real library. A string is the reason it was refused. */
export function propose(kind: Proposal['kind'], args: Record<string, unknown>, bookmarks: Bookmark[], folders: FolderInfo[], earlier: Proposal[]): Proposal | string {
  const b = meant(kind, String(args.id ?? '').trim(), bookmarks)
  if (typeof b === 'string') return b
  if (earlier.some((p) => p.bookmarkId === b.id)) return 'A change to that bookmark has already been suggested.'
  if (earlier.length >= 10) return 'Ten changes are waiting already. Let the user deal with those first.'
  const base = { kind, bookmarkId: b.id, url: b.url, title: b.title, folderName: b.folderName, folderId: b.folderId }

  if (kind === 'move') {
    const wanted = String(args.folder ?? '').trim().toLowerCase()
    const folder = folders.find((f) => f.name.toLowerCase() === wanted)
    if (!folder) return `There is no folder with that name. The folders are: ${folders.map((f) => f.name).join(', ')}.`
    if (folder.name.toLowerCase() === b.folderName.toLowerCase()) return 'It is already in that folder.'
    return { ...base, to: folder.name, toFolderId: folder.id }
  }
  if (kind === 'rename') {
    const title = String(args.title ?? '').trim()
    if (!title || title.length > 100) return 'A title needs to be 1 to 100 characters.'
    if (title === b.title) return 'That is already its title.'
    return { ...base, to: title }
  }
  // Only spare copies can be removed, so no page is ever lost, whatever the model was told.
  const others = bookmarks.filter((x) => x.id !== b.id && canonicalise(x.url) === canonicalise(b.url) && !earlier.some((p) => p.kind === 'remove' && p.bookmarkId === x.id))
  if (!others.length) return 'Only a spare copy of a page that is saved twice can be removed.'
  return { ...base, to: others[0].folderName }
}

/** Makes an approved change and returns how to undo it. Refuses if the bookmark has since changed. */
export async function applyProposal(p: Proposal): Promise<() => Promise<void>> {
  const [bookmarks, folders] = await Promise.all([loadBookmarks(), loadFolders()])
  const now = bookmarks.find((b) => b.id === p.bookmarkId)
  if (!now || now.title !== p.title || now.folderId !== p.folderId || now.url !== p.url) throw new Error('This has changed since it was suggested.')
  if (p.kind === 'rename') {
    await renameBookmark(now, p.to)
    return () => renameBookmark({ ...now, title: p.to }, now.title)
  }
  if (p.kind === 'move') {
    const folder = folders.find((f) => f.id === p.toFolderId)
    if (!folder) throw new Error('That folder no longer exists.')
    await moveBookmark(now, folder)
    return () => moveBookmark({ ...now, folderId: folder.id }, { id: now.folderId, name: now.folderName })
  }
  if (!bookmarks.some((b) => b.id !== now.id && canonicalise(b.url) === canonicalise(now.url))) throw new Error('It is now the only copy, so it was kept.')
  const undo = await removeBookmark(now)
  return async () => void (await undo())
}
