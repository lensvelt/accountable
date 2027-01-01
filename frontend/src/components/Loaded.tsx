import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError } from '../api/client'
import { NotFoundPage } from '../pages/NotFoundPage'
import { Button } from './Button'
import { ModeToggle } from './ModeToggle'

type LoadedProps<Data> = {
  query: UseQueryResult<Data>
  /** For a record's page, which has no header of its own until the record has loaded. */
  wholePage?: boolean
  children: (data: Data) => ReactNode
}

/** Shows something once it has loaded, or says plainly why it can't. */
export function Loaded<Data>({ query, wholePage, children }: LoadedProps<Data>) {
  if (query.error instanceof ApiError && query.error.status === 404) {
    return <NotFoundPage message={query.error.message} />
  }
  if (query.data !== undefined) {
    return (
      <>
        {query.error && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-4 rounded-card bg-raspberry-pale py-2 pr-2 pl-4 text-raspberry-deep"
          >
            <p>This may be out of date. {query.error.message}</p>
            <Button look="secondary" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </div>
        )}
        {children(query.data)}
      </>
    )
  }
  const problem = !query.isPending && (
    <div role="alert" className="flex flex-col items-start gap-4">
      <p>{query.error?.message}</p>
      <Button onClick={() => void query.refetch()}>Try again</Button>
    </div>
  )
  if (!wholePage) return problem
  return (
    <div className="flex items-start justify-between gap-6">
      <div>{problem}</div>
      {/* Level with the title to come, so the button doesn't move when the record arrives. */}
      <div className="pt-5.25">
        <ModeToggle />
      </div>
    </div>
  )
}
