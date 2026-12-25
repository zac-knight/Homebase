import { useEffect, useRef, useState } from 'react'
import { ask, ChatError, MODEL, plain, type Library, type Turn } from '../lib/chat'
import { Suggestions } from './Suggestions'
import { Working } from './Working'
import { faviconUrl, openAllInGroup } from '../lib/platform'
import { activityAllowed, allowActivity, forgetActivity, loadActivity } from '../lib/recent'
import type { Bookmark } from '../lib/types'

const IDEAS = ['Where was I yesterday?', 'What do I use most?', 'Do I have any duplicate bookmarks?', 'Tidy my unfiled bookmarks into folders']

/** While a reply is still arriving, its markdown is hidden too, a half-written link included. */
const tidyPartial = (text: string) => plain(text.replace(/\[([^\]]*)(\]\([^)]*)?$/, '$1'))

// The conversation lasts as long as the tab does: switching sections keeps it, nothing is saved.
let kept: Turn[] = []

export function Chat({ library, onOpen, onChanged, newTab }: { library: Library; onOpen: (b: Bookmark) => void; onChanged: () => void; newTab: boolean }) {
  const [turns, setTurns] = useState(kept)
  const [draft, setDraft] = useState('')
  const [writing, setWriting] = useState<string | null>(null)
  const [problem, setProblem] = useState<ChatError | null>(null)
  const stop = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const [seesRecent, setSeesRecent] = useState(false)

  useEffect(() => void activityAllowed().then(setSeesRecent), [])

  useEffect(() => () => stop.current?.abort(), [])
  useEffect(() => {
    kept = turns
    if (turns.length) end.current?.scrollIntoView({ block: 'end' })
  }, [turns, writing])

  async function send(question: string) {
    if (!question.trim() || writing !== null) return
    const next: Turn[] = [...turns, { role: 'user', content: question.trim() }]
    setTurns(next)
    setDraft('')
    setProblem(null)
    setWriting('')
    const controller = (stop.current = new AbortController())
    try {
      const answer = await ask(next, { ...library, activity: (await activityAllowed()) ? loadActivity : undefined }, controller.signal, setWriting)
      setTurns([...next, answer])
    } catch (error) {
      // The question goes back in the box, ready to be asked again.
      setTurns(turns)
      setDraft(question)
      if (!controller.signal.aborted) setProblem(error instanceof ChatError ? error : new ChatError('Something went wrong while answering.'))
    } finally {
      setWriting(null)
    }
  }

  return (
    <section aria-label="Chat" className="mx-auto flex max-w-3xl flex-col gap-3">
      {turns.length > 0 && writing === null && (
        <button
          type="button"
          onClick={() => {
            setTurns([])
            setDraft('')
            setProblem(null)
          }}
          className="self-end rounded-lg border border-line bg-card px-3 py-1 text-xs hover:bg-hover"
        >
          New chat
        </button>
      )}
      <div role="log" aria-label="Conversation" className="flex flex-col gap-3">
        {turns.map((turn, i) => (
          <div key={i} className={turn.role === 'user' ? 'self-end rounded-2xl bg-accent px-4 py-2 text-sm text-accent-ink' : 'surface rounded-2xl border border-line bg-card px-4 py-3 text-sm'}>
            <p className="break-words whitespace-pre-wrap">{turn.content}</p>
            {!!turn.links?.length && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {turn.links.map((b) => {
                  const icon = faviconUrl(b.url)
                  return (
                    <li key={b.id}>
                      <a href={b.url} target={newTab ? '_blank' : undefined} rel="noreferrer" onClick={() => onOpen(b)} className="flex max-w-64 items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-xs hover:bg-hover">
                        {icon && <img src={icon} alt="" className="size-4 shrink-0" />}
                        <span className="truncate">{b.title}</span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            )}
            {turn.resume && (
              <button type="button" onClick={() => void openAllInGroup(turn.links!.map((b) => b.url), 'Where I was')} className="mt-3 rounded-lg border border-line px-3 py-1 text-xs hover:bg-hover">
                Open all {turn.links!.length} as a tab group
              </button>
            )}
            {!!turn.proposals?.length && <Suggestions proposals={turn.proposals} onChanged={onChanged} />}
            {!!turn.steps?.length && <Working steps={turn.steps} />}
          </div>
        ))}
        {writing !== null && (
          <div className="surface rounded-2xl border border-line bg-card px-4 py-3 text-sm">
            <p className={`break-words whitespace-pre-wrap ${writing ? '' : 'text-muted'}`}>{writing ? tidyPartial(writing) : 'Thinking…'}</p>
          </div>
        )}
      </div>

      {problem && (
        <div role="alert" className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
          <p>{problem.message}</p>
          {problem.command && <code className="mt-2 block rounded-lg bg-bg px-3 py-2 text-xs break-all select-all">{problem.command}</code>}
        </div>
      )}

      {turns.length === 0 && writing === null && (
        <div className="flex flex-wrap justify-center gap-2">
          {IDEAS.map((idea) => (
            <button key={idea} type="button" onClick={() => void send(idea)} className="rounded-full border border-line bg-card px-3.5 py-1.5 text-sm hover:bg-hover">
              {idea}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void send(draft)
        }}
        className="surface flex gap-2 rounded-2xl border border-line bg-card p-2"
      >
        <input aria-label="Ask about your bookmarks" placeholder="Ask about your bookmarks" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} className="min-w-0 flex-1 bg-transparent px-3 text-sm text-ink placeholder:text-muted" />
        {writing === null ? (
          <button type="submit" disabled={!draft.trim()} className="h-9 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink disabled:opacity-50">
            Ask
          </button>
        ) : (
          <button type="button" onClick={() => stop.current?.abort()} className="h-9 rounded-xl border border-line px-4 text-sm font-medium">
            Stop
          </button>
        )}
      </form>
      <p className="text-center text-xs text-muted">Runs on your computer with {MODEL}. Nothing changes unless you approve it.</p>
      <p className="text-center text-xs text-muted">
        {seesRecent ? 'Chat can see your open and recent pages. ' : 'For “where was I?”, chat needs your open tabs and history. '}
        <button type="button" onClick={() => void (seesRecent ? forgetActivity().then(() => setSeesRecent(false)) : allowActivity().then(setSeesRecent))} className="text-accent underline">
          {seesRecent ? 'Stop sharing them' : 'Let chat see recent pages'}
        </button>
      </p>
      <div ref={end} className="scroll-mb-28" />
    </section>
  )
}
