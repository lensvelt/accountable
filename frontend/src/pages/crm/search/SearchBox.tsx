import { Command } from 'cmdk'
import { Search } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { KINDS, useSearch, type Kind, type SearchResults } from '../../../api/search'
import { plural } from '../../../lib/format'

const PROMPT = 'Find an organization, contact or deal'
const GROUPS: Record<Kind, { heading: string; one: string }> = {
  organizations: { heading: 'Organizations', one: 'organization' },
  contacts: { heading: 'Contacts', one: 'contact' },
  deals: { heading: 'Deals', one: 'deal' },
}

/** Long enough that typing a word asks the server once or twice, not once a letter. */
const PAUSE_MS = 150

function useAfterPause(text: string) {
  const [settled, setSettled] = useState(text)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), PAUSE_MS)
    return () => clearTimeout(timer)
  }, [text])
  return settled
}

/** Finds any record by part of its name. */
export function SearchBox() {
  const [typed, setTyped] = useState('')
  const [open, setOpen] = useState(false)
  const [pointedAt, setPointedAt] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const text = typed.trim()
  const settled = useAfterPause(text)
  const { data, error } = useSearch(settled)
  // Until there is an answer to what is in the box now, nothing is shown.
  const hasAnswer = text !== '' && text === settled && Boolean(data || error)
  const isShown = open && hasAnswer

  const choices = data
    ? KINDS.flatMap((kind) => data[kind].results.map(({ id }) => `${kind}/${id}`))
    : []
  const highlighted = choices.includes(pointedAt) ? pointedAt : (choices[0] ?? '')

  const hasResults = choices.length > 0 && !error
  // cmdk makes the input a combobox, but always says its list is open. This corrects that.
  const expanded = { 'aria-expanded': isShown && hasResults }

  const choose = (record: string) => {
    setTyped('')
    setOpen(false)
    void navigate(`/${record}`)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' && !isShown) {
      setOpen(true)
      event.preventDefault()
    }
    // The list may still be waiting for its results, and mustn't open after this.
    if (event.key === 'Escape') setOpen(false)
    // With the list closed, Enter has nothing to choose.
    if (event.key === 'Enter' && !isShown) event.preventDefault()
  }

  /** Moving on closes the list, even one still waiting for its results. */
  const onBlur = ({ target, relatedTarget }: FocusEvent) => {
    const isStillHere = [box, list].some(({ current }) => current?.contains(relatedTarget))
    // Switching to another window leaves the focus where it was.
    if (!isStillHere && document.activeElement !== target) setOpen(false)
  }

  return (
    <Command
      onBlur={onBlur}
      shouldFilter={false}
      label={PROMPT}
      value={highlighted}
      onValueChange={setPointedAt}
      onKeyDown={onKeyDown}
      className="w-90"
    >
      <Popover.Root open={isShown} onOpenChange={setOpen}>
        <Popover.Anchor asChild>
          <div ref={box} className="relative">
            <Search
              size={17}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <Command.Input
              asChild
              value={typed}
              onValueChange={(value) => {
                setTyped(value)
                setPointedAt('')
                setOpen(true)
              }}
            >
              <input
                {...expanded}
                placeholder={PROMPT}
                onClick={() => setOpen(true)}
                className="w-full rounded-card border border-outline bg-panel py-2 pr-3 pl-9.5 placeholder:text-muted"
              />
            </Command.Input>
          </div>
        </Popover.Anchor>
        <p role="status" className="sr-only">
          {isShown && announcement(text, data, error)}
        </p>
        <Popover.Portal>
          <Popover.Content
            ref={list}
            align="start"
            sideOffset={4}
            aria-label="Search results"
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => {
              if (box.current?.contains(event.target as Node)) event.preventDefault()
            }}
            className="z-40 w-90 animate-appear overflow-hidden rounded-card bg-float shadow-float"
          >
            {hasResults ? (
              <Results found={data!} onChoose={choose} />
            ) : (
              <p className="px-3 py-3 text-sm wrap-anywhere text-muted">
                {announcement(text, data, error)}
              </p>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Command>
  )
}

function announcement(text: string, data: SearchResults | undefined, error: Error | null) {
  if (error) return error.message
  const total = data ? KINDS.reduce((sum, kind) => sum + data[kind].total, 0) : 0
  return total === 0 ? `Nothing found for "${text}"` : plural(total, 'result')
}

type ResultsProps = { found: SearchResults; onChoose: (record: string) => void }

const Results = ({ found, onChoose }: ResultsProps) => (
  <Command.List label="Search results" className="max-h-[calc(100vh-96px)] overflow-y-auto p-1">
    {KINDS.filter((kind) => found[kind].total > 0).map((kind) => {
      const { results, total } = found[kind]
      const { heading, one } = GROUPS[kind]
      const left = total - results.length
      return (
        <Command.Group
          key={kind}
          heading={heading}
          className="**:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-semibold **:[[cmdk-group-heading]]:text-muted"
        >
          {results.map(({ id, name, detail }) => (
            <Command.Item
              key={id}
              value={`${kind}/${id}`}
              onSelect={onChoose}
              className="cursor-pointer rounded-lg px-2 py-1.5 data-[selected=true]:bg-choice"
            >
              <span className="block truncate">{name}</span>
              {detail && <span className="block truncate text-xs text-muted">{detail}</span>}
            </Command.Item>
          ))}
          {left > 0 && (
            <p className="px-2 pt-1 pb-2 text-xs text-muted">{plural(left, `more ${one}`)}</p>
          )}
        </Command.Group>
      )
    })}
  </Command.List>
)
