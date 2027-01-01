import { useId, type ReactNode } from 'react'

/** What a form gives each of its fields. */
export type FormState<Values> = {
  values: Values
  errors: Record<string, string>
  set: (changes: Partial<Values>) => void
}

const BOX =
  'w-full rounded-card border border-outline bg-white px-3 py-2 disabled:border-mist disabled:bg-page disabled:text-muted aria-invalid:border-raspberry-deep'

type FieldProps = {
  label: string
  required?: boolean
  error?: string
  className?: string
  children: (attributes: {
    id: string
    className: string
    'aria-invalid'?: boolean
    'aria-describedby'?: string
    'aria-required'?: boolean
  }) => ReactNode
}

/** A label, a box and, when something is wrong, how to fix it. */
export function Field({ label, required, error, className = '', children }: FieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
        {required && (
          <span className="text-muted" aria-hidden>
            {' '}
            (needed)
          </span>
        )}
      </label>
      {children({
        id,
        className: BOX,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? errorId : undefined,
        'aria-required': required,
      })}
      {error && (
        <p id={errorId} className="mt-1 text-sm font-medium text-raspberry-deep">
          {error}
        </p>
      )}
    </div>
  )
}

/** The names of the fields in a form that hold text. */
type TextName<Values> = {
  [Name in keyof Values]: Values[Name] extends string ? Name : never
}[keyof Values] &
  string

type BoxProps<Values> = {
  form: FormState<Values>
  name: TextName<Values>
  label: string
  required?: boolean
  className?: string
  disabled?: boolean
}

type TextFieldProps<Values> = BoxProps<Values> & {
  type?: 'text' | 'date' | 'datetime-local'
  numeric?: boolean
  suggestions?: string[]
  max?: string
}

export function TextField<Values>(props: TextFieldProps<Values>) {
  const { form, name, type = 'text', numeric, suggestions, disabled, max } = props
  const listId = useId()
  return (
    <Field {...props} error={form.errors[name]}>
      {(attributes) => (
        <>
          <input
            {...attributes}
            type={type}
            max={max}
            disabled={disabled}
            inputMode={numeric ? 'numeric' : undefined}
            autoComplete="off"
            list={suggestions && listId}
            className={`${attributes.className} ${numeric || type !== 'text' ? 'font-mono tracking-tight' : ''}`}
            value={form.values[name] as string}
            onChange={(event) => form.set({ [name]: event.target.value } as Partial<Values>)}
          />
          {suggestions && (
            <datalist id={listId}>
              {suggestions.map((suggestion) => (
                <option key={suggestion} value={suggestion} />
              ))}
            </datalist>
          )}
        </>
      )}
    </Field>
  )
}

export function TextArea<Values>(props: BoxProps<Values> & { rows?: number }) {
  const { form, name, rows = 4 } = props
  return (
    <Field {...props} error={form.errors[name]}>
      {(attributes) => (
        <textarea
          {...attributes}
          rows={rows}
          value={form.values[name] as string}
          onChange={(event) => form.set({ [name]: event.target.value } as Partial<Values>)}
        />
      )}
    </Field>
  )
}

export function SelectField<Values>(props: BoxProps<Values> & { options: readonly string[] }) {
  const { form, name, options } = props
  return (
    <Field {...props} error={form.errors[name]}>
      {(attributes) => (
        <select
          {...attributes}
          className={`${attributes.className} h-10.5`}
          value={form.values[name] as string}
          onChange={(event) => form.set({ [name]: event.target.value } as Partial<Values>)}
        >
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      )}
    </Field>
  )
}
