import { useId } from 'react'

type ChoicesProps<Choice extends string> = {
  label: string
  choices: readonly Choice[]
  value: Choice
  onChange: (choice: Choice) => void
}

/** A few choices side by side, with one always chosen. Arrow keys move between them. */
export function Choices<Choice extends string>(props: ChoicesProps<Choice>) {
  const { label, choices, value, onChange } = props
  const name = useId()
  return (
    <fieldset className="inline-flex gap-1 rounded-card bg-gray-pale p-1">
      <legend className="sr-only">{label}</legend>
      {choices.map((choice) => (
        <label
          key={choice}
          className="cursor-pointer rounded-lg px-3 py-1 font-medium text-muted transition-colors hover:text-midnight has-checked:bg-white has-checked:text-midnight has-checked:shadow-card has-focus-visible:outline-3 has-focus-visible:outline-cerulean-deep"
        >
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={choice === value}
            onChange={() => onChange(choice)}
          />
          {choice}
        </label>
      ))}
    </fieldset>
  )
}
