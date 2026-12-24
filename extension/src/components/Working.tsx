import type { Step } from '../lib/chat'

/** What the assistant did to reach its answer. Closed until asked for. */
export function Working({ steps }: { steps: Step[] }) {
  return (
    <details className="mt-3 text-xs text-muted">
      <summary className="cursor-pointer select-none">
        Show your working ({steps.length} {steps.length === 1 ? 'step' : 'steps'})
      </summary>
      <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5">
        {steps.map((step, i) => (
          <li key={i} className="break-words">
            <code className="text-ink">
              {step.tool}({Object.values(step.args).map((v) => JSON.stringify(v)).join(', ')})
            </code>{' '}
            → {step.summary}
          </li>
        ))}
      </ol>
    </details>
  )
}
