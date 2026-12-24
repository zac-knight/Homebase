import { DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useRef, useState } from 'react'
import { asUrl } from '../lib/platform'
import type { Bookmark, Settings } from '../lib/types'
import { isWebUrl } from '../lib/urls'
import { BookmarkRow, Favicon, Icon, hue, wheelSideways, HideButton } from './ui'

export interface Folder {
  id: string
  /** Every folder that shares this name; they show as one card and change together. */
  ids: string[]
  name: string
  bookmarks: Bookmark[]
  /** Chrome's own containers (Bookmarks bar and so on) cannot be renamed or deleted. */
  locked: boolean
}

const VIRTUALISE_ABOVE = 12

function useDragSensors() {
  return useSensors(
    // A few pixels of travel before a drag starts, so plain clicks on links still navigate.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // Space picks up and drops; Enter is left alone so it still follows the link.
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] } }),
  )
}

function reorder(ids: string[], event: DragEndEvent): string[] | null {
  const { active, over } = event
  if (!over || active.id === over.id) return null
  return arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
}

// ---- favourites --------------------------------------------------------------------------

/** True from the width where the two-column layout starts. */
function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  useEffect(() => {
    const list = window.matchMedia('(min-width: 1024px)')
    const on = () => setWide(list.matches)
    list.addEventListener('change', on)
    return () => list.removeEventListener('change', on)
  }, [])
  return wide
}

function FavouriteTile({ bookmark, index, onOpen, onUnpin, newTab }: { bookmark: Bookmark; index: number; onOpen: (b: Bookmark) => void; onUnpin: (b: Bookmark) => void; newTab: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: bookmark.id, attributes: { role: 'link', roleDescription: 'sortable link' } })
  const dragged = useRef(false)
  const wide = useWide()
  if (isDragging) dragged.current = true
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition, '--i': index + 4 } as React.CSSProperties} className={`enter group relative ${isDragging ? 'z-10 opacity-80' : ''}`}>
      <a
        {...attributes}
        {...listeners}
        href={bookmark.url}
        {...(newTab ? { target: '_blank', rel: 'noopener' } : {})}
        draggable={false}
        title={bookmark.title}
        onClick={(e) => {
          // The click that ends a drag must not navigate.
          if (dragged.current) e.preventDefault()
          else onOpen(bookmark)
          dragged.current = false
        }}
        className="surface glow-hover flex h-11 items-center gap-2.5 rounded-full border border-line bg-card pr-5 pl-3 text-sm hover:-translate-y-0.5 lg:h-14 lg:gap-3 lg:pr-6 lg:pl-3.5 lg:font-medium"
      >
        <Favicon url={bookmark.url} size={wide ? 28 : 22} />
        <span className="max-w-[11rem] truncate lg:max-w-[18rem]">{bookmark.title}</span>
      </a>
      <button
        type="button"
        aria-label={`Unpin ${bookmark.title}`}
        onClick={() => onUnpin(bookmark)}
        className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border border-line bg-card text-muted opacity-0 hover:text-ink group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Icon name="close" className="size-3" />
      </button>
    </li>
  )
}

export function FavouritesRow({ favourites, onOpen, onUnpin, onReorder, newTab }: { favourites: Bookmark[]; onOpen: (b: Bookmark) => void; onUnpin: (b: Bookmark) => void; onReorder: (ids: string[]) => void; newTab: boolean }) {
  const sensors = useDragSensors()
  const ids = favourites.map((b) => b.id)
  return (
    <section aria-labelledby="favourites-heading">
      <h2 id="favourites-heading" className="sr-only lg:not-sr-only lg:mb-2.5 lg:text-center lg:text-xs lg:font-semibold lg:tracking-wide lg:text-muted lg:uppercase">
        Favourites
      </h2>
      {favourites.length === 0 ? (
        <p style={{ '--i': 4 } as React.CSSProperties} className="enter text-center text-sm text-muted">Pin a bookmark with its star and it will stay here.</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => { const next = reorder(ids, e); if (next) onReorder(next) }}>
          <SortableContext items={ids} strategy={rectSortingStrategy}>
            <ul className="flex flex-wrap justify-center gap-3">
              {favourites.map((b, i) => (
                <FavouriteTile key={b.id} bookmark={b} index={i} onOpen={onOpen} onUnpin={onUnpin} newTab={newTab} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </section>
  )
}

interface ListProps {
  bookmarks: Bookmark[]
  pinned: Set<string>
  onOpen: (b: Bookmark) => void
  onTogglePin: (b: Bookmark) => void
  onRemove: (b: Bookmark) => void
  onRenameLink?: (b: Bookmark, title: string) => void
  rowHeight: number
  newTab: boolean
  /** Small tags by link id, e.g. how often the busiest ones are opened. */
  badges: Map<string, string>
}

/** Only the rows in view are in the DOM, so a folder with thousands of links costs the same as one with twelve. */
function VirtualList({ bookmarks, pinned, onOpen, onTogglePin, onRemove, onRenameLink, rowHeight, newTab, badges }: ListProps) {
  const scroller = useRef<HTMLDivElement>(null)
  const virtual = useVirtualizer({ count: bookmarks.length, getScrollElement: () => scroller.current, estimateSize: () => rowHeight, overscan: 8 })
  return (
    <div ref={scroller} className="overflow-y-auto" style={{ maxHeight: rowHeight * VIRTUALISE_ABOVE }}>
      <ul className="relative" style={{ height: virtual.getTotalSize() }}>
        {virtual.getVirtualItems().map((item) => {
          const b = bookmarks[item.index]
          return <BookmarkRow key={b.id} bookmark={b} pinned={pinned.has(b.id)} badge={badges.get(b.id)} onOpen={onOpen} onTogglePin={onTogglePin} onRemove={onRemove} onRename={onRenameLink} newTab={newTab} height={rowHeight} style={{ position: 'absolute', top: 0, left: 0, right: 0, transform: `translateY(${item.start}px)` }} />
        })}
      </ul>
    </div>
  )
}

const VIRTUALISE_ABOVE_COLUMNS = 300

function Links({ bookmarks, ...list }: ListProps) {
  // Only a folder with hundreds of links needs virtualising, and that stays a plain list.
  if (bookmarks.length > VIRTUALISE_ABOVE_COLUMNS) return <VirtualList bookmarks={bookmarks} {...list} />
  return (
    // One row of icon tiles that runs off to the right.
    <ul className="flex h-full items-start gap-1 overflow-x-auto overscroll-x-contain pb-1" onWheel={wheelSideways}>
      {bookmarks.map((b, i) => (
        <BookmarkRow key={b.id} tile bookmark={b} pinned={list.pinned.has(b.id)} badge={list.badges.get(b.id)} onOpen={list.onOpen} onTogglePin={list.onTogglePin} onRemove={list.onRemove} onRename={list.onRenameLink} newTab={list.newTab} height={list.rowHeight * 2 + 16} animateIn style={{ '--r': i, flexShrink: 0 } as React.CSSProperties} />
      ))}
    </ul>
  )
}

// ---- folders -----------------------------------------------------------------------------

function NameInput({ initial, label, onSubmit, onCancel, className = '' }: { initial: string; label: string; onSubmit: (name: string) => void; onCancel: () => void; className?: string }) {
  const [value, setValue] = useState(initial)
  const done = useRef(false)
  const finish = (save: boolean) => {
    if (done.current) return
    done.current = true
    const name = value.trim()
    if (save && name && name !== initial) onSubmit(name)
    else onCancel()
  }
  return (
    <input
      autoFocus
      aria-label={label}
      value={value}
      maxLength={80}
      placeholder="Folder name"
      onChange={(e) => setValue(e.target.value)}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        // Typing must not trigger the page's "/" and drag shortcuts.
        e.stopPropagation()
        if (e.key === 'Enter') finish(true)
        else if (e.key === 'Escape') finish(false)
      }}
      onBlur={() => finish(true)}
      className={`border border-accent bg-card text-sm font-medium outline-none ${className}`}
    />
  )
}

const SORTS: [Settings['linkSort'], string][] = [['saved', 'Saved order'], ['used', 'Most used'], ['az', 'A to Z']]

/** Type or paste an address, name it if you like, and it is saved into the open folder. */
function AddBookmark({ onAdd, onClose }: { onAdd: (title: string, url: string) => void; onClose: () => void }) {
  const [address, setAddress] = useState('')
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const field = 'h-9 min-w-0 rounded-lg border border-line bg-card px-3 text-sm outline-none focus:border-accent'
  return (
    <form
      aria-label="Add bookmark"
      noValidate
      className="flex flex-wrap items-center gap-2 px-1 pb-2"
      // Typing here must not trigger the page's "/" shortcut or change folder.
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') onClose()
      }}
      onSubmit={(e) => {
        e.preventDefault()
        const url = asUrl(address)
        // Only web pages: nothing that would run as script when clicked.
        if (!url || !isWebUrl(url)) return setError('Enter a web address, such as qut.edu.au')
        onAdd(title.trim() || new URL(url).hostname.replace(/^www\./, ''), url)
        onClose()
      }}
    >
      <input autoFocus aria-label="Address" placeholder="Paste a link" value={address} onChange={(e) => { setAddress(e.target.value); setError('') }} className={`${field} flex-[2]`} />
      <input aria-label="Name" placeholder="Name (optional)" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={`${field} flex-1`} />
      <button type="submit" className="h-9 rounded-lg bg-accent px-3.5 text-sm font-medium text-accent-ink">
        Save
      </button>
      <button type="button" onClick={onClose} className="h-9 rounded-lg px-2.5 text-sm text-muted hover:bg-hover hover:text-ink">
        Cancel
      </button>
      {error && <p role="alert" className="w-full text-xs text-danger">{error}</p>}
    </form>
  )
}

function FolderHeader({ folder, position, total, onStep, sort, onSort, onOpenAll, onRename, onDelete, onNew, onAddLink, onHide }: { onHide: () => void; folder: Folder; position: number; total: number; onStep: (by: number) => void; sort: Settings['linkSort']; onSort: (sort: Settings['linkSort']) => void; onOpenAll: (folder: Folder) => void; onRename: (folder: Folder, name: string) => void; onDelete: (folder: Folder) => void; onNew: () => void; onAddLink: () => void }) {
  const [renaming, setRenaming] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [openingAll, setOpeningAll] = useState(false)
  // A half-finished rename or question never carries over to the next folder.
  const [shown, setShown] = useState(folder.id)
  if (shown !== folder.id) {
    setShown(folder.id)
    setRenaming(false)
    setConfirming(false)
    setOpeningAll(false)
  }
  const count = folder.bookmarks.length
  // Tools stay out of sight until the pointer or keyboard is in the panel. Touch screens always show them.
  const tools = 'flex flex-wrap items-center justify-end transition-opacity [@media(hover:hover)]:opacity-0 group-hover/panel:opacity-100 group-focus-within/panel:opacity-100'
  const arrow = 'grid size-7 shrink-0 place-items-center rounded-lg text-xl leading-none text-muted hover:bg-hover hover:text-ink disabled:opacity-30'
  const tool = 'grid size-7 place-items-center rounded-lg text-muted hover:bg-hover hover:text-ink'
  return (
    <>
      {/* The same header as the card beside it: icon and title, with the controls at the end. */}
      <div className="mb-1 flex h-9 shrink-0 items-center gap-1 border-b border-line">
        <Icon name="folder" className="mr-1 size-3.5 shrink-0 text-muted" />
      {renaming ? (
        <NameInput initial={folder.name} label="Folder name" onSubmit={(name) => { onRename(folder, name); setRenaming(false) }} onCancel={() => setRenaming(false)} className="h-7 min-w-0 flex-1 rounded-lg px-2" />
      ) : (
        <h3 data-folder-name className="min-w-0 flex-1 truncate text-xs font-semibold tracking-wide text-muted uppercase">
          {folder.locked ? (
            folder.name
          ) : (
            // Click the name to change it; the label keeps this out of the folder cards' names.
            <button type="button" aria-label={`Folder name: ${folder.name}. Click to rename`} title="Click to rename" onClick={() => setRenaming(true)} className="-mx-2 max-w-full cursor-text truncate rounded-lg px-2 py-1 text-left uppercase hover:bg-hover">
              {folder.name}
            </button>
          )}
        </h3>
      )}
        <button type="button" aria-label="Previous folder" disabled={total < 2} onClick={() => onStep(-1)} className={arrow}>
          ‹
        </button>
        <button type="button" aria-label="Next folder" disabled={total < 2} onClick={() => onStep(1)} className={arrow}>
          ›
        </button>
        <button type="button" aria-label="Add bookmark" onClick={onAddLink} className="flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium text-accent hover:bg-hover">
          <Icon name="plus" className="size-3.5" />
          Add
        </button>
        <HideButton label="Hide bookmarks" onHide={onHide} />
      </div>
      {/* Folder tools sit along the foot of the card. */}
      <div className="order-last flex h-7 shrink-0 items-center justify-between">
        <p aria-live="polite" className="shrink-0 px-1 text-xs whitespace-nowrap text-muted tabular-nums">
          {position} of {total}
        </p>
      {openingAll ? (
        <div role="alertdialog" aria-label={`Open ${count} tabs?`} className="flex items-center gap-1.5 text-xs">
          <span className="text-muted">Open {count} tabs as a group?</span>
          <button type="button" autoFocus onClick={() => { setOpeningAll(false); onOpenAll(folder) }} className="rounded-lg bg-accent px-2.5 py-1.5 font-medium text-accent-ink">
            Open
          </button>
          <button type="button" onClick={() => setOpeningAll(false)} className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-hover hover:text-ink">
            Cancel
          </button>
        </div>
      ) : confirming ? (
        <div role="alertdialog" aria-label={`Delete ${folder.name}?`} className="flex items-center gap-1.5 text-xs">
          <span className="text-muted">{count ? `Delete with ${count} ${count === 1 ? 'link' : 'links'}?` : 'Delete?'}</span>
          <button type="button" autoFocus onClick={() => { setConfirming(false); onDelete(folder) }} className="rounded-lg bg-accent px-2.5 py-1.5 font-medium text-accent-ink">
            Delete
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-hover hover:text-ink">
            Cancel
          </button>
        </div>
      ) : (
        <div className={tools}>
          {count > 1 && (
            <label className="mr-1 flex items-center text-muted" title="Sort the links">
              <Icon name="sort" className="pointer-events-none -mr-5 ml-2 size-3.5" />
              <select aria-label="Sort links" value={sort} onChange={(e) => onSort(e.target.value as Settings['linkSort'])} className="h-8 cursor-pointer appearance-none rounded-lg border border-transparent bg-transparent pr-2 pl-7 text-xs hover:bg-hover">
                {SORTS.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {count > 0 && (
            <button type="button" aria-label={`Open all ${count} links in ${folder.name} as a tab group`} title="Open all as a tab group" onClick={() => (count > 8 ? setOpeningAll(true) : onOpenAll(folder))} className={tool}>
              <Icon name="tabs" className="size-4" />
            </button>
          )}
          <button type="button" aria-label="New folder" title="New folder" onClick={onNew} className={tool}>
            <Icon name="folder" className="size-4" />
          </button>
          {!folder.locked && (
            <>
              <button type="button" aria-label={`Rename ${folder.name}`} title="Rename" onClick={() => setRenaming(true)} className={tool}>
                <Icon name="edit" className="size-4" />
              </button>
              <button type="button" aria-label={`Delete ${folder.name}`} title="Delete" onClick={() => (count ? setConfirming(true) : onDelete(folder))} className={tool}>
                <Icon name="trash" className="size-4" />
              </button>
            </>
          )}
        </div>
      )}
      </div>
    </>
  )
}

interface BrowserProps {
  onHide: () => void
  folders: Folder[]
  selectedId: string
  onSelect: (id: string) => void
  onCreate: (name: string) => void
  onAddLink: (folder: Folder, title: string, url: string) => void
  onRename: (folder: Folder, name: string) => void
  onDelete: (folder: Folder) => void
  openCounts: Map<string, number>
  linkSort: Settings['linkSort']
  onSort: (sort: Settings['linkSort']) => void
  onOpenAll: (folder: Folder, bookmarks: Bookmark[]) => void
}

/** The links in the order asked for; ties keep the saved order. */
export function sortLinks(bookmarks: Bookmark[], sort: Settings['linkSort'], openCounts: Map<string, number>): Bookmark[] {
  if (sort === 'used') return [...bookmarks].sort((a, b) => (openCounts.get(b.url) ?? 0) - (openCounts.get(a.url) ?? 0))
  if (sort === 'az') return [...bookmarks].sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))
  return bookmarks
}

/** One folder at a time, with arrows to move to the next one. */
export function FolderBrowser({ onHide, folders, selectedId, onSelect, onCreate, onAddLink, onRename, onDelete, openCounts, linkSort, onSort, onOpenAll, ...list }: BrowserProps & Omit<ListProps, 'bookmarks' | 'badges'>) {
  const [creating, setCreating] = useState(false)
  // Which folder the add form is open for, so changing folder closes it.
  const [adding, setAdding] = useState('')
  const at = Math.max(0, folders.findIndex((f) => f.id === selectedId))
  const current = folders[at]
  const step = (by: number) => onSelect(folders[(at + by + folders.length) % folders.length].id)
  const links = current ? sortLinks(current.bookmarks, linkSort, openCounts) : []
  // Sorted by use, the three busiest links wear a tag with how often they are opened.
  const badges = new Map(
    (linkSort === 'used' ? (current?.bookmarks ?? []) : [])
      .map((b) => [b, openCounts.get(b.url) ?? 0] as const)
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([b, n]) => [b.id, `${n} ${n === 1 ? 'open' : 'opens'}`] as const),
  )

  return (
    <section
      aria-labelledby="folders-heading"
      className="flex min-h-0 flex-1 flex-col gap-3"
      // Left and right arrow keys change folder too, except while typing or choosing a sort order.
      onKeyDown={(e) => {
        if (folders.length < 2 || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
        if (e.key === 'ArrowLeft') step(-1)
        else if (e.key === 'ArrowRight') step(1)
      }}
    >
      <h2 id="folders-heading" className="sr-only">
        Folders
      </h2>
      {creating && <NameInput initial="" label="Name for the new folder" onSubmit={(name) => { setCreating(false); onCreate(name) }} onCancel={() => setCreating(false)} className="h-11 w-full shrink-0 rounded-xl px-3" />}
      {!current && (
        <p className="text-center text-muted">
          No bookmarks yet. Save a page in Chrome, or{' '}
          <button type="button" onClick={() => setCreating(true)} className="underline">
            make a folder
          </button>
          , and it will show up here.
        </p>
      )}
      {current && (
        <div style={{ '--i': 5 } as React.CSSProperties} className="enter flex min-h-0 flex-1 flex-col">
          <section
            aria-label={current.name}
            style={{ '--fh': (hue(current.name) % 8) * 45 } as React.CSSProperties}
            className="group/panel surface relative isolate flex min-h-[12rem] flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-card p-3.5 lg:min-h-0"
          >
            <FolderHeader onHide={onHide} folder={current} position={at + 1} total={folders.length} onStep={step} sort={linkSort} onSort={onSort} onOpenAll={(f) => onOpenAll(f, links)} onRename={onRename} onDelete={onDelete} onNew={() => setCreating(true)} onAddLink={() => setAdding(current.id)} />
            {adding === current.id && <AddBookmark onAdd={(title, url) => onAddLink(current, title, url)} onClose={() => setAdding('')} />}
            <div key={current.id} className="pane-in -mx-1 min-h-0 flex-1 overflow-y-auto px-1">
              {current.bookmarks.length ? <Links key={linkSort} bookmarks={links} badges={badges} {...list} /> : <p className="py-6 text-center text-sm text-muted">This folder is empty. Use Add bookmark to put something in it.</p>}
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
