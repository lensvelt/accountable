import type { ButtonHTMLAttributes, ReactNode } from 'react'

const LOOKS = {
  primary: 'bg-sea text-midnight hover:bg-sea-hover',
  secondary: 'bg-gray-pale text-midnight hover:bg-mist',
  danger: 'bg-raspberry-deep text-white hover:bg-raspberry-hover',
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof LOOKS }

/** The look on its own, for links that should appear as buttons. */
export const buttonClass = (look: keyof typeof LOOKS = 'primary') =>
  `inline-flex items-center justify-center gap-2 rounded-card px-4 py-2.5 font-semibold whitespace-nowrap transition-colors disabled:opacity-60 ${LOOKS[look]}`

export function Button({ look = 'primary', className = '', ...rest }: ButtonProps) {
  return <button type="button" className={`${buttonClass(look)} ${className}`} {...rest} />
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  children: ReactNode
}

/** An icon that says what it does to screen readers and on hover. */
export function IconButton({ label, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-gray-pale hover:text-midnight"
      {...rest}
    >
      {children}
    </button>
  )
}
