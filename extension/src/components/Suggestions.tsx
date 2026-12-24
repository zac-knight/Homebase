import { useState } from 'react'
import { applyProposal, type Proposal } from '../lib/proposals'

type State = { status: 'done'; undo: () => Promise<void> } | { status: 'dismissed' | 'undone' | 'busy' } | { status: 'failed'; why: string }

// Kept by proposal, so switching sections does not offer a finished change again.
const states = new WeakMap<Proposal, State>()

const VERB = { move: 'Move', rename: 'Rename', remove: 'Remove spare copy of' }

function Suggestion({ proposal: p, onChanged }: { proposal: Proposal; onChanged: () => void }) {
  const [state, setLocal] = useState(states.get(p))
  const set = (next: State) => {
    states.set(p, next)
    setLocal(next)
  }

  async function run(work: () => Promise<State>) {
    set({ status: 'busy' })
    try {
      set(await work())
      onChanged()
    } catch (error) {
      set({ status: 'failed', why: error instanceof Error ? error.message : 'That did not work.' })
    }
  }

  const before = p.kind === 'rename' ? p.title : p.folderName
  const after = p.kind === 'remove' ? `kept in ${p.to}` : p.to
  return (
    <li className="rounded-lg border border-line px-3 py-2 text-xs">
      <p className="font-medium break-words">
        {VERB[p.kind]} {p.title}
      </p>
      <p className="mt-0.5 break-words text-muted">
        {p.kind === 'remove' ? `Copy in ${before}` : before} → {after}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {!state && (
          <>
            <button type="button" aria-label={`Approve: ${VERB[p.kind]} ${p.title}`} onClick={() => void run(async () => ({ status: 'done', undo: await applyProposal(p) }))} className="rounded-lg bg-accent px-3 py-1 font-medium text-accent-ink">
              Approve
            </button>
            <button type="button" aria-label={`Dismiss: ${VERB[p.kind]} ${p.title}`} onClick={() => set({ status: 'dismissed' })} className="rounded-lg border border-line px-3 py-1">
              Dismiss
            </button>
          </>
        )}
        {state?.status === 'done' && (
          <>
            <span role="status">Done.</span>
            <button
              type="button"
              onClick={() =>
                void run(async () => {
                  await state.undo()
                  return { status: 'undone' }
                })
              }
              className="rounded-lg border border-line px-3 py-1"
            >
              Undo
            </button>
          </>
        )}
        {state?.status === 'dismissed' && <span className="text-muted">Dismissed.</span>}
        {state?.status === 'undone' && <span role="status">Undone.</span>}
        {state?.status === 'failed' && <span role="alert">{state.why}</span>}
      </div>
    </li>
  )
}

export function Suggestions({ proposals, onChanged }: { proposals: Proposal[]; onChanged: () => void }) {
  return (
    <ul aria-label="Suggested changes" className="mt-3 flex flex-col gap-2">
      {proposals.map((p) => (
        <Suggestion key={`${p.kind}-${p.bookmarkId}`} proposal={p} onChanged={onChanged} />
      ))}
    </ul>
  )
}
