import type { ReactNode } from 'react'

type PanelProps = {
  title?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function Panel({ title, action, className = '', children }: PanelProps) {
  return (
    <section className={`rounded-panel bg-white px-5.5 py-5 shadow-panel ${className}`}>
      {title && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-base leading-[1.3] font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
