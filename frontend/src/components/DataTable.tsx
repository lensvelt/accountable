import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigationType, useSearchParams } from 'react-router'
import { plural } from '../lib/format'
import { Button, IconButton } from './Button'
import { EmptyState } from './EmptyState'

export type Column<Row> = {
  id: string
  heading: string
  /** What the column holds. Blanks always sort last. */
  value: (row: Row) => string | number | null
  /** For columns that don't sort by what they show, such as stages in pipeline order. */
  sortBy?: (row: Row) => number
  show?: (row: Row) => ReactNode
  /** A share of the table's width, such as "20%", or a fixed width, such as "110px". */
  width: string
}

type DataTableProps<Row> = {
  /** What the records are called, such as "contact". */
  noun: string
  columns: Column<Row>[]
  rows: Row[]
  firstSortedBy: string
  add: ReactNode
  onEdit: (row: Row) => void
  onDelete: (row: Row) => void
  /** Another way to narrow the list, beside the search box. */
  filter?: { control: ReactNode; active: boolean; matches: (row: Row) => boolean; names: string[] }
}

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
})

const ROW_HEIGHT = 49
/** Longer lists draw only the rows in view, which keeps thousands of records quick. */
const DRAW_ALL_UP_TO = 200

const collator = new Intl.Collator('en-US', { sensitivity: 'base', numeric: true })

const compare = (a: string | number, b: string | number) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b))

const isNumber = <Row,>(rows: Row[], column: Column<Row>) =>
  rows.some((row) => typeof column.value(row) === 'number')

/** The search box's text. It lives in the page's address, so Back returns to the same view. */
function useSearch() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const [search, setSearch] = useState(params.get('q') ?? '')

  // The address can also change from outside: by clicking this section in the sidebar, or by Back,
  // which can return to an address that came from typing here.
  const wentBack = useNavigationType() === 'POP'
  const fromTable = location.state?.fromTable === true && !wentBack
  const [seenKey, setSeenKey] = useState(location.key)
  if (seenKey !== location.key) {
    setSeenKey(location.key)
    if (!fromTable) setSearch(new URLSearchParams(location.search).get('q') ?? '')
  }

  const change = (changes: Record<string, string | null>) => {
    if (changes.q !== undefined) setSearch(changes.q ?? '')
    setParams(
      (current) => {
        for (const [name, value] of Object.entries(changes)) {
          if (value) current.set(name, value)
          else current.delete(name)
        }
        return current
      },
      { replace: true, state: { fromTable: true } },
    )
  }
  return { params, search, change }
}

/** The rows to draw, and the height of those left out above and below them. */
function useDrawnRows<Found>(found: Found[]) {
  const body = useRef<HTMLTableSectionElement>(null)
  const [top, setTop] = useState(0)
  const isEmpty = found.length === 0
  useLayoutEffect(() => {
    if (body.current) setTop(body.current.getBoundingClientRect().top + window.scrollY)
  }, [isEmpty])
  const drawAll = found.length <= DRAW_ALL_UP_TO
  const virtualizer = useWindowVirtualizer({
    count: found.length,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
    scrollMargin: top,
    enabled: !drawAll,
  })
  const inView = virtualizer.getVirtualItems()
  const drawn = drawAll ? found : inView.map((item) => found[item.index])
  const before = drawAll || !inView.length ? 0 : inView[0].start - top
  // Full height even before any row is drawn, so Back can return to the same place.
  const below = inView.length
    ? virtualizer.getTotalSize() - inView.at(-1)!.end + top
    : virtualizer.getTotalSize()
  const after = drawAll ? 0 : below
  return { body, drawn, drawAll, before, after }
}

export function DataTable<Row extends { id: number; name: string }>(props: DataTableProps<Row>) {
  const { noun, columns, rows, firstSortedBy, add, onEdit, onDelete, filter } = props
  const { params, search, change } = useSearch()

  const asked = columns.find((column) => column.id === params.get('sort'))
  const sortedBy = asked?.id ?? firstSortedBy
  const descending = params.get('order') === 'desc'

  const matches = filter?.active ? filter.matches : undefined
  const data = useMemo(() => (matches ? rows.filter(matches) : rows), [rows, matches])
  const definitions = useMemo(
    () =>
      columns.map((column): ColumnDef<typeof features, Row> => ({
        id: column.id,
        accessorFn: (row) => column.value(row) ?? undefined,
        sortUndefined: 'last',
        sortFn: (a, b) =>
          column.sortBy
            ? column.sortBy(a.original) - column.sortBy(b.original)
            : compare(column.value(a.original)!, column.value(b.original)!),
      })),
    [columns],
  )
  const table = useTable({
    features,
    columns: definitions,
    data,
    getRowId: (row) => String(row.id),
    globalFilterFn: (row, columnId, text: string) => {
      const value = row.getValue(columnId)
      return typeof value === 'string' && value.toLowerCase().includes(text)
    },
    getColumnCanGlobalFilter: () => true,
    state: {
      globalFilter: search.trim().toLowerCase(),
      sorting: [{ id: sortedBy, desc: descending }],
    },
  })
  const found = table.getRowModel().rows

  const { body, drawn, drawAll, before, after } = useDrawnRows(found)

  const sort = (id: string) => {
    const reverse = id === sortedBy && !descending
    change({ sort: id === firstSortedBy ? null : id, order: reverse ? 'desc' : null })
  }
  const clear = () =>
    change({ q: null, ...Object.fromEntries((filter?.names ?? []).map((name) => [name, null])) })

  const narrowed = search.trim() !== '' || filter?.active
  const total = plural(rows.length, noun)

  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <div className="relative w-80">
          <Search
            size={17}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            aria-label={`Search ${noun}s`}
            placeholder={`Search ${noun}s`}
            value={search}
            onChange={(event) => change({ q: event.target.value })}
            className="w-full rounded-card border border-outline bg-panel py-2 pr-3 pl-9.5 placeholder:text-muted"
          />
        </div>
        {filter?.control}
        <p className="num ml-1 text-sm text-muted" role="status">
          {narrowed ? `${found.length.toLocaleString('en-US')} of ${total}` : total}
        </p>
        <div className="ml-auto">{add}</div>
      </div>

      <div className="rounded-panel bg-panel shadow-panel">
        {rows.length === 0 ? (
          <EmptyState message={`No ${noun}s yet. Add the first one to get started.`} action={add} />
        ) : found.length === 0 ? (
          <EmptyState
            message={`No ${noun}s match.`}
            action={
              <Button look="secondary" onClick={clear}>
                {filter ? 'Clear search and filter' : 'Clear search'}
              </Button>
            }
          />
        ) : (
          <table
            className="w-full table-fixed border-separate border-spacing-0"
            aria-rowcount={found.length + 1}
          >
            <thead className="sticky top-16 z-10">
              <tr>
                {columns.map((column) => (
                  <Heading
                    key={column.id}
                    column={column}
                    numeric={isNumber(rows, column)}
                    active={column.id === sortedBy}
                    descending={descending}
                    onSort={() => sort(column.id)}
                  />
                ))}
                <th
                  scope="col"
                  className="w-22 rounded-tr-panel bg-panel shadow-[0_1px_0_var(--color-gray-pale)]"
                >
                  <span className="sr-only">Edit and delete</span>
                </th>
              </tr>
            </thead>
            <tbody ref={body}>
              {before > 0 && <Spacer height={before} />}
              {drawn.map((row) => (
                <tr
                  key={row.id}
                  aria-rowindex={drawAll ? undefined : row.getDisplayIndex() + 2}
                  className="group"
                >
                  {columns.map((column) => {
                    const value = column.value(row.original)
                    return (
                      <td
                        key={column.id}
                        title={typeof value === 'string' ? value : undefined}
                        className={`h-12.25 truncate px-3 group-hover:bg-page/60 first:pl-5.5 ${typeof value === 'number' ? 'num text-right' : ''}`}
                      >
                        {column.show ? column.show(row.original) : value}
                      </td>
                    )
                  })}
                  <td className="pr-3 group-hover:bg-page/60">
                    <div className="flex justify-end">
                      <IconButton
                        label={`Edit ${row.original.name}`}
                        onClick={() => onEdit(row.original)}
                      >
                        <Pencil size={16} aria-hidden />
                      </IconButton>
                      <IconButton
                        label={`Delete ${row.original.name}`}
                        onClick={() => onDelete(row.original)}
                      >
                        <Trash2 size={16} aria-hidden />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
              {after > 0 && <Spacer height={after} />}
            </tbody>
          </table>
        )}
        <div className="h-2" />
      </div>
    </>
  )
}

type HeadingProps<Row> = {
  column: Column<Row>
  numeric: boolean
  active: boolean
  descending: boolean
  onSort: () => void
}

function Heading<Row>({ column, numeric, active, descending, onSort }: HeadingProps<Row>) {
  const Arrow = descending ? ArrowDown : ArrowUp
  return (
    <th
      scope="col"
      style={{ width: column.width }}
      aria-sort={active ? (descending ? 'descending' : 'ascending') : undefined}
      className="h-12 bg-panel px-3 text-sm font-semibold shadow-[0_1px_0_var(--color-gray-pale)] first:rounded-tl-panel first:pl-5.5"
    >
      <button
        type="button"
        onClick={onSort}
        className={`flex w-full items-center gap-1 rounded text-left hover:text-ink ${active ? '' : 'text-muted'} ${numeric ? 'flex-row-reverse' : ''}`}
      >
        {column.heading}
        {active && <Arrow size={14} aria-hidden className="shrink-0" />}
      </button>
    </th>
  )
}

const Spacer = ({ height }: { height: number }) => (
  <tr aria-hidden>
    <td style={{ height }} />
  </tr>
)
