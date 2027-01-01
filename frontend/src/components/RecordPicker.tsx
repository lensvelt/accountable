import { Command } from 'cmdk'
import { Check, ChevronDown, X } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useId, useState } from 'react'
import { Field } from './Field'

export type Option = {
  id: number
  name: string
  /** Tells records with the same name apart, such as a contact's organization. */
  detail: string | null
}

export type OptionGroup = { heading?: string; options: Option[] }

type RecordPickerProps = {
  label: string
  required?: boolean
  error?: string
  className?: string
  /** What is being chosen, such as "organization". */
  noun: string
  groups: OptionGroup[]
  value: number | null
  onChange: (id: number | null) => void
}

const MOST_SHOWN = 50

/** The first records that match the search, and how many more there are. */
function narrow(groups: OptionGroup[], search: string) {
  const text = search.trim().toLowerCase()
  const matches = ({ name, detail }: Option) =>
    name.toLowerCase().includes(text) || (detail?.toLowerCase().includes(text) ?? false)

  const shown: OptionGroup[] = []
  let room = MOST_SHOWN
  let left = 0
  for (const group of groups) {
    const found = group.options.filter(matches)
    const options = found.slice(0, room)
    room -= options.length
    left += found.length - options.length
    shown.push({ ...group, options })
  }
  return { shown, left }
}

/** A box that opens a searchable list of records. */
export function RecordPicker(props: RecordPickerProps) {
  const { label, required, error, className, noun, groups, value, onChange } = props
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const popoverId = useId()

  const chosen = groups.flatMap((group) => group.options).find((option) => option.id === value)
  const { shown, left } = narrow(groups, search)

  const choose = (id: number | null) => {
    onChange(id)
    setOpen(false)
  }

  return (
    <Field label={label} required={required} error={error} className={className}>
      {(attributes) => (
        <Popover.Root
          modal
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            setSearch('')
          }}
        >
          <div className="relative">
            <Popover.Trigger asChild>
              <button
                {...attributes}
                type="button"
                role="combobox"
                aria-expanded={open}
                aria-controls={open ? popoverId : undefined}
                aria-haspopup="dialog"
                className={`${attributes.className} flex h-10.5 items-center justify-between gap-2 text-left`}
              >
                <span className="truncate">{chosen?.name}</span>
                <ChevronDown size={16} aria-hidden className="shrink-0 text-muted" />
              </button>
            </Popover.Trigger>
            {!required && value !== null && (
              <button
                type="button"
                aria-label={`Clear ${label.toLowerCase()}`}
                onClick={() => onChange(null)}
                className="absolute top-1/2 right-8 grid size-6 -translate-y-1/2 place-items-center rounded bg-white text-muted hover:text-midnight"
              >
                <X size={15} aria-hidden />
              </button>
            )}
          </div>
          <Popover.Portal>
            <Popover.Content
              id={popoverId}
              align="start"
              sideOffset={4}
              aria-label={`Choose ${noun}`}
              className="z-40 w-(--radix-popover-trigger-width) min-w-72 animate-appear overflow-hidden rounded-card bg-white shadow-float"
            >
              <Command shouldFilter={false} label={`Choose ${noun}`}>
                <Command.Input
                  value={search}
                  onValueChange={setSearch}
                  placeholder={`Search ${noun}s`}
                  className="w-full px-3 py-2.5 -outline-offset-3 placeholder:text-muted"
                />
                <Command.List className="max-h-64 overflow-y-auto p-1">
                  {shown.every(({ options }) => options.length === 0) && (
                    <p className="px-2 py-3 text-sm text-muted">No {noun}s match.</p>
                  )}
                  {shown.map(({ heading, options }, index) =>
                    options.length === 0 ? null : (
                      <Command.Group
                        key={index}
                        heading={heading}
                        className="**:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-semibold **:[[cmdk-group-heading]]:text-muted"
                      >
                        {options.map((option) => (
                          <Command.Item
                            key={option.id}
                            value={String(option.id)}
                            onSelect={() => choose(option.id)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 data-[selected=true]:bg-cerulean-pale"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate">{option.name}</span>
                              {option.detail && (
                                <span className="block truncate text-xs text-muted">
                                  {option.detail}
                                </span>
                              )}
                            </span>
                            {option.id === value && <Check size={16} aria-label="Chosen" />}
                          </Command.Item>
                        ))}
                      </Command.Group>
                    ),
                  )}
                  {left > 0 && (
                    <p className="px-2 py-2 text-sm text-muted">
                      {left.toLocaleString('en-US')} more. Type to narrow the list.
                    </p>
                  )}
                </Command.List>
              </Command>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </Field>
  )
}
