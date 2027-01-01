import type { ReactNode } from 'react'

/** Says what belongs here, and offers the next step. */
export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-10 text-center text-muted">
      <p>{message}</p>
      {action}
    </div>
  )
}
